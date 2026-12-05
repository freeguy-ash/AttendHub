import { useCallback, useEffect, useRef, useState } from 'react';
import api from '../services/api';

// Loads data from the API. Pass `interval` (ms) to poll, e.g. live attendance.
export default function useFetch(url, { interval = 0, enabled = true } = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(Boolean(url && enabled));
  const [error, setError] = useState('');
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const load = useCallback(async () => {
    if (!url || !enabled) {
      if (mounted.current) setLoading(false);
      return;
    }
    try {
      const res = await api.get(url);
      if (!mounted.current) return;
      setData(res.data);
      setError('');
    } catch (e) {
      if (!mounted.current) return;
      setError(e.message);
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, [url, enabled]);

  useEffect(() => {
    if (!url || !enabled) {
      setLoading(false);
      return;
    }
    setLoading(true);
    load();
    if (!interval) return;
    const t = setInterval(() => {
      if (!document.hidden) load();
    }, interval);
    return () => clearInterval(t);
  }, [load, interval, url, enabled]);

  return { data, loading, error, reload: load };
}
