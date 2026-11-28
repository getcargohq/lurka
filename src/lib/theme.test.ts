import { describe, expect, it } from 'vitest';
import { getResolvedTheme, parseThemeMode } from './theme';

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

describe('getResolvedTheme', () => {
  it('follows the system only in system mode', () => {
    expect(getResolvedTheme('system', true)).toBe('dark');
    expect(getResolvedTheme('system', false)).toBe('light');
    expect(getResolvedTheme('light', true)).toBe('light');
    expect(getResolvedTheme('dark', false)).toBe('dark');
  });
});
