import axios from "axios";
import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/shared/constants/queryKeys";
import { useCurrentTenantId } from "@/shared/hooks/useCurrentTenantId";
import { subscriptionApi } from "../api/subscription.api";
import type { ISubscription } from "../types/subscription.types";
import type { ApiResponse } from "@/shared/types/api.types";

export const useCurrentSubscription = () => {
  const tenantId = useCurrentTenantId();

  return useQuery<ApiResponse<ISubscription> | null>({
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
    enabled: Boolean(tenantId),
    staleTime: 1000 * 60 * 2,
  });
};
