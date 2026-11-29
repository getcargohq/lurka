import { describe, expect, it } from 'vitest';
import { parseDeployOutcome } from './stateDeploy';

describe('parseDeployOutcome', () => {
  it('reads the last line, whatever the deploy printed before it', () => {
    const output = [
      'Planning 2 resources',
      '{"isDeployed":true,"created":1,"updated":0,"removed":0,"started":0}',
      ''
    ].join('\n');

    expect(parseDeployOutcome(output)).toEqual({
      isDeployed: true,
      created: 1,
      updated: 0,
      removed: 0,
      started: 0
    });
  });

  it('reads a failed deploy with its error', () => {
    expect(parseDeployOutcome('{"isDeployed":false,"error":"No access."}')).toEqual({
      isDeployed: false,
      error: 'No access.'
    });
  });

  it('is null when the last line is not an outcome', () => {
    expect(parseDeployOutcome('Deploying...\nkilled')).toBeNull();
    expect(parseDeployOutcome('{"isDeployed":"yes"}')).toBeNull();
    expect(parseDeployOutcome('{"isDeployed":true}')).toBeNull();
    expect(parseDeployOutcome('')).toBeNull();
  });
});
