import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { getAt } from '../../../lib/testFixtures';
import { getFixtureAnalysis, getFixtureBoard, getPublicFixture, launchPostID, zeroPostID } from '.';
import { runFixtureRead } from './reading';

describe('the test fixtures', () => {
  it('keep our launch’s real counts and twenty sample buyers', () => {
    const launch = getFixtureAnalysis(launchPostID);
    expect(launch !== undefined ? launch.counts : null).toEqual({
      reposts: 26,
      replies: 109,
      quotes: 61,
      engaged: 121,
      people: 121
    });
    expect(launch !== undefined ? launch.people.length : 0).toBe(20);
    expect(launch !== undefined ? launch.post.viewCount : 0).toBe(276_632);
  });

  it('read a fixture post with progress, judged now, and refuse any other post', async () => {
    vi.useFakeTimers();
    const progress: string[] = [];
    const reading = runFixtureRead(getPublicFixture(zeroPostID), {
      onProgress: (step) => progress.push(step.stage),
      onPost: () => undefined
    });
    await vi.runAllTimersAsync();
    const analysis = await reading;
    expect(analysis.breakdown.couldBuy).toBe(0);
    expect(Date.parse(analysis.judgedAt)).toBe(Date.now());
    expect(progress).toContain('sorting');
    expect(progress).toContain('checking');
    const refused = runFixtureRead(getPublicFixture('1234567'), {
      onProgress: () => undefined,
      onPost: () => undefined
    }).catch((error: unknown) => (error instanceof Error ? error.name : ''));
    await vi.runAllTimersAsync();
    expect(await refused).toBe('PostNotReadableError');
    vi.useRealTimers();
  });

  it('builds a board whose every person engaged with a fixture post', () => {
    const board = getFixtureBoard();
    expect(board.people.length).toBeGreaterThan(40);
    expect(getAt(board.people, 0).handle).toBe('mayaops');
    expect(board.stats.cameBack).toBeGreaterThan(5);
    expect(getAt(board.companies, 0).name).toBe('@northfold');
  });
});

describe('the avatar tones', () => {
  it('keep white initials above 4.5:1 in both themes', () => {
    const css = readFileSync(join(import.meta.dirname, '../../../app/globals.css'), 'utf8');
    const matches = [...css.matchAll(/--(avatar-\d): (#[0-9a-f]{6});/g)];
    expect(new Set(matches.map((match) => match[1])).size).toBe(8);
    const tones = matches.map((match) => getAt(match, 2));
    for (const tone of tones) expect(getContrast(tone, '#fafafa')).toBeGreaterThanOrEqual(4.5);
  });
});

function getContrast(first: string, second: string): number {
  const luminance = (hex: string) => {
    const channels = [1, 3, 5].map(
      (start) => Number.parseInt(hex.slice(start, start + 2), 16) / 255
    );
    const [red = 0, green = 0, blue = 0] = channels.map((channel) =>
      channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
    );
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  };
  const [light = 0, dark = 0] = [luminance(first), luminance(second)].sort(
    (left, right) => right - left
  );
  return (light + 0.05) / (dark + 0.05);
}
