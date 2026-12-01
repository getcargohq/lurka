import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CHECK_HELP } from './help';

const ROOT = join(import.meta.dirname, '../..');
const SERVED_SKILL = readFileSync(join(ROOT, 'public/skill.md'), 'utf8');

describe('the skill agents read', () => {
  it('is served at lurka.ai/skill.md as the same file the repository keeps in skill/', () => {
    expect(readFileSync(join(ROOT, 'skill/SKILL.md'), 'utf8')).toBe(SERVED_SKILL);
  });

  it('names only options the command has', () => {
    const options = SERVED_SKILL.match(/--[a-z][a-z-]+/g);
    const used = options !== null ? [...new Set(options)] : [];
    expect(used.length).toBeGreaterThan(0);
    for (const option of used) expect(CHECK_HELP).toContain(option);
  });
});
