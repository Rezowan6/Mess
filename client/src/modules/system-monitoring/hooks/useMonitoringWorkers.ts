import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/shared/constants/queryKeys";

import { systemMonitoringApi } from "../api/systemMonitoring.api";
import {
  MONITORING_POLL_MS,
  monitoringRefetchInterval,
} from "../configs/monitoringQuery.config";

export const useMonitoringWorkers = () => {
  return useQuery({
    queryKey: queryKeys.systemMonitoring.workers(),
    queryFn: ({ signal }) => systemMonitoringApi.getWorkers(signal),
    staleTime: MONITORING_POLL_MS.workers,
    refetchInterval: () =>
      monitoringRefetchInterval(MONITORING_POLL_MS.workers),
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: false,
    retry: 1,
  });
};
