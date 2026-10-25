export const MONTHLY_CHARGE_CODES = {
  CURRENT_BILL: "current_bill",
  KHALA_BILL: "khala_bill",
} as const;

export type MonthlyChargeCode =
  (typeof MONTHLY_CHARGE_CODES)[keyof typeof MONTHLY_CHARGE_CODES];

export interface IMonthlyCharge {
  id: number;
  tenantId: number;
  code: string;
  name: string;
  amount: number | string;
  description: string | null;
  isActive: boolean;
  createdBy: number | null;
  updatedBy: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface IMonthlyChargeResponse {
  statusCode: number;
  success: boolean;
  message: string;
  data: IMonthlyCharge;
}

export interface IMonthlyChargesResponse {
  statusCode: number;
  success: boolean;
  message: string;
  data: IMonthlyCharge[];
}

export interface ICreateMonthlyChargeDto {
  code: MonthlyChargeCode;
  name: string;
  amount: number;
  description?: string;
}

export interface IUpdateMonthlyChargeDto {
  name?: string;
  amount?: number;
  description?: string;
  isActive?: boolean;
}
