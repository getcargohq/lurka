import { describe, expect, it } from 'vitest';
import { findRoleByOption, getRoleGroupLabel, getRoleOption, ROLE_DEFINITIONS } from './roles';
import { getAt } from './testFixtures';

describe('roles', () => {
  it('finds a role from the option Jev picked, whatever its case and spacing', () => {
    const first = getAt(ROLE_DEFINITIONS, 0);

    expect(findRoleByOption(` ${first.option.toUpperCase()} `)).toBe(first.role);
    expect(findRoleByOption('Something Jev was never offered')).toBeNull();
  });

  it('round-trips every role through its option', () => {
    for (const definition of ROLE_DEFINITIONS) {
      expect(findRoleByOption(getRoleOption(definition.role))).toBe(definition.role);
    }
  });

  it('names a role for the breakdown', () => {
    expect(getRoleGroupLabel('unrelated')).toBe('Other');
  });
});
