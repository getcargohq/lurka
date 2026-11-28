import { describe, expect, it } from 'vitest';
import { composeDailyList } from './composeDailyList';

const body = {
  subscriptionUuid: 'sub-1',
  userUuid: 'user-1',
  workspaceUuid: 'workspace-1',
  stateUuid: 'state-1',
  timeZone: 'Europe/Paris',
  token: null
};

describe('composing the daily list for Cargo', () => {
  it('refuses a call Cargo did not sign', async () => {
    const result = await composeDailyList({
      rawBody: JSON.stringify(body),
      isFromCargo: false,
      appURL: 'https://signals.example.com'
    });
    expect(result.status).toBe(401);
  });

  it('refuses a body it cannot read, or a time zone Node does not know', async () => {
    const unreadable = await composeDailyList({
      rawBody: 'not json',
      isFromCargo: true,
      appURL: ''
    });
    const unknownZone = await composeDailyList({
      rawBody: JSON.stringify({ ...body, timeZone: 'Mars/Olympus' }),
      isFromCargo: true,
      appURL: ''
    });
    expect(unreadable.status).toBe(400);
    expect(unknownZone.status).toBe(400);
  });

  it('has nothing to say without a token to read as the person', async () => {
    const result = await composeDailyList({
      rawBody: JSON.stringify(body),
      isFromCargo: true,
      appURL: ''
    });
    expect(result).toEqual({ status: 200, body: { outcome: 'nothingToSay' } });
  });
});
