import { useQuery } from "@tanstack/react-query";

import { useCurrentTenantId } from "@/shared/hooks/useCurrentTenantId";
import { queryKeys } from "@/shared/constants/queryKeys";
import { monthlyChargeApi } from "../api/monthlyCharge.api";

export const useMonthlyCharges = () => {
  const tenantId = useCurrentTenantId();

  return useQuery({
    queryKey: queryKeys.monthlyCharges.all(tenantId),
    queryFn: monthlyChargeApi.getAll,
    enabled: Boolean(tenantId),
    staleTime: 1000 * 60 * 5,
  });
};
