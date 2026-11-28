import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { getDemoAnalysis, getDemoBoard, getDemoPublicResult, launchPostID, zeroPostID } from '.';
import { demoReadMilliseconds } from './reading';

describe('the demo', () => {
  it('keeps our launch’s real counts and twenty sample buyers', () => {
    const launch = getDemoAnalysis(launchPostID);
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

  it('replays the read from when the link was pasted, then answers', () => {
    const startedAt = Date.parse('2026-11-28T12:00:00.000Z');
    const reading = getDemoPublicResult(launchPostID, startedAt, startedAt + 3000);
    expect(reading.outcome).toBe('running');
    expect(
      getDemoPublicResult(launchPostID, startedAt, startedAt + demoReadMilliseconds).outcome
    ).toBe('done');
    const zero = getDemoPublicResult(zeroPostID, null, startedAt);
    expect(zero.outcome === 'done' ? zero.summary.breakdown.couldBuy : -1).toBe(0);
    expect(getDemoPublicResult('1234567', null, startedAt).outcome).toBe('failed');
  });

  it('builds a board whose every person engaged with a demo post', () => {
    const board = getDemoBoard();
    expect(board.people.length).toBeGreaterThan(40);
    expect(board.people[0].handle).toBe('mayaops');
    expect(board.stats.cameBack).toBeGreaterThan(5);
    expect(board.companies[0].name).toBe('@northfold');
  });
});

describe('the avatar tones', () => {
  it('keep white initials above 4.5:1 in both themes', () => {
    const css = readFileSync(join(import.meta.dirname, '../../../app/globals.css'), 'utf8');
    const matches = [...css.matchAll(/--(avatar-\d): (#[0-9a-f]{6});/g)];
    expect(new Set(matches.map((match) => match[1])).size).toBe(8);
    const tones = matches.map((match) => match[2]);
    for (const tone of tones) expect(getContrast(tone, '#fafafa')).toBeGreaterThanOrEqual(4.5);
  });
});

function getContrast(first: string, second: string): number {
  const luminance = (hex: string) => {
    const channels = [1, 3, 5].map(
      (start) => Number.parseInt(hex.slice(start, start + 2), 16) / 255
    );
    const [red, green, blue] = channels.map((channel) =>
      channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
    );
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  };
  const [light, dark] = [luminance(first), luminance(second)].sort((left, right) => right - left);
  return (light + 0.05) / (dark + 0.05);
}
