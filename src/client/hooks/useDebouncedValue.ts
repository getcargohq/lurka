import { useEffect, useState } from 'react';
import { searchDebounceDelay } from '@/lib/timing';

export function useDebouncedValue<Value>(value: Value): { debouncedValue: Value } {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), searchDebounceDelay);
    return () => clearTimeout(timer);
  }, [value]);

  return { debouncedValue };
}
