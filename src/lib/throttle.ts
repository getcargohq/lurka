/** Calls `run` at most once per `gap` milliseconds, always with the latest value; the last one waits. */
export function throttleLatest<Value>(
  run: (value: Value) => void,
  gap: number,
  getNow: () => number = () => Date.now()
): (value: Value) => void {
  let lastRun = 0;
  let pending: ReturnType<typeof setTimeout> | undefined;
  let latest: Value | undefined;
  return (value) => {
    latest = value;
    const wait = lastRun + gap - getNow();
    if (wait <= 0) {
      lastRun = getNow();
      run(value);
      return;
    }
    if (pending !== undefined) return;
    pending = setTimeout(() => {
      pending = undefined;
      lastRun = getNow();
      if (latest !== undefined) run(latest);
    }, wait);
  };
}
