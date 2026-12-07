import { useQuery } from "@tanstack/react-query";

import { mealEntryApi } from "../api/mealEntry.api";

import { queryKeys } from "@/shared/constants/queryKeys";

import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";
import type {
  IMealEntryListResponse,
  IMealEntryQuery,
} from "../types/mealEntry.types";

export const useMembersMealSummary = (params?: IMealEntryQuery) => {
  const { tenantId, mealSessionId } = useCurrentTenantContext();
  const baseKey = queryKeys.mealEntries.membersMealSummary(
    tenantId,
    mealSessionId,
  );

  return useQuery<IMealEntryListResponse>({
    queryKey: [...baseKey, params],

    queryFn: async () => await mealEntryApi.membersMealSummary(params),

    enabled: Boolean(tenantId && mealSessionId),

    placeholderData: (previous, previousQuery) => {
      const previousBaseKey = previousQuery?.queryKey.slice(0, -1);

      return JSON.stringify(previousBaseKey) === JSON.stringify(baseKey)
        ? previous
        : undefined;
    },

    staleTime: 1000 * 60 * 5,
  });
};
