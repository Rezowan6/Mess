import { useEffect, useMemo } from "react";
import { useQuery, useQueryClient, type QueryKey } from "@tanstack/react-query";

import type { IPaginationMeta } from "@/shared/types/pagination.types";
import { useDebouncedSearch } from "./useDebouncedSearch";

interface UseCacheFirstSearchOptions<TItem, TResponse> {
  cacheKey: QueryKey;
  searchKey: (search: string) => QueryKey;

  queryFn: (signal: AbortSignal, search: string) => Promise<TResponse>;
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
  const { search: remoteSearch, normalizedSearch: currentSearch, isDebouncing } =
    useDebouncedSearch(normalizedSearch);

  // 1. Observe the shared accumulated cache.
  const cacheQuery = useQuery<TItem[]>({
    queryKey: cacheKey,
    queryFn: async () => [],
    enabled: false,
    initialData: [],
  });

  // 2. Fetch matching data from the server in the background.
  const remoteQuery = useQuery<TResponse>({
    queryKey: searchKey(currentSearch),

    queryFn: ({ signal }) => queryFn(signal, remoteSearch),

    enabled:
      enabled &&
      !isDebouncing &&
      (!remoteSearch || remoteSearch.length >= minSearchLength),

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
  const hasCurrentRemoteData =
    Boolean(remoteQuery.data) && !remoteQuery.isError && !isDebouncing;
  const filteredItems = useMemo(() => {
    if (!normalizedSearch) {
      return hasCurrentRemoteData ? remoteItems : mergedItems;
    }

    const sourceItems = hasCurrentRemoteData ? remoteItems : mergedItems;
    return sourceItems.filter((item) => matches(item, normalizedSearch));
  }, [
    hasCurrentRemoteData,
    mergedItems,
    remoteItems,
    normalizedSearch,
    matches,
  ]);

  // Use server pagination once its matching response is available; paginate
  // the accumulated cache only while a new search is waiting for its response.
  const visibleItems = useMemo(
    () =>
      hasCurrentRemoteData
        ? filteredItems
        : filteredItems.slice((page - 1) * limit, page * limit),
    [filteredItems, hasCurrentRemoteData, page, limit],
  );

  const serverMeta =
    hasCurrentRemoteData && remoteQuery.data
      ? getMeta?.(remoteQuery.data)
      : undefined;
  const meta: IPaginationMeta = serverMeta
    ? { ...serverMeta, page }
    : {
        page,
        limit,
        total: filteredItems.length,
        totalPages: Math.ceil(filteredItems.length / limit),
      };

  return {
    data: {
      data: visibleItems,
      meta,
    },

    isPending:
      remoteQuery.isPending &&
      cacheQuery.data.length === 0 &&
      !isDebouncing,
    isError: remoteQuery.isError && filteredItems.length === 0,
    isInitialLoading:
      remoteQuery.isPending && cacheQuery.data.length === 0 && !isDebouncing,
    isFetching: remoteQuery.isFetching,
    isFetchingInBackground:
      isDebouncing ||
      (remoteQuery.isFetching &&
        (cacheQuery.data.length > 0 || filteredItems.length > 0)),
    hasCachedData: cacheQuery.data.length > 0 || filteredItems.length > 0,

    refetch: remoteQuery.refetch,
  };
};
