import { describe, expect, it } from 'vitest';
import {
  buildPostURL,
  getResultID,
  getResultNetwork,
  parseAuthorParams,
  parseLinkedInShareLink,
  parsePostID,
  parseResultParams
} from './postURL';

describe('reading a post id from what was pasted', () => {
  it('reads X and Twitter links, with or without the scheme, and bare ids', () => {
    expect(parsePostID('https://x.com/acme/status/2123850834622742627')).toBe(
      '2123850834622742627'
    );
    expect(parsePostID('twitter.com/acme/status/2123850834622742627?s=20')).toBe(
      '2123850834622742627'
    );
    expect(parsePostID('https://x.com/i/web/status/2123850834622742627')).toBe(
      '2123850834622742627'
    );
    expect(parsePostID(' 2123850834622742627 ')).toBe('2123850834622742627');
  });

  it('refuses anything that is not a post', () => {
    expect(parsePostID('https://x.com/acme')).toBeNull();
    expect(parsePostID('https://evil.example/acme/status/2123850834622742627')).toBeNull();
    expect(parsePostID('hello')).toBeNull();
  });
});

describe('reading a LinkedIn post', () => {
  const KEY = 'li-7531920733443121152';

  it('reads the feed link, the shared link, the URN and a key Lurka made', () => {
    expect(
      parsePostID('https://www.linkedin.com/feed/update/urn:li:activity:7531920733443121152/')
    ).toBe(KEY);
    expect(
      parsePostID(
        'https://www.linkedin.com/posts/jane-example_launch-day-activity-7531920733443121152-AbCd?utm_source=share'
      )
    ).toBe(KEY);
    expect(parsePostID('linkedin.com/feed/update/urn%3Ali%3Aactivity%3A7531920733443121152')).toBe(
      KEY
    );
    expect(parsePostID('urn:li:activity:7531920733443121152')).toBe(KEY);
    expect(parsePostID(KEY)).toBe(KEY);
  });

  it('refuses LinkedIn links that are not a post, and lookalike hosts', () => {
    expect(parsePostID('https://www.linkedin.com/in/jane-example')).toBeNull();
    expect(
      parsePostID(
        'https://linkedin.com.evil.example/feed/update/urn:li:activity:7531920733443121152'
      )
    ).toBeNull();
    expect(parsePostID('li-abc')).toBeNull();
  });

  it('turns a link by content id into the feed address enrichPost reads, never a post id', () => {
    const UGC = 'https://www.linkedin.com/feed/update/urn:li:ugcPost:7531920733443100001/';
    const shared =
      'https://www.linkedin.com/posts/jane-example_launch-day-ugcPost-7531920733443100001-hZfU/?utm_source=share';
    expect(parsePostID(shared)).toBeNull();
    expect(parseLinkedInShareLink(shared)).toBe(UGC);
    expect(
      parseLinkedInShareLink('linkedin.com/feed/update/urn%3Ali%3AugcPost%3A7531920733443100001')
    ).toBe(UGC);
    expect(parseLinkedInShareLink('urn:li:ugcPost:7531920733443100001')).toBe(UGC);
    expect(
      parseLinkedInShareLink(
        'https://fr.linkedin.com/posts/jane-example_launch-share-7531920733443100001-AbCd'
      )
    ).toBe('https://www.linkedin.com/feed/update/urn:li:share:7531920733443100001/');
  });

  it('leaves activity links, other links and lookalike hosts to parsePostID', () => {
    expect(
      parseLinkedInShareLink(
        'https://www.linkedin.com/feed/update/urn:li:activity:7531920733443121152/'
      )
    ).toBeNull();
    expect(parseLinkedInShareLink('https://www.linkedin.com/in/jane-example')).toBeNull();
    expect(
      parseLinkedInShareLink(
        'https://linkedin.com.evil.example/feed/update/urn:li:ugcPost:7531920733443100001'
      )
    ).toBeNull();
  });

  it('builds the post link, the result address and reads it back', () => {
    expect(buildPostURL('', KEY)).toBe(
      'https://www.linkedin.com/feed/update/urn:li:activity:7531920733443121152/'
    );
    expect(getResultNetwork(KEY)).toBe('li');
    expect(getResultID(KEY)).toBe('7531920733443121152');
    expect(parseResultParams('li', '7531920733443121152')).toBe(KEY);
    expect(parseResultParams('x', '2123850834622742627')).toBe('2123850834622742627');
    expect(parseResultParams('fb', '2123850834622742627')).toBeNull();
    expect(parseResultParams('li', 'li-7531920733443121152')).toBeNull();
  });
});

describe('reading an author page address', () => {
  it('names an X handle or a LinkedIn profile, and nobody for anything else', () => {
    expect(parseAuthorParams('x', 'acme_labs')).toBe('acme_labs');
    expect(parseAuthorParams('li', 'jane-example')).toBe('li-jane-example');
    expect(parseAuthorParams('x', 'not-a-handle')).toBeNull();
    expect(parseAuthorParams('x', 'li-jane-example')).toBeNull();
    expect(parseAuthorParams('fb', 'acme')).toBeNull();
  });
});
