import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/shared/constants/queryKeys";
import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";

import { auditLogApi } from "../api/auditLog.api";

export const useAuditLog = (id?: string) => {
  const { tenantId } = useCurrentTenantContext();

  return useQuery({
    queryKey: queryKeys.auditLogs.detail(tenantId, id),
    queryFn: () => {
      if (!id) {
        throw new Error("Audit log ID is required.");
      }

      return auditLogApi.getById(id);
    },
    enabled: Boolean(tenantId && id),
    staleTime: 1000 * 60,
  });
};
