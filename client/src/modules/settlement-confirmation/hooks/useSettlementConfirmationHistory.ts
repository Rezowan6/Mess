import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/shared/constants/queryKeys";
import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";

import { settlementConfirmationApi } from "../api/settlementConfirmation.api";
import type { ISettlementConfirmationListParams } from "../types/settlementConfirmation.types";

export const useSettlementConfirmationHistory = (
  settlementId?: string | number,
  params: ISettlementConfirmationListParams = {},
  enabled = true,
) => {
  const { tenantId, mealSessionId } = useCurrentTenantContext();

  const normalizedParams = {
    page: params.page ?? 1,
    limit: params.limit ?? 20,
    sortOrder: params.sortOrder ?? "DESC",
  };

  return useQuery({
    queryKey: queryKeys.settlementConfirmations.bySettlement(
      tenantId,
      mealSessionId,
      settlementId,
      normalizedParams,
    ),
    queryFn: () =>
      settlementConfirmationApi.getBySettlement(settlementId as string | number, normalizedParams),
    enabled: Boolean(
      tenantId &&
        mealSessionId &&
        settlementId &&
        enabled,
    ),
    staleTime: 1000 * 60,
    placeholderData: (previousData) => previousData,
  });
};
