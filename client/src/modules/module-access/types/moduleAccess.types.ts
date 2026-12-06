export type ModuleAccessMode = "FREE" | "PAID";

export interface IModuleAccessConfig {
  id: number;
  moduleKey: string;
  displayName: string;
  accessMode: ModuleAccessMode;
  entitlementKey: string | null;
  alwaysFree: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface IUpdateModuleAccessPayload {
  accessMode: ModuleAccessMode;
}