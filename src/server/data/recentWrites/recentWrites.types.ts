import type { JudgedPerson, ReadKey } from '../../../types';

/** A read this instance just wrote to the model, held until Cargo's reads return its rows. */
export type RecentRead = {
  workspaceUuid: string;
  read: ReadKey;
  people: JudgedPerson[];
  expiresAt: number;
};
