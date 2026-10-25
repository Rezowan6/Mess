import { useMutation, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/shared/constants/queryKeys";
import { useCurrentTenantId } from "@/shared/hooks/useCurrentTenantId";
import { monthlyChargeApi } from "../api/monthlyCharge.api";

export const useCreateMonthlyCharge = () => {
  const queryClient = useQueryClient();
  const tenantId = useCurrentTenantId();

  return useMutation({
    mutationFn: monthlyChargeApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.monthlyCharges.all(tenantId),
      });
    },
  });
};
