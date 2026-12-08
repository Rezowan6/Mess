import type { QueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/shared/constants/queryKeys";
import type { InvalidationContext } from "@/shared/types/invalidation.types";

export const invalidateNoticeQueries = (
  queryClient: QueryClient,
  { tenantId, mealSessionId }: InvalidationContext & {
    mealSessionId?: number | null;
  },
) => {
  queryClient.invalidateQueries({
    queryKey:
      mealSessionId == null
        ? ["notices", tenantId]
        : queryKeys.notices.all({ tenantId, mealSessionId }),
  });
};
