import { useQuery } from "@tanstack/react-query";

import { systemMonitoringApi } from "../../api/systemMonitoring.api";
import {
  MONITORING_POLL_MS,
  monitoringRefetchInterval,
} from "../../configs/monitoringQuery.config";
import { systemMonitoring } from "../../query/systemMonitoring.querykey";

export const useTenantModuleAccessHealth = (tenantId: string | undefined) => {
  return useQuery({
    queryKey: systemMonitoring.billing.tenantModuleAccess(tenantId ?? ""),
    queryFn: ({ signal }) =>
      systemMonitoringApi.getTenantModuleAccess(tenantId!, signal),
    enabled: Boolean(tenantId),
    staleTime: MONITORING_POLL_MS.billingDetails,
    refetchInterval: () =>
      monitoringRefetchInterval(MONITORING_POLL_MS.billingDetails),
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: false,
    retry: 1,
  });
};
