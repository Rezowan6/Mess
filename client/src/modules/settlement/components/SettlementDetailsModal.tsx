import { Modal } from "@/shared/components/ui/Modal";
import { formatCurrency } from "@/shared/utils/currency";
import { formatDateTime } from "@/shared/utils/time";
import { formatStatusLabel } from "@/shared/utils/status.utils";

import type { ISettlement } from "../types/settlement.types";

interface Props {
  settlement: ISettlement | null;
  onClose: () => void;
}

export const SettlementDetailsModal = ({ settlement, onClose }: Props) => {
  if (!settlement) return null;

  console.log(settlement);

  const details = [
    {
      label: "Member",
      value: settlement.member?.name ?? `#${settlement.memberId}`,
    },
    {
      label: "Payer",
      value: settlement.payer?.name ?? `#${settlement.payerId}`,
    },
    {
      label: "Payee",
      value: settlement.payee?.name ?? `#${settlement.payeeId}`,
    },
    {
      label: "Amount",
      value: formatCurrency(Number(settlement.amount), settlement.currency),
    },
    { label: "Payment Method", value: settlement.paymentMethod },
    { label: "Status", value: formatStatusLabel(settlement.status) },
    { label: "Created", value: formatDateTime(settlement.createdAt) },
    {
      label: "Transaction Reference",
      value: settlement.transactionReference || "—",
    },
  ];

  return (
    <Modal
      isOpen={Boolean(settlement)}
      onClose={onClose}
      title={`Settlement #${settlement.id}`}
      size="lg"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {details.map((item) => (
          <div key={item.label}>
            <p className="text-xs text-theme-text-muted">{item.label}</p>
            <p className="mt-1 wrap-break-word text-sm font-semibold text-theme-text">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-5">
        <p className="mb-2 text-xs text-theme-text-muted">Note</p>
        <p className="rounded-theme-md bg-theme-surface p-3 text-sm text-theme-text">
          {settlement.note || "No note provided."}
        </p>
      </div>

      {Object.keys(settlement.calculationSnapshot ?? {}).length > 0 && (
        <div className="mt-5">
          <p className="mb-2 text-xs text-theme-text-muted">
            Calculation Snapshot
          </p>

          <pre className="max-h-64 overflow-auto rounded-theme-md bg-theme-surface p-3 text-xs text-theme-text">
            {JSON.stringify(settlement.calculationSnapshot, null, 2)}
          </pre>
        </div>
      )}
    </Modal>
  );
};
