import { auditLogRepository } from "./auditLog.repository.js";
import type {
  AuditLogEntityType,
  IAuditLogCreateInput,
  IAuditLogPagination,
  IAuditLogQuery,
  IAuditLogScope,
} from "./auditLog.interface.js";
import { AUDIT_ACTION, AUDIT_ENTITY_TYPE } from "./auditLog.interface.js";
import { ApiError } from "@/utils/ApiError.js";
import type { Transaction } from "sequelize";

const SENSITIVE_KEY_PATTERN =
  /password|passphrase|token|secret|credential|authorization|cookie|account|encrypted|privatekey|apikey|accesskey|cardnumber|cvv|pin/i;

const redactValues = (
  value: unknown,
  seen = new WeakSet<object>(),
): unknown => {
  if (typeof value === "bigint") return value.toString();
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString();
  }
  if (typeof value === "number" && !Number.isFinite(value)) return null;

  if (Array.isArray(value)) {
    if (seen.has(value)) return "[Circular]";
    seen.add(value);
    const result = value.map((item) => redactValues(item, seen));
    seen.delete(value);
    return result;
  }

  if (value && typeof value === "object") {
    if (seen.has(value)) return "[Circular]";
    seen.add(value);

    const result = Object.fromEntries(
      Object.entries(value).map(([key, nestedValue]) => [
        key,
        SENSITIVE_KEY_PATTERN.test(key)
          ? "[REDACTED]"
          : redactValues(nestedValue, seen),
      ]),
    );
    seen.delete(value);
    return result;
  }

  return value === undefined ? null : value;
};

const normalizeAuditValues = (
  value: Record<string, unknown> | null | undefined,
) => {
  if (value == null) return null;
  if (typeof value !== "object" || Array.isArray(value)) {
    throw new ApiError(400, "Audit values must be objects.");
  }
  return redactValues(value) as Record<string, unknown>;
};

const validateCreateInput = (
  input: IAuditLogCreateInput,
): IAuditLogCreateInput => {
  if (
    input.tenantId !== null &&
    (!Number.isSafeInteger(input.tenantId) || input.tenantId <= 0)
  ) {
    throw new ApiError(400, "Invalid audit tenant.");
  }

  if (
    input.actorId !== null &&
    (!Number.isSafeInteger(input.actorId) || input.actorId <= 0)
  ) {
    throw new ApiError(400, "Invalid audit actor.");
  }

  if (!(AUDIT_ACTION as readonly string[]).includes(input.action)) {
    throw new ApiError(400, "Invalid audit action.");
  }

  if (!(AUDIT_ENTITY_TYPE as readonly string[]).includes(input.entityType)) {
    throw new ApiError(400, "Invalid audit entity type.");
  }

  if (!/^[1-9]\d{0,19}$/.test(input.entityId)) {
    throw new ApiError(400, "Invalid audit entity ID.");
  }

  if (
    (input.requestId != null && typeof input.requestId !== "string") ||
    (input.ipAddress != null && typeof input.ipAddress !== "string") ||
    (input.userAgent != null && typeof input.userAgent !== "string")
  ) {
    throw new ApiError(400, "Invalid audit request metadata.");
  }

  for (const [label, value, maxLength] of [
    ["Request ID", input.requestId, 100],
    ["IP address", input.ipAddress, 45],
  ] as const) {
    if (value != null && value.length > maxLength) {
      throw new ApiError(400, `${label} is too long.`);
    }
  }

  if (input.userAgent != null && input.userAgent.length > 65_535) {
    throw new ApiError(400, "User agent is too long.");
  }

  return {
    ...input,
    oldValues: normalizeAuditValues(input.oldValues),
    newValues: normalizeAuditValues(input.newValues),
  };
};

const normalizePagination = (
  pagination: IAuditLogPagination,
): IAuditLogPagination => {
  if (
    !Number.isInteger(pagination.page) ||
    pagination.page < 1 ||
    !Number.isInteger(pagination.limit) ||
    pagination.limit < 1 ||
    pagination.limit > 100 ||
    !["ASC", "DESC"].includes(pagination.sortOrder)
  ) {
    throw new ApiError(400, "Invalid audit log pagination.");
  }

  return pagination;
};

class AuditLogService {
  async createAuditLog(input: IAuditLogCreateInput, transaction?: Transaction) {
    const data = validateCreateInput(input);

    return auditLogRepository.createWithOptions(
      {
        ...data,
        oldValues: data.oldValues ?? null,
        newValues: data.newValues ?? null,
        requestId: data.requestId ?? null,
        ipAddress: data.ipAddress ?? null,
        userAgent: data.userAgent ?? null,
      },
      transaction ? { transaction } : undefined,
    );
  }

  async createAuditLogs(
    inputs: IAuditLogCreateInput[],
    transaction?: Transaction,
  ) {
    if (inputs.length === 0) {
      throw new ApiError(400, "At least one audit log is required.");
    }

    const records = inputs.map(validateCreateInput);

    return auditLogRepository.bulkCreate(
      records.map((data) => ({
        ...data,
        oldValues: data.oldValues ?? null,
        newValues: data.newValues ?? null,
        requestId: data.requestId ?? null,
        ipAddress: data.ipAddress ?? null,
        userAgent: data.userAgent ?? null,
      })),
      { validate: true, ...(transaction && { transaction }) },
    );
  }

  async getAuditLogs(query: IAuditLogQuery) {
    if (!Number.isSafeInteger(query.tenantId) || query.tenantId <= 0) {
      throw new ApiError(400, "Invalid audit tenant.");
    }

    normalizePagination(query);
    return auditLogRepository.findAuditLogsByTenant(query);
  }

  async getAuditLogById(id: string, { tenantId }: IAuditLogScope) {
    const record = await auditLogRepository.findAuditLogById(id, tenantId);
    if (!record) throw new ApiError(404, "Audit log not found.");
    return record;
  }

  async getEntityAuditLogs(
    entityType: AuditLogEntityType,
    entityId: string,
    { tenantId }: IAuditLogScope,
    pagination: IAuditLogPagination,
  ) {
    return auditLogRepository.findEntityAuditLogs(
      tenantId,
      entityType,
      entityId,
      normalizePagination(pagination),
    );
  }

  async getActorAuditLogs(
    actorId: number,
    { tenantId }: IAuditLogScope,
    pagination: IAuditLogPagination,
  ) {
    if (!Number.isSafeInteger(actorId) || actorId <= 0) {
      throw new ApiError(400, "Invalid audit actor.");
    }

    return auditLogRepository.findActorAuditLogs(
      tenantId,
      actorId,
      normalizePagination(pagination),
    );
  }
}

export const auditLogService = new AuditLogService();
