import { MemberRole } from "@/constans/index.js";
import type { MemberShipRole } from "@/modules/tenantMembership/tenantMembership.interface.js";
import { membershipRepository } from "@/modules/tenantMembership/tenantMembership.repository.js";
import type { Transaction } from "sequelize";

/**
 * Loads the tenant role of the settlement payer. The payer's role decides who
 * has confirmation authority (see settlement.policy.ts).
 * A payer whose membership is no longer active is treated as a plain member,
 * so a left manager cannot make a settlement admin-only by accident.
 */
export const resolveSettlementPayerRole = async (
  tenantId: number,
  payerId: number,
  transaction: Transaction,
): Promise<MemberShipRole> => {
  const membership = await membershipRepository.findByActiveUser(
    { tenantId, userId: payerId },
    transaction,
  );

  return (membership?.role ?? MemberRole.MEMBER) as MemberShipRole;
};
