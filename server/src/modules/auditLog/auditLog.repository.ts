import { BaseRepository } from "@/common/repo/base.repository.js";
import { AuditLog } from "@/models/index.js";
import type {
  AuditLogEntityType,
  IAuditLogPagination,
  IAuditLogQuery,
} from "./auditLog.interface.js";
import { Op } from "sequelize";

class AuditLogRepository extends BaseRepository<AuditLog> {
  constructor() {
    super(AuditLog);
  }

  async findAuditLogsByTenant(query: IAuditLogQuery) {
    const {
      tenantId,
      actorId,
      action,
      entityType,
      entityId,
      startDate,
      endDate,
      page,
      limit,
      sortOrder,
    } = query;

    return this.paginate(
      {
        where: {
          tenantId,
          ...(actorId !== undefined && { actorId }),
          ...(action && { action }),
          ...(entityType && { entityType }),
          ...(entityId && { entityId }),
          ...((startDate || endDate) && {
            createdAt: {
              ...(startDate && { [Op.gte]: startDate }),
              ...(endDate && { [Op.lte]: endDate }),
            },
          }),
        },
        include: [
          {
            association: "actor",
            attributes: ["id", "name", "email"],
          },
        ],
        order: [
          ["createdAt", sortOrder],
          ["id", sortOrder],
        ],
      },
      { page, limit },
    );
  }

  async findAuditLogById(id: string, tenantId: number) {
    return this.findOneWithOptions({
      where: { id, tenantId },
      include: [
        {
          association: "actor",
          attributes: ["id", "name", "email"],
        },
      ],
    });
  }

  async findEntityAuditLogs(
    tenantId: number,
    entityType: AuditLogEntityType,
    entityId: string,
    pagination: IAuditLogPagination,
  ) {
    return this.paginate(
      {
        where: { tenantId, entityType, entityId },
        include: [
          {
            association: "actor",
            attributes: ["id", "name", "email"],
          },
        ],
        order: [
          ["createdAt", pagination.sortOrder],
          ["id", pagination.sortOrder],
        ],
      },
      { page: pagination.page, limit: pagination.limit },
    );
  }

  async findActorAuditLogs(
    tenantId: number,
    actorId: number,
    pagination: IAuditLogPagination,
  ) {
    return this.paginate(
      {
        where: { tenantId, actorId },
        include: [
          {
            association: "actor",
            attributes: ["id", "name", "email"],
          },
        ],
        order: [
          ["createdAt", pagination.sortOrder],
          ["id", pagination.sortOrder],
        ],
      },
      { page: pagination.page, limit: pagination.limit },
    );
  }
}

export const auditLogRepository = new AuditLogRepository();
