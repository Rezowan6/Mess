import { useQuery } from "@tanstack/react-query";
import { useCurrentTenantId } from "@/shared/hooks/useCurrentTenantId";
import { khalaBillApi } from "../api/khalaBill.api";
import { khalaBill } from "../query/khalaBill.querykey";
import type { IKhalaBillListResponse } from "../types/khalaBill.types";
export const useDeletedKhalaBills = () => {
  const tenantId = useCurrentTenantId();
  return useQuery<IKhalaBillListResponse>({
    queryKey: khalaBill.deleted({ tenantId }),
    queryFn: () => khalaBillApi.getDeleted(),
    enabled: Boolean(tenantId),
    staleTime: 30_000,
    refetchOnWindowFocus: true,
  });
};
