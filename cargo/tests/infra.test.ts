import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

type Resource = {
  kind: string;
  slug: string;
  spec: Record<string, unknown>;
};

const listResourcesPath = fileURLToPath(new URL('./listResources.ts', import.meta.url));

function listResources(): Resource[] {
  const output = execFileSync(process.execPath, ['--import', 'tsx', listResourcesPath], {
    encoding: 'utf8'
  });
  return JSON.parse(output) as Resource[];
}

describe('the Cargo project', () => {
  it('declares one engagers model with every column the app writes, and a folder', () => {
    const resources = listResources();
    const model = resources.find((resource) => resource.slug === 'realreach_engagers');

    expect(resources.map((resource) => resource.kind).sort()).toEqual(['folder', 'model']);
    const config = (model !== undefined ? model.spec.config : {}) as {
      columns: { slug: string }[];
    };
    expect(config.columns.map((column) => column.slug)).toEqual([
      'post_id',
      'handle',
      'name',
      'title',
      'company',
      'website',
      'role',
      'buyer_score',
      'genuine_interest',
      'set_aside',
      'set_aside_reason',
      'how_engaged',
      'what_they_wrote',
      'email',
      'judged_at'
    ]);
  });
});
