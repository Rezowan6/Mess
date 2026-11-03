import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/shared/constants/queryKeys";
import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";

import { auditLogApi } from "../api/auditLog.api";

export const useEntityAuditLogs = (
  entityType?: string,
  entityId?: string | number,
  params: { page?: number; limit?: number; sortOrder?: "ASC" | "DESC" } = {},
) => {
  const { tenantId } = useCurrentTenantContext();

  return useQuery({
    queryKey: queryKeys.auditLogs.entity(tenantId, entityType, entityId),
    queryFn: () => {
      if (!entityType || entityId === undefined || entityId === null) {
        throw new Error("Entity audit log filters are required.");
      }

      return auditLogApi.getByEntity(entityType, entityId, params);
    },
    enabled: Boolean(tenantId && entityType && entityId !== undefined && entityId !== null),
    staleTime: 1000 * 60,
  });
};
