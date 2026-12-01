import { MutationCache, QueryClient } from "@tanstack/react-query";

import { showApiErrorToast, showSuccessToast } from "@/shared/utils/toast";

export const queryClient = new QueryClient({
  mutationCache: new MutationCache({
    onSuccess: (data: unknown) => {
      const response = data as {
        message?: string;
        data?: {
          message?: string;
        };
      };

      const message = response?.data?.message ?? response?.message;

      if (message) {
        showSuccessToast(message);
      }
    },

    onError: (error) => {
      showApiErrorToast(error);
    },
  }),

  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 1000 * 60 * 5,
    },

    mutations: {
      retry: 1,
    },
  },
});
