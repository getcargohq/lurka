import { describe, expect, it } from 'vitest';
import { readDeployOutcome } from './stateDeploy';

describe('reading what a deploy did', () => {
  it('takes the last line, whatever the CDK printed before it', () => {
    const output =
      'Creating model:tiltly_feed_events\n\n{"isDeployed":true,"created":3,"updated":1,"removed":0,"started":0}\n';

    expect(readDeployOutcome(output)).toEqual({
      isDeployed: true,
      created: 3,
      updated: 1,
      removed: 0,
      started: 0
    });
  });

  it('passes on why a deploy failed', () => {
    expect(readDeployOutcome('{"isDeployed":false,"error":"Forbidden"}')).toEqual({
      isDeployed: false,
      error: 'Forbidden'
    });
  });

  it('finds no outcome when the process stopped before writing one', () => {
    expect(readDeployOutcome('')).toBeNull();
    expect(readDeployOutcome('Error: out of memory')).toBeNull();
    expect(readDeployOutcome('{"created":3}')).toBeNull();
  });
});
