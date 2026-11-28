const pendingPostKey = 'realreach-pending-post';

/** Keeps what was pasted signed out, so Home's composer starts with it after sign-in. */
export function rememberPendingPost(postURL: string): void {
  try {
    window.localStorage.setItem(pendingPostKey, postURL);
  } catch {
    // Storage can be off (a private window): the paste is simply not carried over.
  }
}

/** The post pasted before sign-in, once: reading it forgets it. */
export function takePendingPost(): string {
  try {
    const value = window.localStorage.getItem(pendingPostKey);
    window.localStorage.removeItem(pendingPostKey);
    return value !== null ? value : '';
  } catch {
    return '';
  }
}
