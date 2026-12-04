import { describe, expect, it } from 'vitest';
import {
  buildActivityURN,
  buildProfileURL,
  checkIsHandle,
  formatAudience,
  formatAuthor,
  formatHandle,
  formatPostHost,
  getCountLabels,
  getFollowUpLabel,
  getPlatform,
  getReachLabel
} from './platform';

describe('telling X and LinkedIn apart', () => {
  it('reads the network from the id or handle', () => {
    expect(getPlatform('2123850834622742627')).toBe('x');
    expect(getPlatform('li-7531920733443121152')).toBe('linkedin');
    expect(getPlatform('acme_example')).toBe('x');
    expect(getPlatform('li-ACoAAExampleMember01')).toBe('linkedin');
  });

  it('takes only handles Lurka could have stored', () => {
    expect(checkIsHandle('acme_example')).toBe(true);
    expect(checkIsHandle('li-jane-example')).toBe(true);
    expect(checkIsHandle('acme example')).toBe(false);
    expect(checkIsHandle('li-')).toBe(false);
    expect(buildActivityURN('li-7531920733443121152')).toBe('urn:li:activity:7531920733443121152');
  });

  it('offers each network its own way to follow up', () => {
    expect(getFollowUpLabel('acme_example')).toBe('Reply on X');
    expect(getFollowUpLabel('li-jane-example')).toBe('Open on LinkedIn');
    expect(getReachLabel('li-jane-example')).toBe('Message on LinkedIn');
    expect(formatAudience('acme_example', 1200)).toBe('1.2K followers');
    expect(formatAudience('li-jane-example', 1200)).toBe('LinkedIn');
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
