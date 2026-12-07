import { useQuery } from "@tanstack/react-query";
import { useCurrentTenantId } from "@/shared/hooks/useCurrentTenantId";
import type { IPaginationParams } from "@/shared/types/pagination.types";
import { khalaBillApi } from "../api/khalaBill.api";
import { khalaBill } from "../query/khalaBill.querykey";
import type { IKhalaBillListResponse } from "../types/khalaBill.types";
export const useKhalaBills = (params: IPaginationParams) => {
  const tenantId = useCurrentTenantId();
  const baseKey = [...khalaBill.all({ tenantId }), "list"] as const;
  const normalized = { page: params.page, limit: params.limit, search: params.search?.trim() ?? "" };
  return useQuery<IKhalaBillListResponse>({
    queryKey: khalaBill.list({ tenantId, ...normalized }),
    queryFn: () => khalaBillApi.getAll(normalized),
    enabled: Boolean(tenantId),
    placeholderData: (previous, previousQuery) => {
      const previousBaseKey = previousQuery?.queryKey.slice(0, baseKey.length);

      return JSON.stringify(previousBaseKey) === JSON.stringify(baseKey)
        ? previous
        : undefined;
    },
    staleTime: 1000 * 60 * 5,
  });
};
