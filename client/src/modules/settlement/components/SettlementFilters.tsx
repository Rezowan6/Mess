import { ChevronDown, RotateCcw, SlidersHorizontal, X } from "lucide-react";
import { useId, useMemo, useState, type FormEvent } from "react";

import { Badge } from "@/shared/components/ui/Badge";
import { Button } from "@/shared/components/ui/Button";
import { cn } from "@/shared/utils/cn";
import { formatStatusLabel } from "@/shared/utils/status.utils";

import { DEFAULT_SETTLEMENT_FILTERS } from "../configs/settlement.filters";
import type {
  SettlementFilterDraft,
  SettlementFilterValues,
} from "../types/settlementFilter.types";
import {
  countSettlementFilters,
  fromSettlementDraft,
  toSettlementDraft,
  validateSettlementDraft,
} from "../utils/settlement.filters";

import { SettlementFilterFields } from "./filters/SettlementFilterFields";

interface Props {
  filters: SettlementFilterValues;
  onApply: (filters: SettlementFilterValues) => void;
  onReset: () => void;
}

export const SettlementFilters = ({ filters, onApply, onReset }: Props) => {
  const panelId = useId();

  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState<SettlementFilterDraft>(() =>
    toSettlementDraft(filters),
  );

  const [syncedFilters, setSyncedFilters] = useState(filters);

  // Keep the draft synchronized when parent filters change.
  if (syncedFilters !== filters) {
    setSyncedFilters(filters);
    setDraft(toSettlementDraft(filters));
  }

  const error = useMemo(() => validateSettlementDraft(draft), [draft]);

  const activeCount = countSettlementFilters(filters);

  const isDirty =
    JSON.stringify(draft) !== JSON.stringify(toSettlementDraft(filters));

  const handleChange = <K extends keyof SettlementFilterDraft>(
    key: K,
    value: SettlementFilterDraft[K],
  ) => {
    setDraft((current) => ({
      ...current,
      [key]: value,
    }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (error) return;

    onApply(fromSettlementDraft(draft));
    setIsOpen(false);
  };

  const handleReset = () => {
    setDraft(toSettlementDraft(DEFAULT_SETTLEMENT_FILTERS));
    onReset();
    setIsOpen(false);
  };

  const chips = [
    filters.status && {
      key: "status",
      label: "Status",
      value: formatStatusLabel(filters.status),
    },
    filters.paymentMethod && {
      key: "paymentMethod",
      label: "Method",
      value: filters.paymentMethod,
    },
    filters.startDate && {
      key: "startDate",
      label: "From",
      value: filters.startDate,
    },
    filters.endDate && {
      key: "endDate",
      label: "To",
      value: filters.endDate,
    },
  ].filter(Boolean) as {
    key: keyof SettlementFilterValues;
    label: string;
    value: string;
  }[];

  const removeChip = (key: keyof SettlementFilterValues) => {
    const next = { ...filters };

    delete next[key];

    onApply(next);
  };

  return (
    <section className="rounded-theme-lg border border-theme-border bg-theme-surface">
      <div className="flex items-center gap-2 p-3 lg:hidden">
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={panelId}
          onClick={() => setIsOpen((current) => !current)}
          className="flex h-10 flex-1 items-center justify-between rounded-theme-md border border-theme-border px-3 text-sm font-medium text-theme-text"
        >
          <span className="flex items-center gap-2">
            <SlidersHorizontal size={16} />
            Filters
            {activeCount > 0 && (
              <Badge variant="primary" size="sm">
                {activeCount}
              </Badge>
            )}
          </span>

          <ChevronDown
            size={16}
            className={cn("transition-transform", isOpen && "rotate-180")}
          />
        </button>

        {activeCount > 0 && (
          <Button variant="ghost" onClick={handleReset}>
            Reset
          </Button>
        )}
      </div>

      {chips.length > 0 && (
        <div className="flex flex-wrap gap-2 px-3 pb-3">
          {chips.map((chip) => (
            <Badge key={chip.key} variant="soft-info" size="sm">
              <span className="flex items-center gap-1">
                {chip.label}: {chip.value}
                <button
                  type="button"
                  aria-label={`Remove ${chip.label} filter`}
                  onClick={() => removeChip(chip.key)}
                >
                  <X size={12} />
                </button>
              </span>
            </Badge>
          ))}
        </div>
      )}

      <form
        id={panelId}
        onSubmit={handleSubmit}
        className={cn(isOpen ? "block" : "hidden", "lg:block")}
      >
        <SettlementFilterFields
          draft={draft}
          error={error}
          onChange={handleChange}
        />

        <div className="flex justify-end gap-2 border-t border-theme-border p-3">
          <Button
            type="button"
            variant="outline"
            leftIcon={<RotateCcw size={16} />}
            disabled={activeCount === 0 && !isDirty}
            onClick={handleReset}
          >
            Reset
          </Button>

          <Button type="submit" disabled={!isDirty || Boolean(error)}>
            Apply Filters
          </Button>
        </div>
      </form>
    </section>
  );
};
