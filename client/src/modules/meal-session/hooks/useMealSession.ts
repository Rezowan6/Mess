import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/shared/constants/queryKeys";
import { useCurrentTenantId } from "@/shared/hooks/useCurrentTenantId";

import { mealSessionApi } from "../api/mealSession.api";
import axios from "axios";

export const useMealSession = () => {
  const tenantId = useCurrentTenantId();

  return useQuery({
    queryKey: queryKeys.mealSessions.current(tenantId),

    queryFn: async () => {
      try {
        const response = await mealSessionApi.getCurrent();
        return response.data.data;
      } catch (error) {
        if (axios.isAxiosError(error) && error.response?.status === 404) {
          return null;
        }

        throw error;
      }
    },

    enabled: Boolean(tenantId),
  });
};
