/** Calls `run` at most once per `gap` milliseconds, always with the latest value; the last one waits. */
export function throttleLatest<Value>(
  run: (value: Value) => void,
  gap: number,
  getNow: () => number = () => Date.now()
): (value: Value) => void {
  const state: { lastRun: number; isPending: boolean; latest: Value | undefined } = {
    lastRun: 0,
    isPending: false,
    latest: undefined
  };
  return (value) => {
    state.latest = value;
    const wait = state.lastRun + gap - getNow();
    if (wait <= 0) {
      state.lastRun = getNow();
      run(value);
      return;
    }
    if (state.isPending === true) return;
    state.isPending = true;
    setTimeout(() => {
      state.isPending = false;
      state.lastRun = getNow();
      if (state.latest !== undefined) run(state.latest);
    }, wait);
  };
}
