import type { ISettlementConfirmationListParams } from "../types/settlementConfirmation.types";

export const settlementConfirmation = {
  all: (tenantId?: number, mealSessionId?: number) =>
    ["settlement-confirmations", tenantId, mealSessionId] as const,

  my: (
    tenantId?: number,
    mealSessionId?: number,
    params?: ISettlementConfirmationListParams,
  ) =>
    [
      "settlement-confirmations",
      tenantId,
      mealSessionId,
      "my",
      params ?? {},
    ] as const,

  bySettlement: (
    tenantId?: number,
    mealSessionId?: number,
    settlementId?: string | number,
    params?: ISettlementConfirmationListParams,
  ) =>
    [
      "settlement-confirmations",
      tenantId,
      mealSessionId,
      "settlement",
      settlementId,
      params ?? {},
    ] as const,

  byId: (tenantId?: number, mealSessionId?: number, id?: string | number) =>
    ["settlement-confirmations", tenantId, mealSessionId, "byId", id] as const,
};
