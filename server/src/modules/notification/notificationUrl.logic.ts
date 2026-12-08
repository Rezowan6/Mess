const urlByType: Readonly<Record<string, string>> = {
  MEMBER_JOINED: "/users",
  ROLE_UPDATED: "/users",
  MEAL_REQUEST: "/meal-request",
  MEAL_REJECTED: "/meal-request",
  MEAL_REQUEST_CREATED: "/meal-request",
  MEAL_REQUEST_APPROVED: "/meal-request",
  EXPENSE_CREATED: "/expenses",
  PAYMENT_SUCCESS: "/payments",
  DEPOSIT_ADDED: "/deposits",
  DEPOSIT_UPDATED: "/deposits",
  DEPOSIT_DELETED: "/deposits",
  SETTLEMENT_CREATED: "/settlements",
  SETTLEMENT_UPDATED: "/settlements",
  SETTLEMENT_DELETED: "/settlements",
  CURRENT_BILL_ADDED: "/current-bills",
  CURRENT_BILL_UPDATED: "/current-bills",
  CURRENT_BILL_DELETED: "/current-bills",
  CURRENT_BILL_RESTORED: "/current-bills",
  KHALA_BILL_ADDED: "/khala-bills",
  KHALA_BILL_UPDATED: "/khala-bills",
  KHALA_BILL_DELETED: "/khala-bills",
  KHALA_BILL_RESTORED: "/khala-bills",
  NOTICE: "/notices",
  SYSTEM: "/notifications",
};

export const getNotificationUrl = (type: string): string =>
  urlByType[type] ?? "/notifications";
