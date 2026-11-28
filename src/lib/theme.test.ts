import { describe, expect, it } from 'vitest';
import { getAppliedTheme, parseThemeMode } from './theme';

describe('parseThemeMode', () => {
  it('keeps a stored choice', () => {
    expect(parseThemeMode('dark')).toBe('dark');
    expect(parseThemeMode('light')).toBe('light');
  });

  it('is light when nothing usable is stored', () => {
    expect(parseThemeMode(null)).toBe('light');
    expect(parseThemeMode('sepia')).toBe('light');
  });
});

describe('getAppliedTheme', () => {
  it('follows the system only in system mode', () => {
    expect(getAppliedTheme('system', true)).toBe('dark');
    expect(getAppliedTheme('system', false)).toBe('light');
    expect(getAppliedTheme('light', true)).toBe('light');
    expect(getAppliedTheme('dark', false)).toBe('dark');
  });
});
