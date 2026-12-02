import { MemberRole, MemberStatus } from "@/constans/index.js";
import type { MemberShipRole } from "@/modules/tenantMembership/tenantMembership.interface.js";
import { TenantMembership } from "@/modules/tenantMembership/tenantMembership.model.js";
import { Op, type Transaction } from "sequelize";
import type {
  ISettlementViewer,
  SettlementStatus,
} from "./settlement.interface.js";
import {
  getAvailableActions,
  getEligibleResolverIds,
  type IResolverCandidate,
  type ISettlementPolicyContext,
  type SettlementAction,
} from "./settlement.policy.js";

const withTransaction = (transaction?: Transaction) =>
  transaction ? { transaction } : {};

// Active admins and managers: the only people who can ever resolve a dispute
export const listActiveResolverCandidates = async (
  tenantId: number,
  transaction?: Transaction,
): Promise<IResolverCandidate[]> => {
  const rows = await TenantMembership.findAll({
    where: {
      tenantId,
      status: MemberStatus.ACTIVE,
      role: { [Op.in]: [MemberRole.ADMIN, MemberRole.MANAGER] },
    },
    attributes: ["userId", "role"],
    ...withTransaction(transaction),
  });

  return rows.map((row) => ({
    userId: row.userId,
    role: row.role as MemberShipRole,
  }));
};

/**
 * The payer's role decides who has authority (see settlement.policy.ts).
 * A payer without an active membership is treated as a plain member.
 */
export const resolveSettlementPayerRole = async (
  tenantId: number,
  payerId: number,
  transaction?: Transaction,
): Promise<MemberShipRole> => {
  const membership = await TenantMembership.findOne({
    where: { tenantId, userId: payerId, status: MemberStatus.ACTIVE },
    attributes: ["role"],
    ...withTransaction(transaction),
  });

  return (membership?.role ?? MemberRole.MEMBER) as MemberShipRole;
};

export interface ILoadPolicyContextInput {
  tenantId: number;
  payerId: number;
  payeeId: number;
  actorId: number;
  actorRole: MemberShipRole;
  // Needed only for dispute escalation
  withResolverCheck?: boolean;
  transaction?: Transaction;
}

export const loadSettlementPolicyContext = async (
  input: ILoadPolicyContextInput,
): Promise<ISettlementPolicyContext> => {
  const payerRole = await resolveSettlementPayerRole(
    input.tenantId,
    input.payerId,
    input.transaction,
  );

  const context: ISettlementPolicyContext = {
    actorId: input.actorId,
    actorRole: input.actorRole,
    payerId: input.payerId,
    payeeId: input.payeeId,
    payerRole,
  };

  if (!input.withResolverCheck) return context;

  const candidates = await listActiveResolverCandidates(
    input.tenantId,
    input.transaction,
  );

  return {
    ...context,
    hasEligibleResolver:
      getEligibleResolverIds({
        payerId: input.payerId,
        payerRole,
        candidates,
      }).length > 0,
  };
};

export interface IAllowedActionsSettlement {
  id: string;
  status: SettlementStatus;
  payerId: number;
  payeeId: number;
}

// One query for the payer roles and at most one for the resolvers,
// however many settlements are in the list.
export const getAllowedActionsForSettlements = async (
  tenantId: number,
  viewer: ISettlementViewer,
  settlements: readonly IAllowedActionsSettlement[],
): Promise<Map<string, SettlementAction[]>> => {
  const result = new Map<string, SettlementAction[]>();
  if (settlements.length === 0) return result;

  const payerIds = [...new Set(settlements.map((item) => item.payerId))];
  const memberships = await TenantMembership.findAll({
    where: {
      tenantId,
      userId: { [Op.in]: payerIds },
      status: MemberStatus.ACTIVE,
    },
    attributes: ["userId", "role"],
  });

  const roleByUser = new Map<number, MemberShipRole>();
  for (const membership of memberships) {
    roleByUser.set(membership.userId, membership.role as MemberShipRole);
  }

  const needsResolverCheck = settlements.some(
    (item) => item.status === "DISPUTED",
  );
  const candidates = needsResolverCheck
    ? await listActiveResolverCandidates(tenantId)
    : [];

  for (const item of settlements) {
    const payerRole =
      roleByUser.get(item.payerId) ?? (MemberRole.MEMBER as MemberShipRole);

    const context: ISettlementPolicyContext = {
      actorId: viewer.userId,
      actorRole: viewer.role,
      payerId: item.payerId,
      payeeId: item.payeeId,
      payerRole,
      ...(item.status === "DISPUTED" && {
        hasEligibleResolver:
          getEligibleResolverIds({
            payerId: item.payerId,
            payerRole,
            candidates,
          }).length > 0,
      }),
    };

    result.set(item.id, getAvailableActions(item.status, context));
  }

  return result;
};
