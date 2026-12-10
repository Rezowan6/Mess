import { BaseRepository } from "@/common/repo/base.repository.js";
import { MemberRole, MemberStatus } from "@/constans/index.js";
import { TenantMembership, User } from "@/models/index.js";
import { Op, Transaction } from "sequelize";
import {
  FindByTenantAndUserPayload,
  MemberShipRole,
} from "./tenantMembership.interface.js";

import type { IPaginationQuery } from "@/types/pagination.interface.js";
import { getSearchQuery } from "@/utils/string.util.js";
import { buildSearchCondition } from "@/common/utils/search.util.js";

export class TenantMembershipRepository extends BaseRepository<TenantMembership> {
  constructor() {
    super(TenantMembership);
  }

  async findActiveMembers(tenantId: number) {
    return this.findAll({
      where: {
        tenantId,
        status: MemberStatus.ACTIVE,
      },
      include: [
        {
          model: User,
          as: "user",
          attributes: ["id", "name", "email", "avatar"],
        },
      ],
    });
  }

  async findActiveMembersAfterId(
    tenantId: number,
    afterMembershipId: number | null,
    limit: number,
    transaction: Transaction,
  ) {
    return TenantMembership.findAll({
      where: {
        tenantId,
        status: MemberStatus.ACTIVE,
        ...(afterMembershipId !== null && {
          id: { [Op.gt]: afterMembershipId },
        }),
      },
      attributes: ["id", "userId"],
      order: [["id", "ASC"]],
      limit,
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
  }

  async findActiveMembershipsForRecipients(
    recipients: Array<{ tenantId: number; userId: number }>,
    transaction: Transaction,
  ) {
    if (recipients.length === 0) return [];

    return TenantMembership.findAll({
      where: {
        status: MemberStatus.ACTIVE,
        [Op.or]: recipients.map(({ tenantId, userId }) => ({
          tenantId,
          userId,
        })),
      },
      attributes: ["tenantId", "userId"],
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
  }

  async findByActiveUser(
    { tenantId, userId }: FindByTenantAndUserPayload,
    transaction: Transaction | null = null,
  ) {
    return this.findOneWithOptions({
      where: {
        tenantId,
        userId,
        status: MemberStatus.ACTIVE,
      },
      transaction: transaction ?? null,
    });
  }

  async getMembers(tenantId: number, query: IPaginationQuery) {
    const search = getSearchQuery(query);

    const userInclude = {
      model: User,
      as: "user",
      attributes: ["id", "name", "email", "avatar"],
      required: Boolean(search),
      where: buildSearchCondition(["name", "role", "email"], search),
    };

    return this.paginate(
      {
        where: {
          tenantId,
        },
        include: [userInclude],
        order: [["id", "ASC"]],
      },
      query,
    );
  }

  async getAllMembers(tenantId: number, search?: string) {
    const normalizedSearch = search?.trim();

    return this.findAll({
      where: {
        tenantId,
        status: MemberStatus.ACTIVE,
      },
      include: [
        {
          model: User,
          as: "user",
          attributes: ["id", "name", "email", "avatar"],
          required: Boolean(normalizedSearch),

          ...(normalizedSearch && {
            where: buildSearchCondition(["name", "email"], normalizedSearch),
          }),
        },
      ],
      order: [["id", "ASC"]],
    });
  }

  async countByTenant(id: number) {
    return this.count({ where: { tenantId: id } });
  }

  async countByTenantAndRole(
    tenantId: number,
    role: MemberShipRole,
    transaction: Transaction,
  ): Promise<number> {
    return this.count({
      where: { tenantId, role },
      transaction,
    });
  }

  async findActiveManager(
    tenantId: number,
    excludedUserId: number,
    transaction: Transaction | null = null,
  ) {
    return this.findOneWithOptions({
      where: {
        tenantId,
        status: MemberStatus.ACTIVE,
        role: MemberRole.MANAGER,
        userId: { [Op.ne]: excludedUserId },
      },
      order: [["id", "ASC"]],
      transaction: transaction ?? null,
    });
  }

  async findActiveAdmin(
    tenantId: number,
    excludedUserId: number,
    transaction: Transaction | null = null,
  ) {
    return this.findOneWithOptions({
      where: {
        tenantId,
        status: MemberStatus.ACTIVE,
        role: MemberRole.ADMIN,
        userId: { [Op.ne]: excludedUserId },
      },
      order: [["id", "ASC"]],
      transaction: transaction ?? null,
    });
  }

  async findAnyActiveAdmin(
    tenantId: number,
    transaction: Transaction | null = null,
  ) {
    return this.findOneWithOptions({
      where: {
        tenantId,
        status: MemberStatus.ACTIVE,
        role: MemberRole.ADMIN,
      },
      order: [["id", "ASC"]],
      transaction: transaction ?? null,
    });
  }

  async findActiveUsersByIds(tenantId: number, userIds: number[]) {
    if (userIds.length === 0) return [];

    return this.findAll({
      where: {
        tenantId,
        userId: { [Op.in]: userIds },
        status: MemberStatus.ACTIVE,
      },
      attributes: ["userId"],
    });
  }
}

export const membershipRepository = new TenantMembershipRepository();
