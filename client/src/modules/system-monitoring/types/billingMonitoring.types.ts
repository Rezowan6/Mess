export type BillingOverview = {
  totalTenantsWithBilling: number;
  pendingPayments: number;
  processingPayments: number;
  successPayments: number;
  failedPayments: number;
  gatewayVerificationFailures: number;
  failedWebhookEvents: number;
  paymentSubscriptionMismatches: number;
  activationPendingOrFailed: number;
  expiredSubscriptions: number;
  moduleEntitlementMismatches: number;
  reconciliationJobsPendingOrFailed: number;
};

export type BillingListParams = {
  page?: number;
  limit?: number;
  tenantId?: string;
  status?: string;
  gateway?: string;
  startDate?: string;
  endDate?: string;
  needsAttention?: boolean;
};

export type BillingPaginationMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type PaginatedResponse<T> = {
  data: T[];
  meta: BillingPaginationMeta;
};

export type BillingPayment = {
  id: string;
  tenantId: string;
  tenantName: string;
  gateway: string;
  status: string;
  amount: string;
  gatewayPaymentId?: string;
  transactionId?: string;
  createdAt: string;
  paidAt?: string;
  needsAttention: boolean;
};

export type GatewayEventSummary = {
  eventType: string;
  status: string;
  timestamp: string;
  message?: string;
};

export type GatewayVerificationSummary = {
  status: string;
  verifiedAt?: string;
  message?: string;
};

export type BillingPaymentDetails = {
  payment: BillingPayment;
  subscriptionId?: string;
  gatewayVerification?: GatewayVerificationSummary;
  callbackEvents: GatewayEventSummary[];
  reconciliationAttempts: {
    jobId: string;
    status: string;
    attemptedAt: string;
    message?: string;
  }[];
  allowedActions: string[];
};

export type BillingSubscription = {
  id: string;
  tenantId: string;
  tenantName: string;
  planName: string;
  amount: string;
  status: string;
  startDate: string;
  endDate: string;
  changeType: "INITIAL" | "RENEWAL" | "UPGRADE" | "DOWNGRADE";
  replacesSubscriptionId?: string;
  linkedPaymentStatus?: string;
  needsAttention: boolean;
};

export type SubscriptionDiagnostics = {
  subscription: BillingSubscription;
  linkedPayments: {
    id: string;
    status: string;
    amount: string;
    gatewayVerificationStatus?: string;
  }[];
  lifecycleStatus: string;
  isActive: boolean;
  requiredPlanFeatures: string[];
  moduleAccessSnapshot: {
    moduleKey: string;
    hasAccess: boolean;
    denialReason?: string;
  }[];
  allowedActions: string[];
};

export type ModuleEntitlementDiagnostic = {
  moduleKey: string;
  displayName: string;
  configMode: string;
  entitlementKey: string;
  isAlwaysFree: boolean;
  subscriptionStatus?: string;
  planFeatureMatched: boolean;
  hasAccess: boolean;
  denialReason?: string;
};

export type TenantModuleAccessHealth = {
  tenantId: string;
  tenantName: string;
  modules: ModuleEntitlementDiagnostic[];
  allowedActions: string[];
};

export type BillingReconciliationJob = {
  id: string;
  operationType: string;
  tenantId: string;
  referenceId: string;
  status: string;
  attempts: number;
  maxAttempts: number;
  nextRetryAt?: string;
  leaseExpiresAt?: string;
  lastError?: string;
  requestedBy: string;
  requestReason?: string;
  startedAt?: string;
  completedAt?: string;
  retryable: boolean;
};

export type BillingReconciliationJobDetails = {
  job: BillingReconciliationJob;
  processingHistory: {
    attempt: number;
    timestamp: string;
    status: string;
    message?: string;
  }[];
  gatewayEvidenceSummary?: string;
  allowedActions: string[];
};

export type BillingIncident = {
  id: string;
  type: string;
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  tenantId: string;
  tenantName: string;
  relatedEntityId: string;
  relatedEntityType: string;
  openedAt: string;
  lastSeenAt: string;
  state: "OPEN" | "ACKNOWLEDGED" | "RESOLVED";
  safeMessage: string;
  allowedActions: string[];
};

export type BillingActionRequest = {
  reason: string;
  idempotencyKey: string;
};

export type BillingActionAccepted = {
  success: true;
  jobId?: string;
  message: string;
};
