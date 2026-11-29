export type ServerActionFailure = { isOk: false; message: string };

export type ServerActionResult<Data> = { isOk: true; data: Data } | ServerActionFailure;

export type ParsedActionInput<Input> =
  | { outcome: 'parsed'; input: Input }
  | { outcome: 'notParsed'; failure: ServerActionFailure };
