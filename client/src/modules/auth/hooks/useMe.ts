import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/shared/constants/queryKeys";

import { authApi } from "../api/auth.api";

interface UseMeOptions {
  enabled?: boolean;
}

export const useMe = (options?: UseMeOptions) => {
  return useQuery({
    queryKey: queryKeys.auth.me,
    queryFn: authApi.getMe,

    retry: false,
    enabled: options?.enabled,
  });
};
