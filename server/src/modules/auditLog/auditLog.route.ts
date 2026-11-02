import { adminAndManagerTenantAccess } from "@/helpers/permission.js";
import { validate } from "@/middlewares/validate.middleware.js";
import express from "express";
import { auditLogController } from "./auditLog.controller.js";
import {
  actorAuditParamSchema,
  actorAuditQuerySchema,
  auditLogIdParamSchema,
  auditLogListQuerySchema,
  entityAuditParamSchema,
  entityAuditQuerySchema,
} from "./auditLog.validation.js";

const router = express.Router();

router.get(
  "/",
  ...adminAndManagerTenantAccess,
  validate({ query: auditLogListQuerySchema }),
  auditLogController.getAuditLogs,
);

router.get(
  "/entity/:entityType/:entityId",
  ...adminAndManagerTenantAccess,
  validate({
    params: entityAuditParamSchema,
    query: entityAuditQuerySchema,
  }),
  auditLogController.getEntityAuditLogs,
);

router.get(
  "/actor/:actorId",
  ...adminAndManagerTenantAccess,
  validate({
    params: actorAuditParamSchema,
    query: actorAuditQuerySchema,
  }),
  auditLogController.getActorAuditLogs,
);

router.get(
  "/:id",
  ...adminAndManagerTenantAccess,
  validate({ params: auditLogIdParamSchema }),
  auditLogController.getAuditLogById,
);

export default router;
