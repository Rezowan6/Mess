import sequelize from "@/configs/db.js";
import { ApiError } from "@/utils/ApiError.js";

import { auditLogService } from "../auditLog/auditLog.service.js";

import { moduleAccessRepository } from "./moduleAccess.repository.js";
import type {
  IModuleAccessAuditContext,
  IUpdateModuleAccessInput,
} from "./moduleAccess.interface.js";
import {
  ModuleAccessMode,
  type ModuleAccessModeType,
} from "./moduleAccess.model.js";

export class ModuleAccessService {
  async getAll() {
    return moduleAccessRepository.findAllActive();
  }

  async getByModuleKey(moduleKey: string) {
    const config =
      await moduleAccessRepository.findActiveByModuleKey(moduleKey);

    if (!config) {
      throw new ApiError(404, "Module access configuration not found.");
    }

    return config;
  }

  async updateAccessMode(
    moduleKey: string,
    payload: IUpdateModuleAccessInput,
    auditContext: IModuleAccessAuditContext,
  ) {
    if (
      !Object.values(ModuleAccessMode).includes(
        payload.accessMode as ModuleAccessModeType,
      )
    ) {
      throw new ApiError(400, "Invalid module access mode.");
    }

    const config = await this.getByModuleKey(moduleKey);

    if (config.alwaysFree && payload.accessMode !== ModuleAccessMode.FREE) {
      throw new ApiError(400, "This module must always remain FREE.");
    }

    if (config.accessMode === payload.accessMode) {
      return config;
    }

    const oldValues = {
      moduleKey: config.moduleKey,
      displayName: config.displayName,
      accessMode: config.accessMode,
      alwaysFree: config.alwaysFree,
      isActive: config.isActive,
    };

    const updatedConfig = await sequelize.transaction(async (transaction) => {
      await moduleAccessRepository.update(
        {
          id: config.id,
        },
        {
          accessMode: payload.accessMode,
        },
        {
          transaction,
        },
      );

      await auditLogService.createAuditLog(
        {
          tenantId: null,
          actorId: auditContext.actorId,
          action: "MODULE_ACCESS_MODE_UPDATED",
          entityType: "MODULE_ACCESS_CONFIG",
          entityId: String(config.id),
          oldValues,
          newValues: {
            ...oldValues,
            accessMode: payload.accessMode,
          },
          requestId: auditContext.requestId ?? null,
          ipAddress: auditContext.ipAddress ?? null,
          userAgent: auditContext.userAgent ?? null,
        },
        transaction,
      );

      return moduleAccessRepository.findByIdWithOptions(config.id, {
        transaction,
      });
    });

    if (!updatedConfig) {
      throw new ApiError(500, "Module access configuration update failed.");
    }

    return updatedConfig;
  }
}

export const moduleAccessService = new ModuleAccessService();
