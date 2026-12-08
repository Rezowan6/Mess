import type { IPaginationMeta } from "@/shared/types/pagination.types";

export type DepositPaymentMethod = "cash" | "bkash" | "nagad" | "rocket";

export interface IDeposit {
  id: number;

  member: {
    id: number;
    name: string;
    email: string;
    avatar?: string | null;
  };

  tenantId: number;

  mealSessionId: number;

  memberId: number;

  createdBy: number;

  amount: number;

  totalDeposit: number;

  paymentMethod: DepositPaymentMethod;

  depositDate: string;

  trxId?: string | null;

  note?: string | null;

  createdAt: string;

  updatedAt: string;
}

export interface ICreateDepositDto {
  memberId: number;

  amount: number;

  paymentMethod: DepositPaymentMethod;

  /** YYYY-MM-DD. Optional: backend defaults to current date when omitted. */
  depositDate?: string;

  /** Required for bkash/nagad/rocket, omitted/null for cash. */
  trxId?: string | null;

  note?: string;
}

export interface IUpdateDepositDto {
  amount?: number;

  paymentMethod?: DepositPaymentMethod;

  /** YYYY-MM-DD. Optional: keeps existing depositDate when omitted. */
  depositDate?: string;

  trxId?: string | null;

  note?: string | null;
}

export interface IDepositQuery {
  page?: number;

  limit?: number;

  search?: string;

  memberId?: number;

  paymentMethod?: DepositPaymentMethod | string;

  mealSessionId?: number;
}

export interface IDepositListResponse {
  statusCode: number;

  success: boolean;

  message: string;

  data: IDeposit[];

  meta: IPaginationMeta;
}
