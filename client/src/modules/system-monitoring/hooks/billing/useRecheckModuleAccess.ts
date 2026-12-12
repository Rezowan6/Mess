import { useMutation, useQueryClient } from "@tanstack/react-query";

import { systemMonitoringApi } from "../../api/systemMonitoring.api";
import { systemMonitoring } from "../../query/systemMonitoring.querykey";
import type { BillingActionRequest } from "../../types/billingMonitoring.types";

export const useRecheckModuleAccess = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      tenantId,
      payload,
    }: {
      tenantId: string;
      payload: BillingActionRequest;
    }) => systemMonitoringApi.recheckTenantModuleAccess(tenantId, payload),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: systemMonitoring.billing.tenantModuleAccess(
          variables.tenantId,
        ),
      });
      void queryClient.invalidateQueries({
        queryKey: systemMonitoring.billing.overview(),
      });
      void queryClient.invalidateQueries({
        queryKey: systemMonitoring.billing.incidents(),
      });
    },
  });
};
