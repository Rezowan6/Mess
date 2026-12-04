import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import "./helpers/testEnv.js";
import { patch, restoreAll } from "./helpers/patch.js";
const { default: sequelize } = await import("../src/configs/db.js");
import { TenantMembership } from "../src/modules/tenantMembership/tenantMembership.model.js";

const { settlementService } =
  await import("../src/modules/settlement/settlement.service.js");
const { settlementRepository } =
  await import("../src/modules/settlement/settlement.repository.js");
const { monthlyCalculationService } =
  await import("../src/modules/monthlyCalculation/monthlyCalculation.service.js");

afterEach(() => restoreAll());

const baseContext = {
  tenantId: 1,
  mealSessionId: 10,
  session: { id: 10, tenantId: 1, month: 11, year: 2026 },
  userId: 5,
  role: "manager" as const,
  requestId: null,
  ipAddress: null,
  userAgent: null,
};

test("createNewAttempt rejects non-cancelled previous", async () => {
  patch(settlementRepository, "lockMealSession", async () => ({ id: 10 }));
  patch(settlementRepository, "findSettlementByIdForUpdate", async () => ({
    id: "100",
    status: "DISPUTED",
    memberId: 2,
    payerId: 2,
    payeeId: 5,
    resolutionType: null,
    rootSettlementId: "100",
    attemptNumber: 1,
    paymentMethod: "CASH",
    paymentMethodId: null,
  }));
  patch(
    sequelize,
    "transaction",
    async (callback: (tx: unknown) => Promise<unknown>) =>
      callback({ LOCK: { UPDATE: "UPDATE" } }),
  );
  patch(TenantMembership, "findOne", async () => null);
  patch(settlementRepository, "hasMarkedPaid", async () => false);

  await assert.rejects(
    () =>
      settlementService.createNewAttempt(
        "100",
        { idempotencyKey: "k1" },
        baseContext as never,
      ),
    (err: { statusCode?: number }) => err.statusCode === 409,
  );
});
