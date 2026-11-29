export type FakeUpstashOptions = {
  token: string;
  /** How long the fake waits before answering, so calls made together interleave. */
  getDelayMilliseconds?: () => number;
};

export type FakeAnswer = { status: number; body: unknown };
