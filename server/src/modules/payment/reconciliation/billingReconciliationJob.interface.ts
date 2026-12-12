export const ReconciliationJobStatus = {
  PENDING: "PENDING",
  PROCESSING: "PROCESSING",
  COMPLETED: "COMPLETED",
  FAILED: "FAILED",
  RETRYING: "RETRYING",
  CANCELLED: "CANCELLED",
} as const;

export type ReconciliationJobStatusType =
  (typeof ReconciliationJobStatus)[keyof typeof ReconciliationJobStatus];

export const ReconciliationOperationType = {
  PROCESS_GATEWAY_EVENT: "PROCESS_GATEWAY_EVENT",
  VERIFY_GATEWAY_PAYMENT: "VERIFY_GATEWAY_PAYMENT",
  ACTIVATE_VERIFIED_SUBSCRIPTION: "ACTIVATE_VERIFIED_SUBSCRIPTION",
  RECONCILE_TRANSACTION: "RECONCILE_TRANSACTION",
  RECHECK_MODULE_ACCESS: "RECHECK_MODULE_ACCESS",
} as const;

export type ReconciliationOperationTypeType =
  (typeof ReconciliationOperationType)[keyof typeof ReconciliationOperationType];

export interface ICreateReconciliationJobInput {
  tenantId: number;
  paymentId?: number | null;
  subscriptionId?: number | null;
  gatewayEventId?: number | null;
  operationType: ReconciliationOperationTypeType;
  requestedBy: string;
  requestReason: string;
  idempotencyKey: string;
}
