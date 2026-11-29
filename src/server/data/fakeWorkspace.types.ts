export type FakeRecord = { id: string; data: Record<string, unknown>; isVisible: boolean };

export type FakeWorkspaceOptions = {
  /** Whether new writes stay out of query answers until `catchUp`, as Cargo's reads lag. */
  isLagging: boolean;
  /** The work email `email_waterfall` answers, by first name. */
  emails: Record<string, string>;
  /** A refresh that does not merge in time, as when Cargo's merge runs long or fails. */
  isRefreshStuck?: boolean;
};
