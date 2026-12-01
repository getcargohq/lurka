import { describe, expect, it } from 'vitest';
import { buildOAuthHeader, encodeOAuth, signOAuthRequest } from './oauth';

// The worked example in X's "Creating a signature" guide for OAuth 1.0a. Its keys are the
// guide's sample values, not live credentials.
const GUIDE_CREDENTIALS = {
  consumerKey: 'xvz1evFS4wEEPTGEFPHBog',
  consumerSecret: 'kAcSOqF21Fu85e7zjz7ZN2U4ZRhfV3WpwPAoE3Z7kBw',
  accessToken: '370773112-GmHxMAgYyLbNEtIKZeRNFsMKPR9EyMZeS9weJAEb',
  accessSecret: 'LswwdoUaIvS8ltyTt5jkRh4J50vUPVVHtR2YPi5kE'
};

const GUIDE_REQUEST = {
  method: 'POST',
  url: 'https://api.twitter.com/1.1/statuses/update.json?include_entities=true',
  formParameters: { status: 'Hello Ladies + Gentlemen, a signed OAuth request!' }
};

const GUIDE_NONCE = 'kYjzVBB8Y0ZFabxSWbWovY3uYSQ2pTgmZeNu2VS4cg';
const GUIDE_TIMESTAMP = '1318622958';

describe('OAuth 1.0a signing', () => {
  it('gives the signature from X’s worked example', () => {
    expect(
      signOAuthRequest(GUIDE_REQUEST, GUIDE_CREDENTIALS, {
        oauth_consumer_key: GUIDE_CREDENTIALS.consumerKey,
        oauth_nonce: GUIDE_NONCE,
        oauth_signature_method: 'HMAC-SHA1',
        oauth_timestamp: GUIDE_TIMESTAMP,
        oauth_token: GUIDE_CREDENTIALS.accessToken,
        oauth_version: '1.0'
      })
    ).toBe('hCtSmYh+iHYCEqBWrE7C7hYmtUk=');
  });

  it('puts the encoded signature and every oauth field in the header', () => {
    const header = buildOAuthHeader(GUIDE_REQUEST, GUIDE_CREDENTIALS, GUIDE_NONCE, GUIDE_TIMESTAMP);

    expect(header.startsWith('OAuth ')).toBe(true);
    expect(header).toContain('oauth_signature="hCtSmYh%2BiHYCEqBWrE7C7hYmtUk%3D"');
    expect(header).toContain(`oauth_nonce="${GUIDE_NONCE}"`);
    expect(header).toContain('oauth_signature_method="HMAC-SHA1"');
  });

  it('signs query parameters, so changing one changes the signature', () => {
    const sign = (url: string) =>
      buildOAuthHeader({ method: 'GET', url, formParameters: {} }, GUIDE_CREDENTIALS, 'n', '1');

    expect(sign('https://api.x.com/2/users/1/mentions?since_id=10')).not.toBe(
      sign('https://api.x.com/2/users/1/mentions?since_id=11')
    );
  });

  it('encodes the characters encodeURIComponent leaves alone', () => {
    expect(encodeOAuth("it's (fine)!*")).toBe('it%27s%20%28fine%29%21%2A');
  });
});
