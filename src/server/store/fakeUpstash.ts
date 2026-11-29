import { z } from 'zod';
import { addToQueue, parseQueue, parseRunning, removeRunning, takeNext } from './queueLane';
import {
  claimScript,
  enqueueScript,
  prependScript,
  releaseScript,
  startNextScript
} from './redisResultStore';

type FakeUpstashOptions = {
  token: string;
  /** How long the fake waits before answering, so calls made together interleave. */
  getDelayMilliseconds?: () => number;
};

type FakeAnswer = { status: number; body: unknown };

/**
 * An in-memory stand-in for the Upstash REST API, for tests: one JSON command array per POST,
 * answered `{ result }` or `{ error }`. Each command runs whole before the next, as Redis runs
 * them, and the Lua scripts the store sends run as their JavaScript equivalents.
 */
export function createFakeUpstash(options: FakeUpstashOptions) {
  const values = new Map<string, string>();
  const lifetimes = new Map<string, number>();
  const commands: string[][] = [];
  const failure: { answer: FakeAnswer | null } = { answer: null };

  const runClaim = (key: string, cap: number, lifetime: number): number => {
    const stored = values.get(key);
    const used = stored !== undefined ? Number(stored) : 0;
    if (used >= cap) return 0;
    values.set(key, String(used + 1));
    if (lifetimes.has(key) === false) lifetimes.set(key, lifetime);
    return 1;
  };

  const runPrepend = (key: string, id: string, cap: number): number => {
    if (cap < 1) {
      values.set(key, '[]');
      lifetimes.delete(key);
      return 0;
    }
    const stored = values.get(key);
    const list = z
      .array(z.unknown())
      .catch([])
      .parse(stored !== undefined ? parseJson(stored) : []);
    const others = list.flatMap((entry) =>
      z.string().safeParse(entry).success === true && entry !== id ? [String(entry)] : []
    );
    const kept = [id, ...others].slice(0, cap);
    values.set(key, JSON.stringify(kept));
    lifetimes.delete(key);
    return kept.length;
  };

  const getJson = (key: string): unknown => {
    const stored = values.get(key);
    return stored !== undefined ? parseJson(stored) : null;
  };

  const setJson = (key: string, value: unknown) => {
    values.set(key, JSON.stringify(value));
    lifetimes.delete(key);
  };

  const runEnqueue = (key: string, id: string): number => {
    const added = addToQueue(parseQueue(getJson(key)), id);
    setJson(key, added.queue);
    return added.place;
  };

  const runStartNext = (keys: string[], limits: number[]): string | null => {
    const [queueKey, runningKey, budgetKey] = keys;
    const [concurrency, budgetCap, staleBefore, now, lifetime] = limits;
    const stored = values.get(budgetKey);
    const next = takeNext(
      {
        queue: parseQueue(getJson(queueKey)),
        running: parseRunning(getJson(runningKey)),
        used: stored !== undefined ? Number(stored) : 0
      },
      { concurrency, budgetCap, staleBefore, now }
    );
    setJson(queueKey, next.queue);
    setJson(runningKey, next.running);
    if (next.startedID !== null) {
      values.set(budgetKey, String(next.used));
      if (lifetimes.has(budgetKey) === false) lifetimes.set(budgetKey, lifetime);
    }
    return next.startedID;
  };

  const runRelease = (key: string, id: string): number => {
    const running = parseRunning(getJson(key));
    if (id in running === false) return 0;
    setJson(key, removeRunning(running, id));
    return 1;
  };

  const run = (command: string[]): FakeAnswer => {
    const [name, ...args] = command;
    if (name === 'MGET') {
      return {
        status: 200,
        body: {
          result: args.map((key) => {
            const stored = values.get(key);
            return stored !== undefined ? stored : null;
          })
        }
      };
    }
    if (name === 'GET') {
      const stored = values.get(args[0]);
      return { status: 200, body: { result: stored !== undefined ? stored : null } };
    }
    if (name === 'SET') {
      values.set(args[0], args[1]);
      lifetimes.delete(args[0]);
      return { status: 200, body: { result: 'OK' } };
    }
    if (name === 'DEL') {
      const existed = values.delete(args[0]);
      lifetimes.delete(args[0]);
      return { status: 200, body: { result: existed === true ? 1 : 0 } };
    }
    if (name === 'EVAL' && args[0] === claimScript && args[1] === '1') {
      return {
        status: 200,
        body: { result: runClaim(args[2], Number(args[3]), Number(args[4])) }
      };
    }
    if (name === 'EVAL' && args[0] === prependScript && args[1] === '1') {
      return { status: 200, body: { result: runPrepend(args[2], args[3], Number(args[4])) } };
    }
    if (name === 'EVAL' && args[0] === enqueueScript && args[1] === '1') {
      return { status: 200, body: { result: runEnqueue(args[2], args[3]) } };
    }
    if (name === 'EVAL' && args[0] === startNextScript && args[1] === '3') {
      return {
        status: 200,
        body: { result: runStartNext(args.slice(2, 5), args.slice(5).map(Number)) }
      };
    }
    if (name === 'EVAL' && args[0] === releaseScript && args[1] === '1') {
      return { status: 200, body: { result: runRelease(args[2], args[3]) } };
    }
    return { status: 400, body: { error: `ERR unknown command or script '${name}'` } };
  };

  const fakeFetch: typeof fetch = async (_input, init) => {
    const signal = init !== undefined && init.signal !== undefined ? init.signal : null;
    const delay = options.getDelayMilliseconds !== undefined ? options.getDelayMilliseconds() : 0;
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(resolve, delay);
      if (signal !== null) {
        signal.addEventListener('abort', () => {
          clearTimeout(timer);
          reject(signal.reason);
        });
      }
    });
    const headers = new Headers(init !== undefined ? init.headers : undefined);
    if (headers.get('authorization') !== `Bearer ${options.token}`) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (failure.answer !== null) {
      return Response.json(failure.answer.body, { status: failure.answer.status });
    }
    const command = z
      .array(z.string())
      .parse(JSON.parse(String(init !== undefined ? init.body : '[]')));
    commands.push(command);
    const answer = run(command);
    return Response.json(answer.body, { status: answer.status });
  };

  return {
    fetch: fakeFetch,
    values,
    lifetimes,
    commands,
    failNextCalls: (answer: FakeAnswer | null) => {
      failure.answer = answer;
    }
  };
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}
