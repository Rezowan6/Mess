import type { IPaginationMeta } from "@/shared/types/pagination.types";
import { BILL_PAYMENT_METHODS as KHALA_BILL_PAYMENT_METHODS } from "@/shared/constants/paymentMethod";

export { KHALA_BILL_PAYMENT_METHODS };
export const KHALA_BILL_STATUS = ["pending", "partially_paid", "paid"] as const;
export type KhalaBillStatus = (typeof KHALA_BILL_STATUS)[number];
export type KhalaBillPaymentMethod = (typeof KHALA_BILL_PAYMENT_METHODS)[number];
export interface IKhalaBillMember { id: number; name: string; email?: string; avatar?: string | null; }
export interface IKhalaBill {
  id: number; tenantId: number; userId: number; createdBy: number | null; amount: number;
  status: KhalaBillStatus; month: number; year: number; paymentMethod: KhalaBillPaymentMethod | string;
  member?: IKhalaBillMember; creator?: IKhalaBillMember; createdAt: string; updatedAt: string; deletedAt?: string | null;
}
export interface IKhalaBillCreateDto { userId: number; amount: number; paymentMethod: KhalaBillPaymentMethod; month: number; year: number; status: KhalaBillStatus; }
export interface IKhalaBillUpdateDto { amount?: number; status?: KhalaBillStatus; }
export interface IKhalaBillListResponse { statusCode: number; success: boolean; message: string; data: IKhalaBill[]; meta?: IPaginationMeta; }
export interface IKhalaBillResponse { statusCode: number; success: boolean; message: string; data: IKhalaBill | null; }
