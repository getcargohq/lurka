import { describe, expect, it } from 'vitest';
import {
  buildProfileURL,
  formatAuthor,
  formatHandle,
  formatPostHost,
  getCountLabels,
  getHandlePlatform,
  getPostPlatform
} from './platform';

describe('telling X and LinkedIn apart', () => {
  it('reads the network from the id or handle', () => {
    expect(getPostPlatform('2123850834622742627')).toBe('x');
    expect(getPostPlatform('li-7531920733443121152')).toBe('linkedin');
    expect(getHandlePlatform('acme_example')).toBe('x');
    expect(getHandlePlatform('li-ACoAAExampleMember01')).toBe('linkedin');
  });

  it('links each profile on its own network', () => {
    expect(buildProfileURL('acme_example')).toBe('https://x.com/acme_example');
    expect(buildProfileURL('li-jane-example')).toBe('https://www.linkedin.com/in/jane-example');
  });

  it('shows a chosen LinkedIn name, and no member id', () => {
    expect(formatHandle('acme_example')).toBe('@acme_example');
    expect(formatHandle('li-jane-example')).toBe('in/jane-example');
    expect(formatHandle('li-ACoAAExampleMember01')).toBe('');
    expect(formatPostHost('li-7531920733443121152', 'li-jane-example')).toBe(
      'linkedin.com/in/jane-example'
    );
    expect(formatAuthor('li-7531920733443121152', 'li-jane-example', 'Jane Example')).toBe(
      'Jane Example'
    );
    expect(formatAuthor('2123850834622742627', 'acme_example', 'Acme')).toBe('@acme_example');
  });

  it('names the counts in the network’s words', () => {
    expect(getCountLabels('li-7531920733443121152')).toEqual({
      reposts: 'reactions',
      replies: 'comments',
      quotes: 'reposts'
    });
    expect(getCountLabels('2123850834622742627').reposts).toBe('reposts');
  });
});
