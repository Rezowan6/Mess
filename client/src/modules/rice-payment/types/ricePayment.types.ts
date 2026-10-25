import {
  PAYMENT_METHOD,
  RICE_PAYMENT_METHODS,
  type RicePaymentMethod as RicePaymentMethodValue,
} from "@/shared/constants/paymentMethod";

export { RICE_PAYMENT_METHODS };

export const RicePaymentMethod = {
  CASH: PAYMENT_METHOD.CASH,
  BKASH: PAYMENT_METHOD.BKASH,
  BANK: PAYMENT_METHOD.BANK,
  OTHER: PAYMENT_METHOD.OTHER,
} as const;

export type { RicePaymentMethodValue };

export interface IRicePayment {
  id: number;
  tenantId: number;
  mealSessionId: number;
  riceId: number;
  createdBy: number;
  amount: number;
  paymentMethod: RicePaymentMethodValue;
  paymentDate: string;
  note: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface ICreateRicePayment {
  riceId: number;
  amount: number;
  paymentMethod: RicePaymentMethodValue;
  paymentDate?: string;
  note?: string | null;
}

export interface IUpdateRicePayment {
  amount?: number;
  paymentMethod?: RicePaymentMethodValue;
  paymentDate?: string;
  note?: string | null;
}
