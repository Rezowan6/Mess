import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/shared/constants/queryKeys";
import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";

import { settlementConfirmationApi } from "../api/settlementConfirmation.api";

export const useSettlementConfirmationById = (
  id?: string | number,
  enabled = true,
) => {
  const { tenantId, mealSessionId } = useCurrentTenantContext();

  return useQuery({
    queryKey: queryKeys.settlementConfirmations.byId(
      tenantId,
      mealSessionId,
      id,
    ),
    queryFn: () =>
      settlementConfirmationApi.getById(id as string | number),
    enabled: Boolean(tenantId && mealSessionId && id && enabled),
    staleTime: 1000 * 60,
  });
};
