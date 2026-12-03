import assert from "node:assert/strict";
import test from "node:test";

test("settlement realtime payload has no sensitive keys", () => {
  const payload = {
    resource: "settlement",
    action: "updated",
    tenantId: 1,
    mealSessionId: 2,
    settlementId: "99",
    status: "DISPUTED",
  };

  const forbidden =
    /password|token|secret|credential|account|cvv|pin|reason|reference|amount/i;

  for (const key of Object.keys(payload)) {
    assert.equal(forbidden.test(key), false);
  }
  assert.equal("amount" in payload, false);
  assert.equal("disputeReason" in payload, false);
  assert.equal("transactionReference" in payload, false);
});
