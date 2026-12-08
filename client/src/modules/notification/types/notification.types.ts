export const Notification = {
  MEMBER_JOINED: "MEMBER_JOINED",
  ROLE_UPDATED: "ROLE_UPDATED",
  MEAL_REQUEST: "MEAL_REQUEST",
  MEAL_REJECTED: "MEAL_REJECTED",
  EXPENSE_CREATED: "EXPENSE_CREATED",
  PAYMENT_SUCCESS: "PAYMENT_SUCCESS",
  SYSTEM: "SYSTEM",
  MEAL_REQUEST_CREATED: "MEAL_REQUEST_CREATED",
  MEAL_REQUEST_APPROVED: "MEAL_REQUEST_APPROVED",
  DEPOSIT_ADDED: "DEPOSIT_ADDED",
  DEPOSIT_UPDATED: "DEPOSIT_UPDATED",
  DEPOSIT_DELETED: "DEPOSIT_DELETED",
  SETTLEMENT_CREATED: "SETTLEMENT_CREATED",
  SETTLEMENT_UPDATED: "SETTLEMENT_UPDATED",
  SETTLEMENT_DELETED: "SETTLEMENT_DELETED",
  CURRENT_BILL_ADDED: "CURRENT_BILL_ADDED",
  CURRENT_BILL_UPDATED: "CURRENT_BILL_UPDATED",
  CURRENT_BILL_DELETED: "CURRENT_BILL_DELETED",
  CURRENT_BILL_RESTORED: "CURRENT_BILL_RESTORED",
  KHALA_BILL_ADDED: "KHALA_BILL_ADDED",
  KHALA_BILL_UPDATED: "KHALA_BILL_UPDATED",
  KHALA_BILL_DELETED: "KHALA_BILL_DELETED",
  KHALA_BILL_RESTORED: "KHALA_BILL_RESTORED",
  NOTICE_ADDED: "NOTICE_ADDED",
  NOTICE_UPDATED: "NOTICE_UPDATED",
  NOTICE_DELETED: "NOTICE_DELETED",
} as const;

export type NotificationType = (typeof Notification)[keyof typeof Notification];

export interface INotification {
  id: number;
  title: string;
  message: string;
  type: NotificationType | (string & {});
  isRead: boolean;
  createdAt: string;
}

export interface INotificationResponse {
  data: INotification[];
  meta?: {
    page: number;
    limit?: number;
    totalPages?: number;
    total?: number;
  };
}

export interface IUnreadNotificationSummary {
  count: number;
  latestUnreadNotificationId: number | null;
}
