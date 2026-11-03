import { Modal } from "@/shared/components/ui/Modal";
import { formatDateTime } from "@/shared/utils/time";

import type { IAuditLogRecord } from "../types/auditLog.types";

const SENSITIVE_KEY_PATTERN =
  /password|passphrase|token|secret|credential|authorization|cookie|account|encrypted|privatekey|apikey|accesskey|cardnumber|cvv|pin/i;

const redactSensitiveValues = (value: unknown, seen = new WeakSet<object>()): unknown => {
  if (value === null || value === undefined) {
    return value;
  }

  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return value;
  }

  if (Array.isArray(value)) {
    if (seen.has(value)) {
      return "[Circular]";
    }

    seen.add(value);
    const result = value.map((item) => redactSensitiveValues(item, seen));
    seen.delete(value);

    return result;
  }

  if (typeof value === "object") {
    if (seen.has(value)) {
      return "[Circular]";
    }

    seen.add(value);
    const entries = Object.entries(value as Record<string, unknown>).map(
      ([key, nestedValue]) => [
        key,
        SENSITIVE_KEY_PATTERN.test(key)
          ? "[REDACTED]"
          : redactSensitiveValues(nestedValue, seen),
      ],
    );
    seen.delete(value);

    return Object.fromEntries(entries);
  }

  return String(value);
};

const getSafePayload = (value: Record<string, unknown> | null | undefined) => {
  if (!value) {
    return "{}";
  }

  return JSON.stringify(redactSensitiveValues(value), null, 2);
};

interface AuditLogDetailsModalProps {
  record: IAuditLogRecord | null;
  isOpen: boolean;
  onClose: () => void;
}

export const AuditLogDetailsModal = ({
  record,
  isOpen,
  onClose,
}: AuditLogDetailsModalProps) => {
  if (!record) {
    return null;
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Audit log #${record.id}`} size="lg">
      <div className="space-y-5">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <p className="text-sm text-theme-text-muted">Actor</p>
            <p className="font-medium">{record.actor?.name ?? `Actor #${record.actorId}`}</p>
            {record.actor?.email ? (
              <p className="text-xs text-theme-text-muted">{record.actor.email}</p>
            ) : null}
          </div>

          <div>
            <p className="text-sm text-theme-text-muted">Action</p>
            <p className="font-medium">{record.action}</p>
          </div>

          <div>
            <p className="text-sm text-theme-text-muted">Entity</p>
            <p className="font-medium">{record.entityType}</p>
          </div>

          <div>
            <p className="text-sm text-theme-text-muted">Entity ID</p>
            <p className="font-medium">{record.entityId}</p>
          </div>

          <div>
            <p className="text-sm text-theme-text-muted">Created</p>
            <p className="font-medium">{formatDateTime(record.createdAt)}</p>
          </div>

          <div>
            <p className="text-sm text-theme-text-muted">Request ID</p>
            <p className="font-medium">{record.requestId ?? "—"}</p>
          </div>

          <div>
            <p className="text-sm text-theme-text-muted">IP address</p>
            <p className="font-medium">{record.ipAddress ?? "—"}</p>
          </div>

          <div>
            <p className="text-sm text-theme-text-muted">User agent</p>
            <p className="font-medium break-all">{record.userAgent ?? "—"}</p>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <p className="mb-2 text-sm font-medium text-theme-text">Previous values</p>
            <pre className="max-h-64 overflow-auto rounded-theme-md bg-theme-surface-muted p-3 text-xs whitespace-pre-wrap break-words">
              {getSafePayload(record.oldValues)}
            </pre>
          </div>

          <div>
            <p className="mb-2 text-sm font-medium text-theme-text">New values</p>
            <pre className="max-h-64 overflow-auto rounded-theme-md bg-theme-surface-muted p-3 text-xs whitespace-pre-wrap break-words">
              {getSafePayload(record.newValues)}
            </pre>
          </div>
        </div>
      </div>
    </Modal>
  );
};
