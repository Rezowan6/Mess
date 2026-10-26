import { API_ENDPOINTS } from "@/shared/constants/api";
import { API } from "@/shared/lib/axios";

export const pushSubscriptionApi = {
  subscribe: async (subscription: PushSubscriptionJSON) => {
    const { data } = await API.post(API_ENDPOINTS.PUSH_SUBSCRIPTION.CREATE, {
      subscription,
    });

    return data;
  },

  unsubscribe: async (endpoint: string) => {
    const { data } = await API.delete(API_ENDPOINTS.PUSH_SUBSCRIPTION.DELETE, {
      data: { endpoint },
    });

    return data;
  },
};
