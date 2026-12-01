import { describe, expect, it } from 'vitest';
import { parseDeployResult } from './stateDeploy';

describe('parseDeployResult', () => {
  it('reads the last line, whatever the deploy printed before it', () => {
    const output = [
      'Planning 2 resources',
      '{"isDeployed":true,"created":1,"updated":0,"removed":0,"started":0}',
      ''
    ].join('\n');

    expect(parseDeployResult(output)).toEqual({
      isDeployed: true,
      created: 1,
      updated: 0,
      removed: 0,
      started: 0
    });
  });

  it('reads a failed deploy with its error', () => {
    expect(parseDeployResult('{"isDeployed":false,"error":"No access."}')).toEqual({
      isDeployed: false,
      error: 'No access.'
    });
  });

  it('is null when the last line is not an outcome', () => {
    expect(parseDeployResult('Deploying...\nkilled')).toBeNull();
    expect(parseDeployResult('{"isDeployed":"yes"}')).toBeNull();
    expect(parseDeployResult('{"isDeployed":true}')).toBeNull();
    expect(parseDeployResult('')).toBeNull();
  });
});
