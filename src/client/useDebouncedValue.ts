import { useEffect, useState } from 'react';
import { SEARCH_DEBOUNCE_DELAY } from '@/lib/timing';

export function useDebouncedValue<Value>(value: Value): { debouncedValue: Value } {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), SEARCH_DEBOUNCE_DELAY);
    return () => clearTimeout(timer);
  }, [value]);

  return { debouncedValue };
}
