import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { errorMessage } from '@/lib/api';
import { useAuth } from '@/store/auth';

interface FetchState<T> {
  data: T | undefined;
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
  setData: Dispatch<SetStateAction<T | undefined>>;
}

/**
 * Ma'lumot yuklash uchun umumiy hook (DRY).
 * `key` o'zgarganda qayta yuklaydi; eski so'rov javobi yangisini bosib ketmaydi.
 * `enabled=false` bo'lsa yoki sessiya hali tasdiqlanmagan bo'lsa so'rov yuborilmaydi
 * (ortiqcha 401 so'rovlar ketmaydi).
 */
export function useFetch<T>(fetcher: () => Promise<T>, key: string, enabled = true): FetchState<T> {
  const authed = useAuth((s) => s.status === 'authenticated');
  const active = enabled && authed;
  const [data, setData] = useState<T | undefined>(undefined);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    try {
      const result = await fetcherRef.current();
      if (id === requestId.current) setData(result);
    } catch (err) {
      if (id === requestId.current) setError(errorMessage(err));
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (active) load();
    else if (!enabled) setLoading(false);
  }, [key, active, enabled, load]);

  return { data, loading, error, reload: load, setData };
}
