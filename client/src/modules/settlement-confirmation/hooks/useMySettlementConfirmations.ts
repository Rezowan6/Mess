import { useQuery } from "@tanstack/react-query";

import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";

import { settlementConfirmationApi } from "../api/settlementConfirmation.api";
import { queryKeys } from "@/shared/constants/queryKeys";
import type { ISettlementConfirmationListParams } from "../types/settlementConfirmation.types";

export const useMySettlementConfirmations = (
  params: ISettlementConfirmationListParams = {},
) => {
  const { tenantId, mealSessionId } = useCurrentTenantContext();

  const normalizedParams = {
    page: params.page ?? 1,
    limit: params.limit ?? 20,
    sortOrder: params.sortOrder ?? "DESC",
  };

  return useQuery({
    queryKey: queryKeys.settlementConfirmations.my(
      tenantId,
      mealSessionId,
      normalizedParams,
    ),
    queryFn: () => settlementConfirmationApi.getMy(normalizedParams),
    enabled: Boolean(tenantId && mealSessionId),
    staleTime: 1000 * 60,
    placeholderData: (previousData) => previousData,
  });
};
