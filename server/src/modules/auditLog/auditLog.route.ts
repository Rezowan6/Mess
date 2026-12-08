import { adminAndManagerSystemOwnerTenantAccess } from "@/helpers/permission.js";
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
  ...adminAndManagerSystemOwnerTenantAccess,
  validate({ query: auditLogListQuerySchema }),
  auditLogController.getAuditLogs,
);

router.get(
  "/entity/:entityType/:entityId",
  ...adminAndManagerSystemOwnerTenantAccess,
  validate({
    params: entityAuditParamSchema,
    query: entityAuditQuerySchema,
  }),
  auditLogController.getEntityAuditLogs,
);

router.get(
  "/actor/:actorId",
  ...adminAndManagerSystemOwnerTenantAccess,
  validate({
    params: actorAuditParamSchema,
    query: actorAuditQuerySchema,
  }),
  auditLogController.getActorAuditLogs,
);

router.get(
  "/:id",
  ...adminAndManagerSystemOwnerTenantAccess,
  validate({ params: auditLogIdParamSchema }),
  auditLogController.getAuditLogById,
);

export default router;
