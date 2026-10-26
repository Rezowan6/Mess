import axios from "axios";

import { API } from "@/shared/lib/axios";

export interface PushSubscriptionResponse {
  data?: {
    id: number;
    createdAt: string;
    updatedAt: string;
  };
}

export const pushSubscriptionApi = {
  subscribe: async (subscription: PushSubscriptionJSON) => {
    const response = await API.post<PushSubscriptionResponse>(
      "/push-subscriptions",
      { subscription },
    );

    return response.data;
  },

  unsubscribe: async (endpoint: string) => {
    try {
      await API.delete("/push-subscriptions", { data: { endpoint } });
    } catch (error) {
      // Treat a missing server record as already unsubscribed.
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        return;
      }

      throw error;
    }
  },
};
