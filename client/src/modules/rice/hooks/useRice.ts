import { useQuery } from "@tanstack/react-query";

import { riceApi } from "../api/rice.api";

import { queryKeys } from "@/shared/constants/queryKeys";
import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";
import { useDebouncedSearch } from "@/shared/hooks/useDebouncedSearch";
import { withSearchQueryState } from "@/shared/hooks/withSearchQueryState";
import type { IPaginationParams } from "@/shared/types/pagination.types";

export const useRice = (params?: IPaginationParams) => {
  const { tenantId, mealSessionId } = useCurrentTenantContext();
  const { search, normalizedSearch, isDebouncing } = useDebouncedSearch(
    params?.search ?? "",
  );
  const normalizedParams = params
    ? { ...params, search: normalizedSearch }
    : undefined;
  const requestParams = params ? { ...params, search } : undefined;

  const baseKey = queryKeys.rice.all({ tenantId, mealSessionId });

  const query = useQuery({
    queryKey: [...baseKey, normalizedParams],
    queryFn: ({ signal }) => riceApi.getAll(requestParams, signal),
    enabled: Boolean(tenantId && mealSessionId) && !isDebouncing,

    // Keep previous rows only for search/page changes inside the same tenant + session
    placeholderData: (previousData, previousQuery) => {
      const previousBaseKey = previousQuery?.queryKey.slice(0, -1);

      return JSON.stringify(previousBaseKey) === JSON.stringify(baseKey)
        ? previousData
        : undefined;
    },
  });

  return withSearchQueryState(query, isDebouncing);
};
