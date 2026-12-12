import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/shared/constants/queryKeys";

import { systemMonitoringApi } from "../api/systemMonitoring.api";
import {
  MONITORING_POLL_MS,
  monitoringRefetchInterval,
} from "../configs/monitoringQuery.config";
import type { MonitoringJobSource } from "../types/systemMonitoring.types";

export const useMonitoringJobDetails = (
  source?: MonitoringJobSource,
  jobId?: string,
) => {
  return useQuery({
    queryKey: queryKeys.systemMonitoring.jobDetails(source, jobId),
    queryFn: ({ signal }) => {
      if (!source || !jobId) {
        throw new Error("Job source and id are required.");
      }

      return systemMonitoringApi.getJobDetails(source, jobId, signal);
    },
    enabled: Boolean(source && jobId),
    staleTime: MONITORING_POLL_MS.jobDetails,
    refetchInterval: (query) => {
      if (query.state.data?.data.status !== "processing") return false;

      return monitoringRefetchInterval(MONITORING_POLL_MS.jobDetails);
    },
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: false,
    retry: 1,
  });
};
