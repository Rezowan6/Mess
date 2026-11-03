import {
  Clock3,
  Fingerprint,
  MonitorSmartphone,
  UserRound,
} from "lucide-react";

import { Button } from "@/shared/components/ui/Button";
import { Modal } from "@/shared/components/ui/Modal";

import type { IAuditLogRecord } from "../types/auditLog.types";
import { AuditLogActorCard } from "./details/AuditLogActorCard";
import { AuditLogChanges } from "./details/AuditLogChanges";
import { AuditLogEventDetails } from "./details/AuditLogEventDetails";
import { AuditLogHeader } from "./details/AuditLogHeader";
import { AuditLogRawJson } from "./details/AuditLogRawJson";
import { AuditLogUserAgent } from "./details/AuditLogUserAgent";
import { DetailSection } from "@/shared/data-display/DetailSection";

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

        <DetailSection title="Performed By" icon={<UserRound />}>
          <AuditLogActorCard record={record} />
        </DetailSection>

        <DetailSection title="Event Details" icon={<Fingerprint />}>
          <AuditLogEventDetails record={record} />
        </DetailSection>

        <DetailSection title="Changes" icon={<Clock3 />}>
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

        <DetailSection title="Device" icon={<MonitorSmartphone />}>
          <AuditLogUserAgent userAgent={record.userAgent} />
        </DetailSection>

        <div className="flex justify-end border-t border-theme-border pt-4">
          <Button onClick={onClose}>Close</Button>
        </div>
      </div>
    </Modal>
  );
};
