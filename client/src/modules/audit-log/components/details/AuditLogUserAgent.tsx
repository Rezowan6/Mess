import { Monitor, Smartphone } from "lucide-react";
import { useMemo } from "react";

import { parseUserAgent } from "../../utils/auditLog.userAgent";

interface Props {
  userAgent: string | null | undefined;
}

export const AuditLogUserAgent = ({ userAgent }: Props) => {
  const parsed = useMemo(() => parseUserAgent(userAgent), [userAgent]);

  if (!userAgent) {
    return <p className="text-sm text-theme-text-muted">Not available</p>;
  }

  const Icon = parsed?.isMobile ? Smartphone : Monitor;

  return (
    <div className="space-y-2 rounded-theme-lg border border-theme-border bg-theme-surface p-4">
      {parsed && (
        <p className="flex items-center gap-2 text-sm font-medium text-theme-text">
          <Icon
            size={16}
            className="text-theme-text-muted"
            aria-hidden="true"
          />
          {parsed.label}
        </p>
      )}

      <p className="break-all text-xs leading-5 text-theme-text-muted">
        {userAgent}
      </p>
    </div>
  );
};
