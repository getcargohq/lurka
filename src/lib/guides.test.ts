import { describe, expect, it } from 'vitest';
import { GUIDES, getGuide, getOtherGuides } from './guides';
import { getAt } from './testFixtures';

describe('the guides', () => {
  it('resolves every slug to its own guide, and an unknown slug to none', () => {
    for (const guide of GUIDES) {
      expect(getGuide(guide.slug)).toBe(guide);
    }
    expect(getGuide('how-to-go-viral')).toBeNull();
    expect(getGuide('')).toBeNull();
  });

  it('gives every guide a distinct slug that is safe in an address as it is', () => {
    const slugs = GUIDES.map((guide) => guide.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) {
      expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    }
  });

  it('links a guide to the others, never to itself', () => {
    const first = getAt(GUIDES, 0);
    const others = getOtherGuides(first.slug);
    expect(others).toHaveLength(GUIDES.length - 1);
    expect(others).not.toContain(first);
  });
});
