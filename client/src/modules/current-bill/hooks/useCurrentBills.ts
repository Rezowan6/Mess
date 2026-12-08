import { useQuery } from "@tanstack/react-query";

import { useCurrentTenantId } from "@/shared/hooks/useCurrentTenantId";
import { useDebouncedSearch } from "@/shared/hooks/useDebouncedSearch";
import { withSearchQueryState } from "@/shared/hooks/withSearchQueryState";
import type { IPaginationParams } from "@/shared/types/pagination.types";

import { currentBillApi } from "../api/current-bill.api";
import { currentBill } from "../query/currentBill.querykey";
import type { ICurrentBillListResponse } from "../types/currentBill.types";

export const useCurrentBills = (params: IPaginationParams) => {
  const tenantId = useCurrentTenantId();
  const {
    search,
    normalizedSearch,
    isDebouncing,
  } = useDebouncedSearch(params.search ?? "");
  const baseKey = [...currentBill.all({ tenantId }), "list"] as const;

  const normalizedParams: IPaginationParams = {
    page: params.page,
    limit: params.limit,
    search: normalizedSearch,
  };
  const requestParams = { ...normalizedParams, search };

  const query = useQuery<ICurrentBillListResponse>({
    queryKey: currentBill.list({
      tenantId,
      ...normalizedParams,
    }),

    queryFn: ({ signal }) => currentBillApi.getAll(requestParams, signal),

    enabled: Boolean(tenantId) && !isDebouncing,
    placeholderData: (previousData, previousQuery) => {
      const previousBaseKey = previousQuery?.queryKey.slice(0, baseKey.length);

      return JSON.stringify(previousBaseKey) === JSON.stringify(baseKey)
        ? previousData
        : undefined;
    },
    staleTime: 1000 * 60 * 5,
  });

  return withSearchQueryState(query, isDebouncing);
};
