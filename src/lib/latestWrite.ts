import type { LatestWriteCallbacks, LatestWriter } from '../types';

export function createLatestWriter<Value, Written>({
  write,
  onWritten,
  onFailed
}: LatestWriteCallbacks<Value, Written>): LatestWriter<Value> {
  let isWriting = false;
  let hasWaiting = false;
  let waitingValue: Value | undefined;

  async function writeWaiting(): Promise<void> {
    isWriting = true;
    while (hasWaiting === true) {
      const value = waitingValue as Value;
      hasWaiting = false;
      try {
        const written = await write(value);
        if (hasWaiting === false) onWritten(written);
      } catch (error) {
        if (hasWaiting === false) onFailed(error);
      }
    }
    isWriting = false;
  }

  return {
    write: (value) => {
      waitingValue = value;
      hasWaiting = true;
      if (isWriting === false) void writeWaiting();
    }
  };
}
