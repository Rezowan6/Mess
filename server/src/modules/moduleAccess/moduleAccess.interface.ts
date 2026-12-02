import type { ModuleAccessModeType } from "./moduleAccess.model.js";

export interface IUpdateModuleAccessInput {
  accessMode: ModuleAccessModeType;
}

export interface IModuleAccessAuditContext {
  actorId: number;
  requestId?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
}
