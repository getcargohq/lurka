import { useCallback, useEffect, useRef, useState } from 'react';
import { normalizeError } from '@/lib/errors';
import type { RequestState } from '@/types';

const shownRequestData = new Map<string, unknown>();

export function useRequest<Data>(
  loadData: () => Promise<Data>,
  requestKey: string,
  initialData: Data | null = null
): RequestState<Data> {
  const rememberedData = shownRequestData.get(requestKey) as Data | undefined;
  const shownData =
    initialData !== null ? initialData : rememberedData !== undefined ? rememberedData : null;
  const [data, setData] = useState<Data | null>(shownData);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(shownData === null);
  const [reloadCount, setReloadCount] = useState(0);
  const skippedRequestKeyRef = useRef(initialData === null ? null : requestKey);

  useEffect(() => {
    if (initialData !== null) shownRequestData.set(requestKey, initialData);
  }, [requestKey, initialData]);

  useEffect(() => {
    if (skippedRequestKeyRef.current === requestKey) {
      skippedRequestKeyRef.current = null;
      return;
    }
    let isCurrent = true;
    setIsLoading(shownRequestData.has(requestKey) === false);
    loadData()
      .then((loadedData) => {
        shownRequestData.set(requestKey, loadedData);
        if (isCurrent === false) return;
        setData(loadedData);
        setErrorMessage(null);
      })
      .catch((error: unknown) => {
        if (isCurrent === true) setErrorMessage(normalizeError(error));
      })
      .finally(() => {
        if (isCurrent === true) setIsLoading(false);
      });
    return () => {
      isCurrent = false;
    };
  }, [requestKey, reloadCount]);

  const reload = useCallback(() => setReloadCount((count) => count + 1), []);
  const updateData = useCallback(
    (update: (data: Data) => Data) =>
      setData((current) => {
        if (current === null) return current;
        const updatedData = update(current);
        shownRequestData.set(requestKey, updatedData);
        return updatedData;
      }),
    [requestKey]
  );
  return { data, errorMessage, isLoading, reload, updateData };
}
