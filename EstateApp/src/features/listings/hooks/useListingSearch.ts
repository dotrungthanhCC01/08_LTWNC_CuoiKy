import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getErrorMessage } from '../../../shared/utils/getErrorMessage';
import { listingsApi } from '../api/listings.api';
import { ListingFilters, ListingSummary } from '../types/listing.types';

const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();

const matchLocal = (l: ListingSummary, f: ListingFilters) => {
  if (f.propertyType && l.propertyType !== f.propertyType) return false;
  const keyword = f.keyword?.trim();
  if (keyword) {
    const haystack = normalize(
      [l.title, l.address, l.district, l.city].filter(Boolean).join(' '),
    );
    return normalize(keyword)
      .split(/\s+/)
      .every(word => haystack.includes(word));
  }
  return true;
};

export const useListingSearch = (filters: ListingFilters, pageSize = 20) => {
  const [items, setItems] = useState<ListingSummary[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const callId = useRef(0);

  const { keyword, propertyType, ...serverFilters } = filters;
  const serverKey = JSON.stringify(serverFilters);

  const fetchPage = useCallback(
    async (nextPage: number, mode: 'load' | 'refresh' | 'more') => {
      const id = ++callId.current;
      if (mode === 'load') setLoading(true);
      if (mode === 'refresh') setRefreshing(true);
      if (mode === 'more') setLoadingMore(true);
      setError(null);
      try {
        const res = await listingsApi.search({
          ...(JSON.parse(serverKey) as ListingFilters),
          page: nextPage,
          pageSize,
        });
        if (id !== callId.current) return;
        setItems(prev =>
          nextPage === 1 ? res.items : [...prev, ...res.items],
        );
        setPage(res.page);
        setTotalPages(res.totalPages);
        setTotal(res.total);
      } catch (e) {
        if (id === callId.current) setError(getErrorMessage(e));
      } finally {
        if (id === callId.current) {
          setLoading(false);
          setRefreshing(false);
          setLoadingMore(false);
        }
      }
    },
    [serverKey, pageSize],
  );

  useEffect(() => {
    fetchPage(1, 'load');
  }, [fetchPage]);

  const hasMore = page < totalPages;
  const visible = useMemo(
    () => items.filter(l => matchLocal(l, { keyword, propertyType })),
    [items, keyword, propertyType],
  );

  return {
    items: visible,
    total,
    loading,
    refreshing,
    loadingMore,
    error,
    hasMore,
    reload: () => fetchPage(1, 'load'),
    refresh: () => fetchPage(1, 'refresh'),
    loadMore: () => {
      if (hasMore && !loadingMore && !loading) fetchPage(page + 1, 'more');
    },
  };
};
