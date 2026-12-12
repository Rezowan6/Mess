import { API_ENDPOINTS } from "@/shared/constants/api";
import { API } from "@/shared/lib/axios";

import type {
  IMonitoringAlertAcknowledgeResponse,
  IMonitoringAlertListParams,
  IMonitoringAlertListResponse,
  IMonitoringJobDetailResponse,
  IMonitoringJobListParams,
  IMonitoringJobListResponse,
  IMonitoringOverviewResponse,
  IMonitoringWorkerListResponse,
  MonitoringJobSource,
} from "../types/systemMonitoring.types";

const definedParams = <T extends object>(params: T) =>
  Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== undefined && value !== "",
    ),
  );

export const systemMonitoringApi = {
  getOverview: async (
    signal?: AbortSignal,
  ): Promise<IMonitoringOverviewResponse> => {
    const { data } = await API.get<IMonitoringOverviewResponse>(
      API_ENDPOINTS.SYSTEM_MONITORING.OVERVIEW,
      { signal },
    );

    return data;
  },

  getWorkers: async (
    signal?: AbortSignal,
  ): Promise<IMonitoringWorkerListResponse> => {
    const { data } = await API.get<IMonitoringWorkerListResponse>(
      API_ENDPOINTS.SYSTEM_MONITORING.WORKERS,
      { signal },
    );

    return data;
  },

  getJobs: async (
    params: IMonitoringJobListParams = {},
    signal?: AbortSignal,
  ): Promise<IMonitoringJobListResponse> => {
    const { data } = await API.get<IMonitoringJobListResponse>(
      API_ENDPOINTS.SYSTEM_MONITORING.JOBS,
      { params: definedParams(params), signal },
    );

    return data;
  },

  getJobDetails: async (
    source: MonitoringJobSource,
    jobId: string,
    signal?: AbortSignal,
  ): Promise<IMonitoringJobDetailResponse> => {
    const { data } = await API.get<IMonitoringJobDetailResponse>(
      API_ENDPOINTS.SYSTEM_MONITORING.JOB(source, jobId),
      { signal },
    );

    return data;
  },

  getAlerts: async (
    params: IMonitoringAlertListParams = {},
    signal?: AbortSignal,
  ): Promise<IMonitoringAlertListResponse> => {
    const { data } = await API.get<IMonitoringAlertListResponse>(
      API_ENDPOINTS.SYSTEM_MONITORING.ALERTS,
      { params: definedParams(params), signal },
    );

    return data;
  },

  acknowledgeAlert: async (
    id: string,
  ): Promise<IMonitoringAlertAcknowledgeResponse> => {
    const { data } = await API.patch<IMonitoringAlertAcknowledgeResponse>(
      API_ENDPOINTS.SYSTEM_MONITORING.ACKNOWLEDGE_ALERT(id),
    );

    return data;
  },
};
