import { describe, expect, it, vi } from 'vitest';
import { AccessRefusedError, WorkspaceNotPickedError } from '../cargo/errors';
import { describeActionError } from './runCargoAction';

describe('describeActionError', () => {
  it('hides access-token details from the person using the app', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const message = describeActionError(
      Object.assign(new Error('Unauthorized. Send a bearer token in the Authorization header.'), {
        status: 401
      })
    );
    expect(message).toContain("don't have access to this data");
    expect(message).not.toContain('bearer');
  });

  it('treats a 403 as an access problem too', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(describeActionError(Object.assign(new Error('Forbidden'), { status: 403 }))).toContain(
      "don't have access to this data"
    );
  });

  it('asks to sign in or pick a workspace when that is what is missing', () => {
    expect(describeActionError(new AccessRefusedError(401, 'Sign in to continue.'))).toBe(
      'Sign in to continue.'
    );
    expect(describeActionError(new WorkspaceNotPickedError())).toBe(
      'Pick a workspace to continue.'
    );
  });

  it('keeps a message that only mentions access but is not a 401 or 403', () => {
    expect(describeActionError(new Error('Unauthorized domain in the CSV.'))).toBe(
      'Unauthorized domain in the CSV.'
    );
  });
});
