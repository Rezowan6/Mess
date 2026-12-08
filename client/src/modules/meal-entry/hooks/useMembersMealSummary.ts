import { useQuery } from "@tanstack/react-query";

import { mealEntryApi } from "../api/mealEntry.api";

import { queryKeys } from "@/shared/constants/queryKeys";

import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";
import { useDebouncedSearch } from "@/shared/hooks/useDebouncedSearch";
import { withSearchQueryState } from "@/shared/hooks/withSearchQueryState";
import type {
  IMealEntryListResponse,
  IMealEntryQuery,
} from "../types/mealEntry.types";

export const useMembersMealSummary = (params?: IMealEntryQuery) => {
  const { tenantId, mealSessionId } = useCurrentTenantContext();
  const { search, normalizedSearch, isDebouncing } = useDebouncedSearch(
    params?.search ?? "",
  );
  const normalizedParams = { ...params, search: normalizedSearch };
  const requestParams = { ...params, search };
  const baseKey = queryKeys.mealEntries.membersMealSummary(
    tenantId,
    mealSessionId,
  );

  const query = useQuery<IMealEntryListResponse>({
    queryKey: [...baseKey, normalizedParams],

    queryFn: ({ signal }) =>
      mealEntryApi.membersMealSummary(requestParams, signal),

    enabled: Boolean(tenantId && mealSessionId) && !isDebouncing,

    placeholderData: (previous, previousQuery) => {
      const previousBaseKey = previousQuery?.queryKey.slice(0, -1);

      return JSON.stringify(previousBaseKey) === JSON.stringify(baseKey)
        ? previous
        : undefined;
    },

    staleTime: 1000 * 60 * 5,
  });

  return withSearchQueryState(query, isDebouncing);
};
