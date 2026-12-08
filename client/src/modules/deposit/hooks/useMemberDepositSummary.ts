import { useMemo } from "react";

import { queryKeys } from "@/shared/constants/queryKeys";
import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";
import { useCacheFirstSearch } from "@/shared/hooks/useCacheFirstSearch";

import { depositApi } from "../api/deposit.api";

import type {
  IDeposit,
  IDepositListResponse,
  IDepositQuery,
} from "../types/deposit.types";

const getDepositItems = (response: IDepositListResponse) => response.data ?? [];

const getDepositMeta = (response: IDepositListResponse) => response.meta;

const getDepositId = (item: IDeposit) => item.memberId;

const matchesDeposit = (item: IDeposit, search: string) => {
  const name = item.member?.name?.toLowerCase() ?? "";
  const email = item.member?.email?.toLowerCase() ?? "";

  return name.includes(search) || email.includes(search);
};

const mergeDeposit = (existing: IDeposit, incoming: IDeposit): IDeposit => ({
  ...existing,
  ...incoming,

  member: {
    ...existing.member,
    ...incoming.member,
  },
});

export const useMemberDepositSummary = (params?: IDepositQuery) => {
  const { tenantId, mealSessionId } = useCurrentTenantContext();

  const page = params?.page ?? 1;
  const limit = params?.limit ?? 10;
  const search = params?.search ?? "";

  const requestParams = useMemo(
    () => ({
      ...params,
      page,
      limit,
      search: search.trim() || undefined,
    }),
    [params, page, limit, search],
  );

  const cacheKey = queryKeys.deposits.memberSummary(tenantId, mealSessionId);

  return useCacheFirstSearch<IDeposit, IDepositListResponse>({
    cacheKey,
    searchKey: (remoteSearch) =>
      queryKeys.deposits.memberSummarySearch(tenantId, mealSessionId, {
        ...requestParams,
        search: remoteSearch || undefined,
      }),

    queryFn: (signal, remoteSearch) =>
      depositApi.memberDepositSummary(
        { ...requestParams, search: remoteSearch || undefined },
        signal,
      ),

    enabled: Boolean(tenantId && mealSessionId),

    search,
    page,
    limit,

    getItems: getDepositItems,
    getMeta: getDepositMeta,

    getItemId: getDepositId,
    matches: matchesDeposit,
    mergeItem: mergeDeposit,

    minSearchLength: 2,
  });
};
