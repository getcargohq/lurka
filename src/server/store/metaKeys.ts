import { ResultStoreError } from './resultStoreError';

/** The longest key Cargo's workspace meta accepts. */
export const metaKeyMaxLength = 128;

/**
 * A store key as a Cargo meta key. Meta keys allow letters, digits, '.', '_' and '-', so ':'
 * becomes '.'. No store key holds a '.', which keeps the mapping reversible; a key that does,
 * or holds any other character, is refused rather than quietly merged with another.
 */
export function encodeMetaKey(key: string): string {
  if (/^[A-Za-z0-9:_-]+$/.test(key) === false) {
    throw new ResultStoreError(`The store key ${key} has a character Cargo meta cannot hold.`);
  }
  const encoded = key.replace(/:/g, '.');
  if (encoded.length > metaKeyMaxLength) {
    throw new ResultStoreError(
      `The store key ${key} is longer than ${metaKeyMaxLength} characters.`
    );
  }
  return encoded;
}

export function decodeMetaKey(metaKey: string): string {
  return metaKey.replace(/\./g, ':');
}
