import type { CargoClient } from '../server/data/client.types';

export type ResponseCookie = {
  name: string;
  value: string;
  path: string;
  maxAge: number;
  httpOnly: boolean;
  secure: boolean;
  sameSite: 'lax';
};

export type ServerActionResult<Data> =
  | { isOk: true; data: Data; message: string }
  | { isOk: false; message: string };

export type ServerActionFailure = { isOk: false; message: string };

export type ParsedActionInput<Input> =
  | { outcome: 'parsed'; input: Input }
  | { outcome: 'notParsed'; failure: ServerActionFailure };

export type CargoActionMessages = {
  success: string;
  missing: string;
};

export type CargoAction<Data> = {
  run: (client: CargoClient) => Promise<Data | null>;
  messages: CargoActionMessages;
  refreshesPage: boolean;
};
