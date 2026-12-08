import { HEADERS, MemberRole } from "@/constans/index.js";
import { getTenantOnlyContext } from "@/helpers/getTenantOnlyContext.helper.js";
import asyncHandler from "@/middlewares/asyncHandler.js";
import { ApiError } from "@/utils/ApiError.js";
import { sendResponse } from "@/utils/sendResponse.utils.js";
import type { Request, Response } from "express";
import {
  actorAuditParamSchema,
  actorAuditQuerySchema,
  auditLogIdParamSchema,
  auditLogListQuerySchema,
  entityAuditParamSchema,
  entityAuditQuerySchema,
} from "./auditLog.validation.js";
import { auditLogService } from "./auditLog.service.js";
import type { IAuditLogQuery } from "./auditLog.interface.js";

const getAuditTenantId = (req: Request) => {
  if (req.user?.role === MemberRole.SYSTEM_OWNER) {
    const tenantId = Number(req.get(HEADERS.TENANT_ID));
    if (!Number.isSafeInteger(tenantId) || tenantId <= 0) {
      throw new ApiError(400, "A valid tenant ID is required.");
    }
    return tenantId;
  }

  return getTenantOnlyContext(req).tenantId;
};

class AuditLogController {
  getAuditLogs = asyncHandler(async (req: Request, res: Response) => {
    const tenantId = getAuditTenantId(req);
    const query = auditLogListQuerySchema.parse(req.query);
    const auditQuery: IAuditLogQuery = {
      tenantId,
      page: query.page,
      limit: query.limit,
      sortOrder: query.sortOrder,
      ...(query.actorId !== undefined && { actorId: query.actorId }),
      ...(query.action !== undefined && { action: query.action }),
      ...(query.entityType !== undefined && { entityType: query.entityType }),
      ...(query.entityId !== undefined && { entityId: query.entityId }),
      ...(query.startDate !== undefined && { startDate: query.startDate }),
      ...(query.endDate !== undefined && { endDate: query.endDate }),
    };
    const result = await auditLogService.getAuditLogs(auditQuery);

    return sendResponse(res, {
      statusCode: 200,
      message: "Audit logs fetched successfully.",
      data: result.data,
      meta: result.meta,
    });
  });

  getAuditLogById = asyncHandler(async (req: Request, res: Response) => {
    const tenantId = getAuditTenantId(req);
    const { id } = auditLogIdParamSchema.parse(req.params);
    const record = await auditLogService.getAuditLogById(id, { tenantId });

    return sendResponse(res, {
      statusCode: 200,
      message: "Audit log fetched successfully.",
      data: record,
    });
  });

  getEntityAuditLogs = asyncHandler(async (req: Request, res: Response) => {
    const tenantId = getAuditTenantId(req);
    const { entityType, entityId } = entityAuditParamSchema.parse(req.params);
    const pagination = entityAuditQuerySchema.parse(req.query);
    const result = await auditLogService.getEntityAuditLogs(
      entityType,
      entityId,
      { tenantId },
      pagination,
    );

    return sendResponse(res, {
      statusCode: 200,
      message: "Entity audit logs fetched successfully.",
      data: result.data,
      meta: result.meta,
    });
  });

  getActorAuditLogs = asyncHandler(async (req: Request, res: Response) => {
    const tenantId = getAuditTenantId(req);
    const { actorId } = actorAuditParamSchema.parse(req.params);
    const pagination = actorAuditQuerySchema.parse(req.query);
    const result = await auditLogService.getActorAuditLogs(
      actorId,
      { tenantId },
      pagination,
    );

    return sendResponse(res, {
      statusCode: 200,
      message: "Actor audit logs fetched successfully.",
      data: result.data,
      meta: result.meta,
    });
  });

}

export const auditLogController = new AuditLogController();
