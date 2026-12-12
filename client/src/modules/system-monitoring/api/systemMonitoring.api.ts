import { API_ENDPOINTS } from "@/shared/constants/api";
import { API } from "@/shared/lib/axios";
import type { ApiResponse } from "@/shared/types/api.types";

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

import type {
  BillingOverview,
  BillingListParams,
  PaginatedResponse,
  BillingPayment,
  BillingPaymentDetails,
  BillingActionRequest,
  BillingActionAccepted,
  BillingSubscription,
  SubscriptionDiagnostics,
  TenantModuleAccessHealth,
  BillingReconciliationJob,
  BillingReconciliationJobDetails,
  BillingIncident,
} from "../types/billingMonitoring.types";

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

  // --- Billing Monitoring APIs ---
  getBillingOverview: async (signal?: AbortSignal) => {
    const { data } = await API.get<BillingOverview>(
      API_ENDPOINTS.SYSTEM_MONITORING.BILLING_OVERVIEW,
      { signal },
    );
    return data;
  },

  getBillingPayments: async (
    params: BillingListParams = {},
    signal?: AbortSignal,
  ) => {
    const { data } = await API.get<PaginatedResponse<BillingPayment>>(
      API_ENDPOINTS.SYSTEM_MONITORING.BILLING_PAYMENTS,
      { params: definedParams(params), signal },
    );
    return data;
  },

  getBillingPaymentDetails: async (paymentId: string, signal?: AbortSignal) => {
    const { data } = await API.get<BillingPaymentDetails>(
      API_ENDPOINTS.SYSTEM_MONITORING.BILLING_PAYMENT_DETAILS(paymentId),
      { signal },
    );
    return data;
  },

  reconcilePayment: async (
    paymentId: string,
    payload: BillingActionRequest,
  ) => {
    const { data } = await API.post<BillingActionAccepted>(
      API_ENDPOINTS.SYSTEM_MONITORING.RECONCILE_PAYMENT(paymentId),
      payload,
    );
    return data;
  },

  getBillingSubscriptions: async (
    params: BillingListParams = {},
    signal?: AbortSignal,
  ) => {
    const { data } = await API.get<PaginatedResponse<BillingSubscription>>(
      API_ENDPOINTS.SYSTEM_MONITORING.BILLING_SUBSCRIPTIONS,
      { params: definedParams(params), signal },
    );
    return data;
  },

  getSubscriptionDiagnostics: async (
    subscriptionId: string,
    signal?: AbortSignal,
  ) => {
    const { data } = await API.get<SubscriptionDiagnostics>(
      API_ENDPOINTS.SYSTEM_MONITORING.BILLING_SUBSCRIPTION_DIAGNOSTICS(
        subscriptionId,
      ),
      { signal },
    );
    return data;
  },

  retrySubscriptionActivation: async (
    subscriptionId: string,
    payload: BillingActionRequest,
  ) => {
    const { data } = await API.post<BillingActionAccepted>(
      API_ENDPOINTS.SYSTEM_MONITORING.RETRY_SUBSCRIPTION_ACTIVATION(
        subscriptionId,
      ),
      payload,
    );
    return data;
  },

  getTenantModuleAccess: async (tenantId: string, signal?: AbortSignal) => {
    const { data } = await API.get<TenantModuleAccessHealth>(
      API_ENDPOINTS.SYSTEM_MONITORING.BILLING_TENANT_MODULE_ACCESS(tenantId),
      { signal },
    );
    return data;
  },

  recheckTenantModuleAccess: async (
    tenantId: string,
    payload: BillingActionRequest,
  ) => {
    const { data } = await API.post<BillingActionAccepted>(
      API_ENDPOINTS.SYSTEM_MONITORING.RECHECK_TENANT_MODULE_ACCESS(tenantId),
      payload,
    );
    return data;
  },

  getReconciliationJobs: async (
    params: BillingListParams = {},
    signal?: AbortSignal,
  ) => {
    const { data } = await API.get<PaginatedResponse<BillingReconciliationJob>>(
      API_ENDPOINTS.SYSTEM_MONITORING.BILLING_RECONCILIATION_JOBS,
      { params: definedParams(params), signal },
    );
    return data;
  },

  getReconciliationJobDetails: async (jobId: string, signal?: AbortSignal) => {
    const { data } = await API.get<BillingReconciliationJobDetails>(
      API_ENDPOINTS.SYSTEM_MONITORING.BILLING_RECONCILIATION_JOB_DETAILS(jobId),
      { signal },
    );
    return data;
  },

  retryReconciliationJob: async (
    jobId: string,
    payload: BillingActionRequest,
  ) => {
    const { data } = await API.post<BillingActionAccepted>(
      API_ENDPOINTS.SYSTEM_MONITORING.RETRY_RECONCILIATION_JOB(jobId),
      payload,
    );
    return data;
  },

  getBillingIncidents: async (
    params: BillingListParams = {},
    signal?: AbortSignal,
  ): Promise<ApiResponse<BillingIncident[]>> => {
    const { data } = await API.get<ApiResponse<BillingIncident[]>>(
      API_ENDPOINTS.SYSTEM_MONITORING.ALERTS,
      {
        params: { ...params, category: "billing" },
        signal,
      },
    );

    return data;
  },
};
