import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/shared/constants/queryKeys";

import { subscriptionApi } from "../api/subscription.api";
import { useCurrentTenantId } from "@/shared/hooks/useCurrentTenantId";
import axios from "axios";

export const useCurrentSubscription = () => {
  const tenantId = useCurrentTenantId();
  return useQuery({
    queryKey: queryKeys.subscriptions.current(tenantId),
    queryFn: async () => {
      try {
        return await subscriptionApi.getCurrent();
      } catch (error) {
        if (axios.isAxiosError(error) && error.response?.status === 404) {
          return null;
        }

        throw error;
      }
    },

    staleTime: 1000 * 60 * 5,
    enabled: Boolean(tenantId),
    retry: false,
  });
};
