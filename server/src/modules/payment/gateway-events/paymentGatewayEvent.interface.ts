export const GatewayEventStatus = {
  RECEIVED: "RECEIVED",
  PROCESSING: "PROCESSING",
  PROCESSED: "PROCESSED",
  FAILED: "FAILED",
} as const;

export type GatewayEventStatusType =
  (typeof GatewayEventStatus)[keyof typeof GatewayEventStatus];

export interface IPaymentGatewayEventInput {
  gateway: string;
  paymentId: number;
  tenantId: number;
  gatewayPaymentId: string;
  transactionId?: string | null;
  eventType: string;
  eventFingerprint: string;
  safeResponseSummary?: Record<string, unknown> | null;
}
