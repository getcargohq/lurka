import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkHelp } from './help';

const root = join(import.meta.dirname, '../..');
const servedSkill = readFileSync(join(root, 'public/skill.md'), 'utf8');

describe('the skill agents read', () => {
  it('is served at lurka.ai/skill.md as the same file the repository keeps in skill/', () => {
    expect(readFileSync(join(root, 'skill/SKILL.md'), 'utf8')).toBe(servedSkill);
  });

  it('names only options the command has', () => {
    const options = servedSkill.match(/--[a-z][a-z-]+/g);
    const used = options !== null ? [...new Set(options)] : [];
    expect(used.length).toBeGreaterThan(0);
    for (const option of used) expect(checkHelp).toContain(option);
  });
});
