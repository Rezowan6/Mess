import type { QueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/shared/constants/queryKeys";

export const invalidateMealSessionQueries = (
  queryClient: QueryClient,
  { tenantId }: { tenantId?: number },
) => {
  if (!tenantId) return;

  return queryClient.invalidateQueries({
    queryKey: queryKeys.mealSessions.all(tenantId),
  });
};
