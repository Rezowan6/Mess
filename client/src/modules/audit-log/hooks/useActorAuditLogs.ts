import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/shared/constants/queryKeys";
import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";

import { auditLogApi } from "../api/auditLog.api";

export const useActorAuditLogs = (
  actorId?: number,
  params: { page?: number; limit?: number; sortOrder?: "ASC" | "DESC" } = {},
) => {
  const { tenantId } = useCurrentTenantContext();

  return useQuery({
    queryKey: queryKeys.auditLogs.actor(tenantId, actorId),
    queryFn: () => {
      if (!actorId) {
        throw new Error("Actor ID is required.");
      }

      return auditLogApi.getByActor(actorId, params);
    },
    enabled: Boolean(tenantId && actorId),
    staleTime: 1000 * 60,
  });
};
