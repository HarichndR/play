import { useState, useEffect, useRef, useCallback } from 'react';
import { PAGINATION } from './constants';

interface UseInfiniteScrollOptions<T> {
  fetchData: (page: number, limit: number) => Promise<{ data: T[]; hasMore: boolean }>;
  dependencies?: unknown[];
}

export function useInfiniteScroll<T>({ fetchData, dependencies = [] }: UseInfiniteScrollOptions<T>) {
  const [items, setItems] = useState<T[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [limit, setLimit] = useState<number>(PAGINATION.DESKTOP_LIMIT);

  const observerRef = useRef<IntersectionObserver | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  // Set correct limit depending on viewport width
  useEffect(() => {
    const checkViewport = () => {
      if (window.innerWidth <= 768) {
        setLimit(PAGINATION.MOBILE_LIMIT);
      } else {
        setLimit(PAGINATION.DESKTOP_LIMIT);
      }
    };
    checkViewport();
    window.addEventListener('resize', checkViewport);
    return () => window.removeEventListener('resize', checkViewport);
  }, []);

  const loadInitial = useCallback(async () => {
    setLoading(true);
    try {
      const result = await fetchData(1, limit);
      setItems(result.data);
      setHasMore(result.hasMore);
      setPage(2);
    } catch (error) {
      console.error('Error loading initial data:', error);
    } finally {
      setLoading(false);
    }
  }, [fetchData, limit]);

  // Reset items when dependencies change
  useEffect(() => {
    setTimeout(() => {
      setItems([]);
      setPage(1);
      setHasMore(true);
      
      // Trigger first load
      loadInitial();
    }, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...dependencies, limit]);

  const loadMore = useCallback(async () => {
    if (loading || !hasMore) return;
    setLoading(true);
    try {
      const result = await fetchData(page, limit);
      setItems((prev) => [...prev, ...result.data]);
      setHasMore(result.hasMore);
      setPage((prev) => prev + 1);
    } catch (error) {
      console.error('Error loading more data:', error);
    } finally {
      setLoading(false);
    }
  }, [page, limit, loading, hasMore, fetchData]);

  useEffect(() => {
    if (loading) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore) {
          loadMore();
        }
      },
      { threshold: 0.1 }
    );

    if (sentinelRef.current) {
      observer.observe(sentinelRef.current);
    }

    observerRef.current = observer;

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [loadMore, loading, hasMore]);

  return {
    items,
    setItems,
    loading,
    hasMore,
    sentinelRef,
  };
}
