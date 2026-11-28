import { cookies } from 'next/headers';
import type { ResponseCookie } from '../../../types';
import type { CargoSession } from '../client.types';
import { createDemoCargoClient } from './client';
import type { DemoChanges } from './store';
import { createInitialChanges } from './store';

const cookieName = 'tiltly-demo';
const cookieLifetime = 60 * 60 * 24 * 30;

async function readChanges(): Promise<DemoChanges> {
  const initialChanges = createInitialChanges();
  try {
    const cookieStore = await cookies();
    const storedCookie = cookieStore.get(cookieName);
    if (storedCookie === undefined) return initialChanges;
    const stored = storedCookie.value;
    const parsed = JSON.parse(decodeURIComponent(stored)) as Partial<DemoChanges>;
    return {
      ...initialChanges,
      ...parsed,
      settings: { ...initialChanges.settings, ...parsed.settings }
    };
  } catch {
    return initialChanges;
  }
}

function buildChangesCookie(changes: DemoChanges): ResponseCookie {
  return {
    name: cookieName,
    value: JSON.stringify(changes),
    path: '/',
    maxAge: cookieLifetime,
    httpOnly: false,
    secure: false,
    sameSite: 'lax'
  };
}

export async function openDemoSession(): Promise<CargoSession> {
  const changes = await readChanges();
  const changesAtStart = JSON.stringify(changes);
  return {
    client: createDemoCargoClient(changes),
    getResponseCookies: () =>
      JSON.stringify(changes) === changesAtStart ? [] : [buildChangesCookie(changes)]
  };
}
