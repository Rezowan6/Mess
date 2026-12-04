import { MemberRole } from "@/constans/index.js";
import { eggRepository } from "../egg/egg.repository.js";
import { eggRateRepository } from "../eggRates/eggRate.repository.js";
import { monthlyCalculationRepository } from "../monthlyCalculation/monthlyCalculation.repository.js";
import { partyExpenseRepository } from "../PartyExpense/partyExpense.repository.js";
import { partyExpenseMemberRepository } from "../PartyExpenseMember/partyExpenseMember.repository.js";
import { riceRepository } from "../rice/rice.repository.js";
import { soldProductRepository } from "../soldProduct/soldProduct.repository.js";
import { settlementRepository } from "../settlement/settlement.repository.js";
import { membershipRepository } from "../tenantMembership/tenantMembership.repository.js";
import type { MemberShipRole } from "../tenantMembership/tenantMembership.interface.js";
import { myProfileRepository } from "./myProfile.repository.js";
import { getAllowedActionsForSettlements } from "../settlement/settlement.authority.js";

class MyProfileService {
  async getMyProfile({
    tenantId,
    mealSessionId,
    userId,
    role,
  }: {
    tenantId: number;
    mealSessionId: number;
    userId: number;
    role: MemberShipRole;
  }) {
    const [
      member,
      totalExpense,
      totalPartyExpense,
      mealSummary,
      myMealSummary,
      myDeposit,
      deposits,
      meals,
      memberPartyCosts,
      totalEggQuantity,
      myEggSummary,
      eggRate,
      soldProduct,
      eggs,
      totalRiceExpense,
    ] = await Promise.all([
      myProfileRepository.getMyProfileUser({
        tenantId,
        userId,
      }),

      monthlyCalculationRepository.getTotalExpense(tenantId, mealSessionId),

      partyExpenseRepository.getTotalPartyExpense(tenantId, mealSessionId),

      monthlyCalculationRepository.getTotalMeal(tenantId, mealSessionId),

      myProfileRepository.getMyMealSummary({
        tenantId,
        mealSessionId,
        userId,
      }),

      myProfileRepository.getMyDepositSummary({
        tenantId,
        mealSessionId,
        memberId: userId,
      }),

      myProfileRepository.getMyDeposits({
        tenantId,
        mealSessionId,
        memberId: userId,
      }),

      myProfileRepository.getMyMeals({
        tenantId,
        mealSessionId,
        userId,
      }),

      partyExpenseMemberRepository.getMemberPartyExpenseTotals(
        tenantId,
        mealSessionId,
      ),

      eggRepository.getTotalEggQuantity(tenantId, mealSessionId),

      myProfileRepository.getMyEggSummary({
        tenantId,
        mealSessionId,
        memberId: userId,
      }),
      eggRateRepository.getEggRate(tenantId, mealSessionId),

      soldProductRepository.getSoldProduct(tenantId, mealSessionId),
      myProfileRepository.getMyEggs({
        tenantId,
        mealSessionId,
        memberId: userId,
      }),
      riceRepository.getTotalRiceExpense(tenantId, mealSessionId),
    ]);

    const currentSettlement =
      await settlementRepository.findCurrentSettlementForMember(
        { tenantId, mealSessionId },
        userId,
      );
    const managerApprovalSettlement =
      role === MemberRole.ADMIN
        ? await myProfileRepository.findManagerApprovalForAdmin({
            tenantId,
            mealSessionId,
            adminId: userId,
          })
        : null;

    const settlementsForPolicy = [
      ...(currentSettlement ? [currentSettlement] : []),
      ...(managerApprovalSettlement ? [managerApprovalSettlement] : []),
    ];

    const allowedActionsBySettlementId = await getAllowedActionsForSettlements(
      tenantId,
      { userId, role },
      settlementsForPolicy,
    );

    const activeManager =
      currentSettlement || role === MemberRole.MANAGER
        ? null
        : await membershipRepository.findActiveManager(tenantId, userId);

    const activeAdmin =
      currentSettlement || role !== MemberRole.MANAGER
        ? null
        : await membershipRepository.findActiveAdmin(tenantId, userId);

    // egg related calculation
    const currentEggRate = Number(eggRate?.rate ?? 0);

    const totalEggCost = Number(
      (Number(totalEggQuantity) * currentEggRate).toFixed(2),
    );

    const myEggQuantity = Number(myEggSummary?.totalEgg ?? 0);

    const myEggCost = Number((myEggQuantity * currentEggRate).toFixed(2));

    const totalSoldProductAmount = Number(soldProduct?.totalAmount ?? 0);

    const grandTotalMeals = Number(mealSummary?.grandTotalMeals ?? 0);

    // Party expense বাদ দিয়ে normal expense
    const normalExpense =
      Number(totalExpense) -
      Number(totalPartyExpense) -
      Number(totalEggCost) -
      Number(totalSoldProductAmount) +
      Number(totalRiceExpense);

    // Normal meal rate
    const mealRate =
      grandTotalMeals > 0
        ? Number((normalExpense / grandTotalMeals).toFixed(2))
        : 0;

    const totalMeal = Number(myMealSummary?.totalMeal ?? 0);

    const totalDeposit = Number(myDeposit ?? 0);

    // এই member-এর সব party expense-এর total
    const myPartyCost = Number(
      memberPartyCosts.find((item: any) => Number(item.memberId) === userId)
        ?.totalPartyCost ?? 0,
    );

    // Normal meal cost
    const normalMealCost = Number((totalMeal * mealRate).toFixed(2));

    // Normal meal cost + party cost
    const memberCost = Number(
      (normalMealCost + myPartyCost + myEggCost).toFixed(2),
    );

    const balance = Number((totalDeposit - memberCost).toFixed(2));

    return {
      member: member?.user,

      summary: {
        totalMeal,
        deposit: totalDeposit,
        eggCost: myEggCost,

        mealRate,

        normalMealCost,
        partyCost: Number(myPartyCost.toFixed(2)),

        memberCost,
        balance,

        status:
          currentSettlement?.status === "COMPLETED"
            ? "Paid"
            : balance > 0
              ? "Received"
              : balance === 0
                ? "Settled"
                : "Payable",
      },

      settlement: currentSettlement
        ? {
            id: String(currentSettlement.id),
            memberId: currentSettlement.memberId,
            payerId: currentSettlement.payerId,
            payeeId: currentSettlement.payeeId,
            amount: String(currentSettlement.amount),
            status: currentSettlement.status,
            attemptNumber: currentSettlement.attemptNumber,
            previousAttemptId:
              currentSettlement.previousAttemptId == null
                ? null
                : String(currentSettlement.previousAttemptId),

            rootSettlementId:
              currentSettlement.rootSettlementId == null
                ? null
                : String(currentSettlement.rootSettlementId),

            resolutionType: currentSettlement.resolutionType ?? null,

            paymentProviderSnapshot:
              currentSettlement.paymentProviderSnapshot ?? null,

            accountLast4: currentSettlement.accountLast4 ?? null,

            allowedActions:
              allowedActionsBySettlementId.get(String(currentSettlement.id)) ??
              [],
          }
        : null,
      settlementRecipientId:
        currentSettlement?.payeeId ??
        (role === MemberRole.MANAGER
          ? (activeAdmin?.userId ?? null)
          : (activeManager?.userId ?? null)),

      managerApprovalSettlement: managerApprovalSettlement
        ? {
            id: String(managerApprovalSettlement.id),
            memberId: managerApprovalSettlement.memberId,
            payerId: managerApprovalSettlement.payerId,
            payeeId: managerApprovalSettlement.payeeId,
            amount: String(managerApprovalSettlement.amount),
            status: managerApprovalSettlement.status,
            payer: managerApprovalSettlement.payer,
            attemptNumber: managerApprovalSettlement.attemptNumber,

            previousAttemptId:
              managerApprovalSettlement.previousAttemptId == null
                ? null
                : String(managerApprovalSettlement.previousAttemptId),

            rootSettlementId:
              managerApprovalSettlement.rootSettlementId == null
                ? null
                : String(managerApprovalSettlement.rootSettlementId),

            resolutionType: managerApprovalSettlement.resolutionType ?? null,

            paymentProviderSnapshot:
              managerApprovalSettlement.paymentProviderSnapshot ?? null,

            accountLast4: managerApprovalSettlement.accountLast4 ?? null,

            allowedActions:
              allowedActionsBySettlementId.get(
                String(managerApprovalSettlement.id),
              ) ?? [],
          }
        : null,

      mealSummary: {
        breakfast: Number(myMealSummary?.breakfast ?? 0),
        lunch: Number(myMealSummary?.lunch ?? 0),
        dinner: Number(myMealSummary?.dinner ?? 0),
        total: totalMeal,
      },

      eggSummary: {
        totalEgg: myEggQuantity,
        eggRate: currentEggRate,
        eggCost: myEggCost,
      },

      eggs,
      deposits,
      meals,
    };
  }
}

export const myProfileService = new MyProfileService();
