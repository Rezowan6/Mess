import { useQuery } from "@tanstack/react-query";

import { eggApi } from "../api/egg.api";

import { queryKeys } from "@/shared/constants/queryKeys";

import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";
import type { IPaginationParams } from "@/shared/types/pagination.types";

export const useEggSummary = (params: IPaginationParams) => {
  const { tenantId, mealSessionId } = useCurrentTenantContext();
  const baseKey = queryKeys.eggs.summary(tenantId, mealSessionId);

  return useQuery({
    queryKey: [...baseKey, params],

    queryFn: () => eggApi.getSummary(params),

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
