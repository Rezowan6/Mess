import { useEffect, useMemo } from "react";
import { useQuery, useQueryClient, type QueryKey } from "@tanstack/react-query";

import type { IPaginationMeta } from "@/shared/types/pagination.types";

interface UseCacheFirstSearchOptions<TItem, TResponse> {
  cacheKey: QueryKey;
  searchKey: QueryKey;

  queryFn: (signal: AbortSignal) => Promise<TResponse>;
  enabled: boolean;

  search: string;
  page: number;
  limit: number;

  getItems: (response: TResponse) => TItem[];
  getMeta?: (response: TResponse) => IPaginationMeta | undefined;

  getItemId: (item: TItem) => string | number;

  matches: (item: TItem, normalizedSearch: string) => boolean;

  mergeItem?: (existing: TItem, incoming: TItem) => TItem;

  minSearchLength?: number;
  staleTime?: number;
  gcTime?: number;
}

const normalize = (value: string) => value.trim().toLowerCase();

export const useCacheFirstSearch = <TItem, TResponse>({
  cacheKey,
  searchKey,
  queryFn,
  enabled,
  search,
  page,
  limit,
  getItems,
  getMeta,
  getItemId,
  matches,
  mergeItem,
  minSearchLength = 2,
  staleTime = 1000 * 30,
  gcTime = 1000 * 60 * 5,
}: UseCacheFirstSearchOptions<TItem, TResponse>) => {
  const queryClient = useQueryClient();

  const normalizedSearch = normalize(search);

  // 1. Observe the shared accumulated cache.
  const cacheQuery = useQuery<TItem[]>({
    queryKey: cacheKey,
    queryFn: async () => [],
    enabled: false,
    initialData: [],
  });

  // 2. Fetch matching data from the server in the background.
  const remoteQuery = useQuery<TResponse>({
    queryKey: searchKey,

    queryFn: ({ signal }) => queryFn(signal),

    enabled:
      enabled &&
      (!normalizedSearch || normalizedSearch.length >= minSearchLength),

    staleTime,
    gcTime,
    retry: false,
  });

  const remoteItems = useMemo(
    () =>
      remoteQuery.isError || !remoteQuery.data
        ? []
        : getItems(remoteQuery.data),
    [remoteQuery.data, remoteQuery.isError, getItems],
  );

  // 3. Merge new server results into the shared cache.
  useEffect(() => {
    if (!remoteQuery.data || remoteQuery.isFetching || remoteQuery.isError) {
      return;
    }

    queryClient.setQueryData<TItem[]>(cacheKey, (current = []) => {
      const itemMap = new Map<string | number, TItem>();

      current.forEach((item) => {
        itemMap.set(getItemId(item), item);
      });

      remoteItems.forEach((incoming) => {
        const id = getItemId(incoming);
        const existing = itemMap.get(id);

        itemMap.set(
          id,
          existing && mergeItem
            ? mergeItem(existing, incoming)
            : existing
              ? { ...existing, ...incoming }
              : incoming,
        );
      });

      return Array.from(itemMap.values());
    });
  }, [
    remoteQuery.data,
    remoteQuery.isFetching,
    remoteQuery.isError,
    remoteItems,
    queryClient,
    cacheKey,
    getItemId,
    mergeItem,
  ]);

  // 4. Combine cached and current server results.
  const mergedItems = useMemo(() => {
    const itemMap = new Map<string | number, TItem>();

    const allItems = [...(cacheQuery.data ?? []), ...remoteItems];

    allItems.forEach((item) => {
      const id = getItemId(item);
      const existing = itemMap.get(id);

      itemMap.set(
        id,
        existing && mergeItem
          ? mergeItem(existing, item)
          : existing
            ? { ...existing, ...item }
            : item,
      );
    });

    return Array.from(itemMap.values());
  }, [cacheQuery.data, remoteItems, getItemId, mergeItem]);

  // 5. Instant local filtering.
  const filteredItems = useMemo(() => {
    if (!normalizedSearch) {
      return mergedItems;
    }

    return mergedItems.filter((item) => matches(item, normalizedSearch));
  }, [mergedItems, normalizedSearch, matches]);

  // 6. Local pagination over accumulated results.
  const visibleItems = useMemo(
    () => filteredItems.slice((page - 1) * limit, page * limit),
    [filteredItems, page, limit],
  );

  const meta = remoteQuery.data ? getMeta?.(remoteQuery.data) : undefined;

  return {
    data: {
      data: visibleItems,
      meta,
    },

    isPending: remoteQuery.isPending && filteredItems.length === 0,
    isError: remoteQuery.isError && filteredItems.length === 0,

    // Background fetching must not trigger table loading UI.
    isFetching: false,

    isFetchingInBackground: remoteQuery.isFetching,

    refetch: remoteQuery.refetch,
  };
};
