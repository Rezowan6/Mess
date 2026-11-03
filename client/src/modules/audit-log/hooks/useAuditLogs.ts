import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/shared/constants/queryKeys";
import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";

import { auditLogApi } from "../api/auditLog.api";
import type { IAuditLogListParams } from "../types/auditLog.types";

export const useAuditLogs = (params: IAuditLogListParams = {}) => {
  const { tenantId } = useCurrentTenantContext();

  return useQuery({
    queryKey: queryKeys.auditLogs.list(tenantId, params),
    queryFn: () => auditLogApi.getAll(params),
    enabled: Boolean(tenantId),
    staleTime: 1000 * 60,
  });
};
