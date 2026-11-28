import { describe, expect, it } from 'vitest';
import { buildSellsToRequest, readSellsTo } from './sellsTo';
import { readXPost } from './xParsing';

describe('who the post author sells to', () => {
  it('asks with the author’s bio, website and post', () => {
    const post = readXPost({
      tweet_id: '1',
      text: 'We launched agents for outbound',
      author: {
        handle: 'acme',
        name: 'Acme',
        bio: 'Outbound for B2B teams',
        website: 'https://acme.example'
      }
    });
    const request = buildSellsToRequest(post);

    expect(request.prompt).toContain('Bio: Outbound for B2B teams');
    expect(request.prompt).toContain('Website: https://acme.example');
    expect(request.prompt).toContain('Post: We launched agents for outbound');
  });

  it('reads the answer as an object or as JSON text, and falls back when unusable', () => {
    expect(readSellsTo({ answer: { sellsTo: 'a CRM for agencies.' } })).toBe('a CRM for agencies');
    expect(readSellsTo({ answer: '{"sellsTo":"payroll software"}' })).toBe('payroll software');
    expect(readSellsTo({ answer: 'not json' })).toBe('a B2B software product');
    expect(readSellsTo(undefined)).toBe('a B2B software product');
  });
});
