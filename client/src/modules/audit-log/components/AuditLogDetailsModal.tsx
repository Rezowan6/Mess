import {
  ArrowLeftRight,
  Fingerprint,
  History,
  MonitorSmartphone,
} from "lucide-react";

import { Button } from "@/shared/components/ui/Button";
import { Modal } from "@/shared/components/ui/Modal";
import { ToneNotice } from "@/shared/components/ui/ToneNotice";
import { DetailSection } from "@/shared/data-display/DetailSection";

import type { IAuditLogRecord } from "../types/auditLog.types";
import { getAuditNotice } from "../utils/auditLog.notice";
import { AuditLogActorFlow } from "./details/AuditLogActorFlow";
import { AuditLogChanges } from "./details/AuditLogChanges";
import { AuditLogEventDetails } from "./details/AuditLogEventDetails";
import { AuditLogHeader } from "./details/AuditLogHeader";
import { AuditLogRawJson } from "./details/AuditLogRawJson";
import { AuditLogUserAgent } from "./details/AuditLogUserAgent";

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
  if (!record) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Audit log #${record.id}`}
      size="lg"
    >
      <div className="space-y-6">
        <AuditLogHeader record={record} />

        <ToneNotice {...getAuditNotice(record)} />

        <DetailSection title="Who did what" icon={<ArrowLeftRight />}>
          <AuditLogActorFlow record={record} />
        </DetailSection>

        <DetailSection title="Changes" icon={<History />}>
          <div className="space-y-3">
            <AuditLogChanges
              oldValues={record.oldValues}
              newValues={record.newValues}
            />

            <AuditLogRawJson
              oldValues={record.oldValues}
              newValues={record.newValues}
            />
          </div>
        </DetailSection>

        <DetailSection title="Event details" icon={<Fingerprint />}>
          <AuditLogEventDetails record={record} />
        </DetailSection>

        <DetailSection title="Device" icon={<MonitorSmartphone />}>
          <AuditLogUserAgent userAgent={record.userAgent} />
        </DetailSection>

        <div className="flex justify-end border-t border-theme-border pt-4">
          <Button variant="error" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </Modal>
  );
};
