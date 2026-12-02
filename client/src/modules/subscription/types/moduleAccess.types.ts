import type { SubscriptionStatusType } from "./subscription.types";

export type ModuleAccessMode = "FREE" | "PAID";

export interface IModuleAccessItem {
  moduleKey: string;
  displayName: string;
  accessMode: ModuleAccessMode;
  entitlementKey: string | null;
  hasAccess: boolean;
}

export interface IModuleAccessSnapshot {
  subscription: {
    id: number;
    planId: number;
    status: SubscriptionStatusType;
    endDate: string | null;
  } | null;
  modules: IModuleAccessItem[];
}
