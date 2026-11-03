import { Input } from "@/shared/components/ui/Input";
import { Select } from "@/shared/components/ui/Select";
import { getLocalDate } from "@/shared/utils/date.utils";

import {
  SETTLEMENT_PAYMENT_OPTIONS,
  SETTLEMENT_SORT_BY_OPTIONS,
  SETTLEMENT_SORT_ORDER_OPTIONS,
  SETTLEMENT_STATUS_OPTIONS,
} from "../../configs/settlement.filters";

import type { SettlementFilterDraft } from "../../types/settlementFilter.types";

interface Props {
  draft: SettlementFilterDraft;
  error?: string | null;
  onChange: <K extends keyof SettlementFilterDraft>(
    key: K,
    value: SettlementFilterDraft[K],
  ) => void;
}

export const SettlementFilterFields = ({ draft, error, onChange }: Props) => {
  const today = getLocalDate();

  return (
    <div className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      <Select
        label="Status"
        options={[...SETTLEMENT_STATUS_OPTIONS]}
        value={draft.status}
        onChange={(event) => onChange("status", event.target.value)}
      />

      <Select
        label="Payment Method"
        options={[...SETTLEMENT_PAYMENT_OPTIONS]}
        value={draft.paymentMethod}
        onChange={(event) => onChange("paymentMethod", event.target.value)}
      />

      <Input
        label="Start Date"
        type="date"
        max={draft.endDate || today}
        value={draft.startDate}
        onChange={(event) => onChange("startDate", event.target.value)}
      />

      <Input
        label="End Date"
        type="date"
        min={draft.startDate || undefined}
        max={today}
        value={draft.endDate}
        error={error ?? undefined}
        onChange={(event) => onChange("endDate", event.target.value)}
      />

      <Select
        label="Sort By"
        options={[...SETTLEMENT_SORT_BY_OPTIONS]}
        value={draft.sortBy}
        onChange={(event) =>
          onChange(
            "sortBy",
            event.target.value as SettlementFilterDraft["sortBy"],
          )
        }
      />

      <Select
        label="Sort Order"
        options={[...SETTLEMENT_SORT_ORDER_OPTIONS]}
        value={draft.sortOrder}
        onChange={(event) =>
          onChange(
            "sortOrder",
            event.target.value as SettlementFilterDraft["sortOrder"],
          )
        }
      />
    </div>
  );
};
