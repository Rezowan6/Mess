import type { IPaginationQuery } from "@/types/pagination.interface.js";
import type {
  CreateKhalaBillBody,
  UpdateKhalaBillBody,
} from "./khalaBill.validation.js";

export const KHALA_BILL_STATUS = ["pending", "partially_paid", "paid"] as const;

export type KhalaillStatus = (typeof KHALA_BILL_STATUS)[number];

export const khalaBillStatus = {
  pending: "pending",
  paid: "paid",
  partially_paid: "partially_paid",
} as const;

export type ICreateKhalaBillDto = CreateKhalaBillBody & {
  tenantId: number;
  createdBy: number;
};

export type IUpdateKhalaBillDto = UpdateKhalaBillBody & {
  id: number;
  tenantId: number;
  createdBy: number;
};

export interface IDeleteKhalaBillDto {
  id: number;
  tenantId: number;
  createdBy: number;
}

export type IRestoreKhalaBillDto = IDeleteKhalaBillDto;

export interface IGetKhalaBills {
  tenantId: number;
  month: number;
  year: number;
  query: IPaginationQuery;
}

export interface IGetBYIdKhalaBill {
  tenantId: number;
  userId: number;
  year: number;
}
