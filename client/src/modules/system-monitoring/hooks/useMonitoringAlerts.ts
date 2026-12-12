import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/shared/constants/queryKeys";

import { systemMonitoringApi } from "../api/systemMonitoring.api";
import {
  MONITORING_POLL_MS,
  monitoringRefetchInterval,
} from "../configs/monitoringQuery.config";
import type { IMonitoringAlertListParams } from "../types/systemMonitoring.types";

export const useMonitoringAlerts = (params?: IMonitoringAlertListParams) => {
  return useQuery({
    queryKey: [...queryKeys.systemMonitoring.alerts(), params],
    queryFn: ({ signal }) => systemMonitoringApi.getAlerts(params, signal),
    placeholderData: (previous, previousQuery) => {
      const previousParams = previousQuery?.queryKey.at(-1) as
        IMonitoringAlertListParams | undefined;

      return previousParams?.state === params?.state ? previous : undefined;
    },
    staleTime: MONITORING_POLL_MS.alerts,
    refetchInterval: () => monitoringRefetchInterval(MONITORING_POLL_MS.alerts),
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: false,
    retry: 1,
  });
};
