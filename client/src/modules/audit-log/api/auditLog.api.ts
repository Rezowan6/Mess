import { API_ENDPOINTS } from "@/shared/constants/api";
import { API } from "@/shared/lib/axios";

import type {
  IAuditLogDetailResponse,
  IAuditLogListParams,
  IAuditLogListResponse,
  IAuditLogRecord,
} from "../types/auditLog.types";

export const auditLogApi = {
  getAll: async (params: IAuditLogListParams = {}) => {
    const { data } = await API.get<IAuditLogListResponse>(
      API_ENDPOINTS.AUDIT_LOG.LIST,
      { params },
    );

    return data;
  },

  getById: async (id: string) => {
    const { data } = await API.get<IAuditLogDetailResponse>(
      API_ENDPOINTS.AUDIT_LOG.BY_ID(id),
    );

    return data;
  },

  getByEntity: async (
    entityType: string,
    entityId: string | number,
    params: Pick<IAuditLogListParams, "page" | "limit" | "sortOrder"> = {},
  ) => {
    const { data } = await API.get<IAuditLogListResponse>(
      API_ENDPOINTS.AUDIT_LOG.ENTITY(entityType, entityId),
      { params },
    );

    return data;
  },

  getByActor: async (
    actorId: number,
    params: Pick<IAuditLogListParams, "page" | "limit" | "sortOrder"> = {},
  ) => {
    const { data } = await API.get<IAuditLogListResponse>(
      API_ENDPOINTS.AUDIT_LOG.ACTOR(actorId),
      { params },
    );

    return data;
  },
};

export type AuditLogListResult = Awaited<ReturnType<typeof auditLogApi.getAll>>;
export type AuditLogDetailResult = Awaited<ReturnType<typeof auditLogApi.getById>>;
export type AuditLogItem = IAuditLogRecord;
