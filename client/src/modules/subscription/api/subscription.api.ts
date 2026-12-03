import { API_ENDPOINTS } from "@/shared/constants/api";
import { API } from "@/shared/lib/axios";
import type { ApiResponse } from "@/shared/types/api.types";
import type {
  ISubscription,
  SubscriptionStatusType,
  IChangeSubscriptionPlanPayload,
} from "../types/subscription.types";
import type { IModuleAccessSnapshot } from "../types/moduleAccess.types";

const normalizeSubscription = (subscription: ISubscription): ISubscription => ({
  ...subscription,
  status: subscription.status.toLowerCase() as SubscriptionStatusType,
});

const normalizeSubscriptionResponse = (
  response: ApiResponse<ISubscription>,
): ApiResponse<ISubscription> => ({
  ...response,
  data: normalizeSubscription(response.data),
});

const normalizeSubscriptionListResponse = (
  response: ApiResponse<ISubscription[]>,
): ApiResponse<ISubscription[]> => ({
  ...response,
  data: response.data.map(normalizeSubscription),
});

export const subscriptionApi = {
  create: async (
    payload: Partial<ISubscription>,
  ): Promise<ApiResponse<ISubscription>> => {
    const { data } = await API.post<ApiResponse<ISubscription>>(
      API_ENDPOINTS.SUBSCRIPTION.CREATE,
      payload,
    );

    return normalizeSubscriptionResponse(data);
  },

  getAccessSnapshot: async (): Promise<ApiResponse<IModuleAccessSnapshot>> => {
    const { data } = await API.get<ApiResponse<IModuleAccessSnapshot>>(
      API_ENDPOINTS.SUBSCRIPTION.ACCESS,
    );

    return data;
  },

  getCurrent: async (): Promise<ApiResponse<ISubscription>> => {
    const { data } = await API.get<ApiResponse<ISubscription>>(
      API_ENDPOINTS.SUBSCRIPTION.CURRENT,
    );

    return normalizeSubscriptionResponse(data);
  },

  getTenantSubscriptions: async (): Promise<ApiResponse<ISubscription[]>> => {
    const { data } = await API.get<ApiResponse<ISubscription[]>>(
      API_ENDPOINTS.SUBSCRIPTION.MY_SUBSCRIPTIONS,
    );

    return normalizeSubscriptionListResponse(data);
  },

  getById: async (id: number): Promise<ApiResponse<ISubscription>> => {
    const { data } = await API.get<ApiResponse<ISubscription>>(
      API_ENDPOINTS.SUBSCRIPTION.BY_ID(id),
    );

    return normalizeSubscriptionResponse(data);
  },

  activate: async (id: number): Promise<ApiResponse<ISubscription>> => {
    const { data } = await API.patch<ApiResponse<ISubscription>>(
      API_ENDPOINTS.SUBSCRIPTION.ACTIVATE(id),
    );

    return normalizeSubscriptionResponse(data);
  },

  cancel: async (id: number): Promise<ApiResponse<ISubscription>> => {
    const { data } = await API.patch<ApiResponse<ISubscription>>(
      API_ENDPOINTS.SUBSCRIPTION.CANCEL(id),
    );

    return normalizeSubscriptionResponse(data);
  },

  renew: async (id: number): Promise<ApiResponse<ISubscription>> => {
    const { data } = await API.post<ApiResponse<ISubscription>>(
      API_ENDPOINTS.SUBSCRIPTION.RENEW(id),
    );

    return normalizeSubscriptionResponse(data);
  },

  changePlan: async (
    id: number,
    payload: IChangeSubscriptionPlanPayload,
  ): Promise<ApiResponse<ISubscription>> => {
    const { data } = await API.post<ApiResponse<ISubscription>>(
      API_ENDPOINTS.SUBSCRIPTION.CHANGE_PLAN(id),
      payload,
    );

    return normalizeSubscriptionResponse(data);
  },
};
