import { Hash } from "lucide-react";

import { CopyBadge } from "@/shared/components/ui/CopyBadge";
import { getPaymentMethodLabel } from "@/shared/constants/paymentMethod";
import { DetailRow } from "@/shared/data-display/DetailRow";
import { formatDateTime } from "@/shared/utils/time";

import type { ISettlement } from "../../types/settlement.types";

interface Props {
  settlement: ISettlement;
}

const Empty = () => <span className="text-theme-text-muted">—</span>;

export const SettlementPaymentInfo = ({ settlement }: Props) => (
  <div className="space-y-3">
    <dl className="grid gap-3 sm:grid-cols-2">
      <DetailRow label="Payment method">
        {getPaymentMethodLabel(settlement.paymentMethod)}
      </DetailRow>

      <DetailRow label="Transaction reference">
        {settlement.transactionReference ? (
          <CopyBadge
            value={settlement.transactionReference}
            label="Copy transaction reference"
            leftIcon={<Hash />}
          >
            {settlement.transactionReference}
          </CopyBadge>
        ) : (
          <Empty />
        )}
      </DetailRow>

      <DetailRow label="Paid at">
        {settlement.paidAt ? formatDateTime(settlement.paidAt) : <Empty />}
      </DetailRow>

      {settlement.paymentProviderSnapshot && (
        <DetailRow label="Payment provider">
          {settlement.paymentProviderSnapshot}
        </DetailRow>
      )}

      {settlement.accountLast4 && (
        <DetailRow label="Account ending">
          **** {settlement.accountLast4}
        </DetailRow>
      )}

      <DetailRow label="Last updated">
        {formatDateTime(settlement.updatedAt)}
      </DetailRow>
    </dl>

    <div className="rounded-theme-md border border-theme-border bg-theme-surface p-3.5">
      <p className="text-xs font-medium text-theme-text-muted">Note</p>

      <p className="mt-1.5 wrap-break-word text-sm text-theme-text">
        {settlement.note || "No note provided."}
      </p>
    </div>
  </div>
);
