import type {
  CreateMonthlyChargeBody,
  UpdateMonthlyChargeBody,
} from "./monthlyCharge.validation.js";

export type ICreateMonthlyChargeDto = CreateMonthlyChargeBody & {
  tenantId: number;
  createdBy: number;
};

export type IUpdateMonthlyChargeDto = UpdateMonthlyChargeBody & {
  id: number;
  tenantId: number;
  updatedBy: number;
};
