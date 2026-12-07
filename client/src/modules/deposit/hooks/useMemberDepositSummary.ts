import { useQuery, useQueryClient } from "@tanstack/react-query";

import { depositApi } from "../api/deposit.api";

import { queryKeys } from "@/shared/constants/queryKeys";

import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";
import type {
  IDepositListResponse,
  IDepositQuery,
} from "../types/deposit.types";
import type { IDeposit } from "../types/deposit.types";
import { useEffect, useMemo } from "react";

const normalize = (value: string) => value.trim().toLowerCase();

const mergeDepositRows = (
  existing: IDeposit[],
  incoming: IDeposit[],
): IDeposit[] => {
  const depositMap = new Map<number, IDeposit>();

  existing.forEach((item) => {
    depositMap.set(item.memberId, item);
  });

  incoming.forEach((item) => {
    const previous = depositMap.get(item.memberId);

    depositMap.set(item.memberId, {
      ...previous,
      ...item,
      member: {
        ...previous?.member,
        ...item.member,
      },
    });
  });

  return Array.from(depositMap.values());
};

export const useMemberDepositSummary = (params?: IDepositQuery) => {
  const { tenantId, mealSessionId } = useCurrentTenantContext();
  const queryClient = useQueryClient();

  const normalizedSearch = normalize(params?.search ?? "");

  const page = params?.page ?? 1;
  const limit = params?.limit ?? 10;

  const cacheKey = queryKeys.deposits.memberSummary(tenantId, mealSessionId);

  const requestParams = useMemo(
    () => ({
      ...params,
      page,
      limit,
      search: normalizedSearch || undefined,
    }),
    [params, page, limit, normalizedSearch],
  );

  const searchKey = queryKeys.deposits.memberSummarySearch(
    tenantId,
    mealSessionId,
    requestParams,
  );

  // 1. Shared accumulated cache
  const cacheQuery = useQuery<IDeposit[]>({
    queryKey: cacheKey,

    queryFn: async () => [],

    enabled: false,

    initialData: [],
  });

  // 2. Background server search
  const searchQuery = useQuery<IDepositListResponse>({
    queryKey: searchKey,

    queryFn: ({ signal }) =>
      depositApi.memberDepositSummary(requestParams, signal),

    enabled: Boolean(tenantId && mealSessionId),

    staleTime: 1000 * 30,

    gcTime: 1000 * 60 * 5,

    retry: false,
  });

  // 3. Merge successful API response into shared cache
  useEffect(() => {
    if (!searchQuery.data || searchQuery.isFetching || searchQuery.isError) {
      return;
    }

    queryClient.setQueryData<IDeposit[]>(cacheKey, (current = []) =>
      mergeDepositRows(current, searchQuery.data.data ?? []),
    );
  }, [
    searchQuery.data,
    searchQuery.isFetching,
    searchQuery.isError,
    queryClient,
    cacheKey,
  ]);

  // 4. Immediate local filtering
  const mergedRows = useMemo(
    () => mergeDepositRows(cacheQuery.data ?? [], searchQuery.data?.data ?? []),
    [cacheQuery.data, searchQuery.data],
  );

  const filteredRows = useMemo(() => {
    if (!normalizedSearch) {
      return mergedRows;
    }

    return mergedRows.filter((item) => {
      const name = normalize(item.member?.name ?? "");
      const email = normalize(item.member?.email ?? "");

      return (
        name.includes(normalizedSearch) || email.includes(normalizedSearch)
      );
    });
  }, [mergedRows, normalizedSearch]);

  // 5. Client-side pagination over accumulated matching rows
  const visibleRows = useMemo(
    () => filteredRows.slice((page - 1) * limit, page * limit),
    [filteredRows, page, limit],
  );

  const meta = searchQuery.data?.meta;

  const data = useMemo(
    () => ({
      data: visibleRows,
      meta,
    }),
    [visibleRows, meta],
  );

  return {
    data,

    // Search must not show a loading skeleton.
    isPending:
      searchQuery.isPending && !normalizedSearch && filteredRows.length === 0,

    // Background search is intentionally invisible in the UI.
    isFetching: false,

    // Cached results remain usable if remote search fails.
    isError: searchQuery.isError && filteredRows.length === 0,

    refetch: searchQuery.refetch,
  };
};
