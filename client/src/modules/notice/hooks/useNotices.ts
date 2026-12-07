import { useQuery } from "@tanstack/react-query";


import { queryKeys } from "@/shared/constants/queryKeys";
import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";
import { noticeApi } from "../api/notice.api";
import type { INoticeQuery } from "../types/notice.types";

export const useNotices = (params?: INoticeQuery) => {
  const { tenantId, mealSessionId } = useCurrentTenantContext();
  const baseKey = queryKeys.notices.list({ tenantId, mealSessionId });

  return useQuery({
    queryKey: [...baseKey, params],

    queryFn: () => noticeApi.getAll(params),

    enabled: Boolean(tenantId && mealSessionId),

    placeholderData: (previous, previousQuery) => {
      const previousBaseKey = previousQuery?.queryKey.slice(0, -1);

      return JSON.stringify(previousBaseKey) === JSON.stringify(baseKey)
        ? previous
        : undefined;
    },

    staleTime: 1000 * 60 * 5,
  });
};
