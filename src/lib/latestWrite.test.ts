import { describe, expect, it } from 'vitest';
import { createLatestWriter } from './latestWrite';

function createControlledWrite() {
  const calls: { value: boolean; finish: () => void; fail: () => void }[] = [];
  const write = (value: boolean) =>
    new Promise<boolean>((resolve, reject) => {
      calls.push({
        value,
        finish: () => resolve(value),
        fail: () => reject(new Error('We could not save that company.'))
      });
    });
  return { calls, write };
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('createLatestWriter', () => {
  it('writes only the last value chosen while a write is running', async () => {
    const { calls, write } = createControlledWrite();
    const written: boolean[] = [];
    const writer = createLatestWriter({
      write,
      onWritten: (value) => written.push(value),
      onFailed: () => {}
    });

    writer.write(true);
    writer.write(false);
    writer.write(true);
    writer.write(false);
    calls[0]?.finish();
    await settle();
    calls[1]?.finish();
    await settle();

    expect(calls.map((call) => call.value)).toEqual([true, false]);
    expect(written).toEqual([false]);
  });

  it('reports a failure only when nothing newer is waiting', async () => {
    const { calls, write } = createControlledWrite();
    const failures: unknown[] = [];
    const written: boolean[] = [];
    const writer = createLatestWriter({
      write,
      onWritten: (value) => written.push(value),
      onFailed: (error) => failures.push(error)
    });

    writer.write(true);
    writer.write(false);
    calls[0]?.fail();
    await settle();
    calls[1]?.fail();
    await settle();

    expect(failures).toHaveLength(1);
    expect(written).toEqual([]);
  });
});
