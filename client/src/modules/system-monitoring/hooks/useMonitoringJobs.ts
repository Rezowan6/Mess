import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/shared/constants/queryKeys";

import { systemMonitoringApi } from "../api/systemMonitoring.api";
import {
  isQuietJobStatus,
  MONITORING_POLL_MS,
  monitoringRefetchInterval,
} from "../configs/monitoringQuery.config";
import type { IMonitoringJobListParams } from "../types/systemMonitoring.types";

export const useMonitoringJobs = (params?: IMonitoringJobListParams) => {
  return useQuery({
    queryKey: [...queryKeys.systemMonitoring.jobs(), params],
    queryFn: ({ signal }) => systemMonitoringApi.getJobs(params, signal),
    placeholderData: (previous, previousQuery) => {
      const previousParams = previousQuery?.queryKey.at(-1) as
        IMonitoringJobListParams | undefined;

      const sameFilter =
        previousParams?.source === params?.source &&
        previousParams?.status === params?.status &&
        previousParams?.tenantId === params?.tenantId;

      return sameFilter ? previous : undefined;
    },
    staleTime: MONITORING_POLL_MS.jobs,
    refetchInterval: () =>
      monitoringRefetchInterval(
        isQuietJobStatus(params?.status) ? false : MONITORING_POLL_MS.jobs,
      ),
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: false,
    retry: 1,
  });
};
