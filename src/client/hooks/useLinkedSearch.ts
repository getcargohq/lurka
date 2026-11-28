import { useEffect, useState } from 'react';
import { useDebouncedValue } from './useDebouncedValue';

export function useLinkedSearch(
  linkedSearch: string,
  showSearch: (search: string) => void
): { search: string; setSearch: (search: string) => void } {
  const [search, setSearch] = useState(linkedSearch);
  const [shownLinkedSearch, setShownLinkedSearch] = useState(linkedSearch);
  const [requestedSearch, setRequestedSearch] = useState(linkedSearch);
  if (linkedSearch !== shownLinkedSearch) {
    setShownLinkedSearch(linkedSearch);
    if (linkedSearch !== requestedSearch) {
      setSearch(linkedSearch);
      setRequestedSearch(linkedSearch);
    }
  }
  const { debouncedValue } = useDebouncedValue(search);

  useEffect(() => {
    if (debouncedValue !== search || debouncedValue === requestedSearch) return;
    setRequestedSearch(debouncedValue);
    showSearch(debouncedValue);
  }, [debouncedValue]);

  return { search, setSearch };
}
