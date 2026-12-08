export type RealtimeResource =
  | "tenant"
  | "membership"
  | "meal-session"
  | "meal-setting"
  | "meal-planning"
  | "meal-preference"
  | "meal-request"
  | "expense"
  | "notice"
  | "deposit"
  | "egg"
  | "rice"
  | "rice-payment"
  | "egg-rate"
  | "party-expense"
  | "sold-product"
  | "meal-entry"
  | "notification"

  | "payment-method"
  | "my-profile"
  | "settlement"
  | "current-bill";

export interface IDataUpdatedPayload {
  resource: RealtimeResource;
  action: "created" | "updated" | "deleted" | "restored";
  tenantId: number;
  mealSessionId: number | null;
}
