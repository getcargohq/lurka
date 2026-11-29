export type TextKind = 'pull-request' | 'commit' | 'file';

export type TextToCheck = {
  source: string;
  kind: TextKind;
  text: string;
};

export type TextViolation = {
  source: string;
  line: number;
  rule: string;
  message: string;
};

export type LineRule = {
  rule: string;
  message: string;
  kinds: TextKind[];
  pattern: RegExp;
};
