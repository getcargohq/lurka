export type RuleName =
  | 'arbitrary-value'
  | 'palette-color'
  | 'unknown-color'
  | 'raw-color'
  | 'raw-element'
  | 'inline-style'
  | 'app-stylesheet'
  | 'local-primitives';

export type Violation = {
  fileName: string;
  line: number;
  rule: RuleName;
  message: string;
};
