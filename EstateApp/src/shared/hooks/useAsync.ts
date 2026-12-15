import { DependencyList, useCallback, useEffect, useRef, useState } from 'react';
import { getErrorMessage } from '../utils/getErrorMessage';

// Gọi 1 API khi màn mở (và khi deps đổi): trả về data / loading / error / reload.
// Dùng cho màn chi tiết, danh sách nhỏ không phân trang...
//   const { data, loading, error, reload } = useAsync(() => listingsApi.detail(id), [id]);
export const useAsync = <T>(fn: () => Promise<T>, deps: DependencyList) => {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Chỉ nhận kết quả của lần gọi mới nhất (deps đổi nhanh → bỏ kết quả cũ)
  const callId = useRef(0);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(fn, deps);

  const load = useCallback(
    async (mode: 'load' | 'refresh' = 'load') => {
      const id = ++callId.current;
      mode === 'refresh' ? setRefreshing(true) : setLoading(true);
      setError(null);
      try {
        const result = await run();
        if (id === callId.current) setData(result);
      } catch (e) {
        if (id === callId.current) setError(getErrorMessage(e));
      } finally {
        if (id === callId.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [run],
  );

  useEffect(() => {
    load();
  }, [load]);

  return {
    data,
    setData,
    loading,
    refreshing,
    error,
    reload: () => load(),
    refresh: () => load('refresh'),
  };
};
