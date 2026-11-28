import type { Organization } from './organizations';

export type RequestState<Data> = {
  data: Data | null;
  errorMessage: string | null;
  isLoading: boolean;
  reload: () => void;
  updateData: (update: (data: Data) => Data) => void;
};

export type LatestWriteCallbacks<Value, Written> = {
  write: (value: Value) => Promise<Written>;
  onWritten: (written: Written) => void;
  onFailed: (error: unknown) => void;
};

export type LatestWriter<Value> = {
  write: (value: Value) => void;
};

export type PendingSave = {
  organization: Organization;
  expiresAt: number;
};
