import type { ToneName } from "@/shared/constants/tone.constants";
import { formatStatusLabel } from "@/shared/utils/status.utils";

import {
  getAuditActionTone,
  getAuditActionVerb,
  hasKnownAuditVerb,
} from "../configs/auditLog.display";
import type { IAuditLogRecord } from "../types/auditLog.types";

interface AuditNotice {
  tone: ToneName;
  title: string;
  description: string;
}

// "Md Maruf Ahamed created settlement #1."
export const getAuditNotice = (record: IAuditLogRecord): AuditNotice => {
  const actor =
    record.actorId === null
      ? "The system"
      : (record.actor?.name ?? `User #${record.actorId}`);

  const entity = formatStatusLabel(record.entityType);
  const reference = `${entity.toLowerCase()} #${record.entityId}`;

  // The last word of an action is not always a verb (for example "LOGIN"),
  // so the sentence only uses it when it is one we know
  if (!hasKnownAuditVerb(record.action)) {
    return {
      tone: "info",
      title: formatStatusLabel(record.action),
      description: `${actor} performed "${formatStatusLabel(record.action)}" on ${reference}.`,
    };
  }

  const verb = getAuditActionVerb(record.action).toLowerCase();

  return {
    tone: getAuditActionTone(record.action),
    title: `${entity} ${verb}`,
    description: `${actor} ${verb} ${reference}.`,
  };
};
