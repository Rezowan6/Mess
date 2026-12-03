import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import "./helpers/testEnv.js";
import { patch, restoreAll } from "./helpers/patch.js";

const { settlementService } =
  await import("../src/modules/settlement/settlement.service.js");
const { settlementRepository } =
  await import("../src/modules/settlement/settlement.repository.js");

afterEach(() => restoreAll());

test("the summary keeps the object shape the client reads", async () => {
  patch(settlementRepository, "findSettlementSummary", async () => [
    { status: "PENDING", paymentMethod: "CASH", count: "2", amount: "100.50" },
    {
      status: "COMPLETED",
      paymentMethod: "BKASH",
      count: "1",
      amount: "20.00",
    },
  ]);

  const result = await settlementService.getSettlementSummary(
    { tenantId: 1, mealSessionId: 1 },
    {},
  );

  assert.equal(Array.isArray(result), false);
  assert.equal(result.totalCount, 3);
  assert.equal(result.totalAmount, "120.50");
  assert.deepEqual(result.statusTotals.PENDING, { count: 2, amount: "100.50" });
  assert.deepEqual(result.statusTotals.EXPIRED, { count: 0, amount: "0.00" });
  assert.equal(result.paymentMethodTotals.BKASH.count, 1);
});
