import type { Transaction } from "sequelize";
import type {
  RealtimeActionType,
  RealtimeResourceType,
} from "@/socket/realtime.constant.js";
import { IPaginationQuery } from "@/types/pagination.interface.js";

export const Notification = {
  MEMBER_JOINED: "MEMBER_JOINED",
  ROLE_UPDATED: "ROLE_UPDATED",

  MEAL_REQUEST: "MEAL_REQUEST",
  MEAL_REJECTED: "MEAL_REJECTED",

  EXPENSE_CREATED: "EXPENSE_CREATED",

  PAYMENT_SUCCESS: "PAYMENT_SUCCESS",

  SYSTEM: "SYSTEM",

  MEAL_SESSION_OPENED: "MEAL_SESSION_OPENED",
  MEAL_SESSION_CLOSED: "MEAL_SESSION_CLOSED",

  MEAL_REQUEST_CREATED: "MEAL_REQUEST_CREATED",
  MEAL_REQUEST_APPROVED: "MEAL_REQUEST_APPROVED",

  DEPOSIT_ADDED: "DEPOSIT_ADDED",
  DEPOSIT_UPDATED: "DEPOSIT_UPDATED",
  DEPOSIT_DELETED: "DEPOSIT_DELETED",

  EXPENSE_ADDED: "EXPENSE_ADDED",
  EXPENSE_UPDATED: "EXPENSE_UPDATED",
  EXPENSE_DELETED: "EXPENSE_DELETED",

  NOTICE_ADDED: "NOTICE_ADDED",
  NOTICE_UPDATED: "NOTICE_UPDATED",
  NOTICE_DELETED: "NOTICE_DELETED",

  EGG_ADDED: "EGG_ADDED",
  EGG_UPDATED: "EGG_UPDATED",
  EGG_DELETED: "EGG_DELETED",

  PARTY_EXPENSE_ADDED: "PARTY_EXPENSE_ADDED",
  PARTY_EXPENSE_UPDATED: "PARTY_EXPENSE_UPDATED",
  PARTY_EXPENSE_DELETED: "PARTY_EXPENSE_DELETED",

  RICE_ADDED: "RICE_ADDED",
  RICE_UPDATED: "RICE_UPDATED",
  RICE_DELETED: "RICE_DELETED",
  RICE_DUE_SETTLED: "RICE_DUE_SETTLED",

  RICE_PAYMENT_ADDED: "RICE_PAYMENT_ADDED",
  RICE_PAYMENT_UPDATED: "RICE_PAYMENT_UPDATED",
  RICE_PAYMENT_DELETED: "RICE_PAYMENT_DELETED",

  SETTLEMENT_CREATED: "SETTLEMENT_CREATED",
  SETTLEMENT_UPDATED: "SETTLEMENT_UPDATED",
  SETTLEMENT_DELETED: "SETTLEMENT_DELETED",

  CURRENT_BILL_ADDED: "CURRENT_BILL_ADDED",
  CURRENT_BILL_UPDATED: "CURRENT_BILL_UPDATED",
  CURRENT_BILL_DELETED: "CURRENT_BILL_DELETED",
  KHALA_BILL_RESTORED: "KHALA_BILL_RESTORED",

  KHALA_BILL_ADDED: "KHALA_BILL_ADDED",
  KHALA_BILL_UPDATED: "KHALA_BILL_UPDATED",
  KHALA_BILL_DELETED: "KHALA_BILL_DELETED",
  CURRENT_BILL_RESTORED: "CURRENT_BILL_RESTORED",
} as const;

export type NotificationType = (typeof Notification)[keyof typeof Notification];

export interface INotificationContext {
  tenantId: number;
  userId: number;
  mealSessionId: number | null;
}

export interface INotificationPaginationContext extends INotificationContext {
  pagination: IPaginationQuery;
}

export interface ICreateNotification extends INotificationContext {
  eventKey?: string;
  createdBy: number;

  title: string;
  message: string;
  type: string;
  dataUpdatedResource?: RealtimeResourceType;
  dataUpdatedAction?: RealtimeActionType;
  transaction?: Transaction;
}

export interface IUnreadNotificationSummary {
  count: number;
  latestUnreadNotificationId: number | null;
}
