import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/shared/constants/queryKeys";

import { systemMonitoringApi } from "../api/systemMonitoring.api";
import {
  MONITORING_POLL_MS,
  monitoringRefetchInterval,
} from "../configs/monitoringQuery.config";

export const useMonitoringOverview = () => {
  return useQuery({
    queryKey: queryKeys.systemMonitoring.overview(),
    queryFn: ({ signal }) => systemMonitoringApi.getOverview(signal),
    staleTime: MONITORING_POLL_MS.overview,
    refetchInterval: () =>
      monitoringRefetchInterval(MONITORING_POLL_MS.overview),
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: false,
    retry: 1,
  });
};
