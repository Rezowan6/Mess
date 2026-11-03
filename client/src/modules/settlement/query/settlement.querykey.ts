import type { ISettlementListParams } from "../types/settlement.types";

export const settlements = {
  all: (tenantId?: number, mealSessionId?: number) =>
    ["settlements", tenantId, mealSessionId] as const,

  list: (
    tenantId?: number,
    mealSessionId?: number,
    params: Partial<ISettlementListParams> = {},
  ) =>
    [
      "settlements",
      tenantId,
      mealSessionId,
      "list",
      params.page ?? 1,
      params.limit ?? 10,
      params.status ?? "all",
      params.paymentMethod ?? "all",
      params.search ?? "",
      params.sortBy ?? "createdAt",
      params.sortOrder ?? "DESC",
    ] as const,

  summary: (
    tenantId?: number,
    mealSessionId?: number,
    params: Omit<Partial<ISettlementListParams>, "page" | "limit" | "sortBy" | "sortOrder" | "search"> = {},
  ) =>
    [
      "settlements",
      tenantId,
      mealSessionId,
      "summary",
      params.status ?? "all",
      params.paymentMethod ?? "all",
      params.memberId ?? "all",
      params.payerId ?? "all",
      params.payeeId ?? "all",
    ] as const,

  detail: (
    tenantId: number | undefined,
    mealSessionId: number | undefined,
    id: string | number,
  ) => ["settlements", tenantId, mealSessionId, "detail", id] as const,
};
