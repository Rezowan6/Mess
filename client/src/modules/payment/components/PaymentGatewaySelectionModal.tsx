import { ShieldCheck } from "lucide-react";

import type { IPlan } from "@/modules/plan/types/plan.types";
import {
  PaymentGateway,
  type PaymentGatewayType,
} from "../types/payment.types";

import { Button } from "@/shared/components/ui/Button";
import { Modal } from "@/shared/components/ui/Modal";
import { gatewayOptions } from "../configs/paymentGatewayOptions.config";
import { Badge } from "@/shared/components/ui/Badge";

interface Props {
  isOpen: boolean;
  plan: IPlan;
  isSubmitting: boolean;
  selectedGateway: PaymentGatewayType | null;
  onClose: () => void;
  onSelect: (gateway: PaymentGatewayType) => void | Promise<void>;
}

export const PaymentGatewaySelectionModal = ({
  isOpen,
  plan,
  isSubmitting,
  selectedGateway,
  onClose,
  onSelect,
}: Props) => {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Choose Payment Method">
      <div className="space-y-6">
        <div className="rounded-2xl border border-theme-info bg-theme-surface p-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium tracking-wide text-theme-text-muted">
                Selected plan
              </p>

              <h4 className="mt-1 text-lg font-semibold text-theme-brand">
                {plan.name}
              </h4>

              {plan.description ? (
                <p className="mt-1 text-sm text-theme-text-muted">
                  {plan.description}
                </p>
              ) : null}
            </div>

            <div className="text-right">
              <p className="text-xs text-theme-text-muted">Amount</p>
              <p className="mt-1 text-lg font-bold text-theme-brand">
                {plan.currency} {plan.monthlyPrice}
              </p>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2 text-xs text-theme-text-muted">
            <ShieldCheck className="h-4 w-4 text-theme-success" />
            <span>Your payment will be verified securely by the backend.</span>
          </div>
        </div>

        <div>
          <div className="mb-3">
            <h4 className="font-semibold text-theme-text">
              Select a payment method
            </h4>

            <p className="mt-1 text-sm text-theme-text-muted">
              Choose one of the available payment gateways to continue.
            </p>
          </div>

          <div
            className="grid gap-3 sm:grid-cols-2"
            role="radiogroup"
            aria-label="Payment methods"
          >
            {gatewayOptions.map((option) => {
              const isSelected = selectedGateway === option.key;
              const isDisabled = !option.enabled || isSubmitting;

              return (
                <button
                  key={option.key}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  aria-disabled={isDisabled}
                  disabled={isDisabled}
                  onClick={() => {
                    if (option.enabled) {
                      void onSelect(option.key as PaymentGatewayType);
                    }
                  }}
                  className={[
                    "flex min-h-24 items-center gap-4 rounded-2xl border border-theme-brand p-4 text-left transition-all",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-theme-brand",
                    "disabled:cursor-not-allowed",
                    option.accentClassName,
                    isSelected
                      ? "border-theme-brand bg-theme-brand/10 shadow-theme-brand"
                      : "bg-theme-card",
                  ].join(" ")}
                >
                  {/* img */}
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/40 bg-white p-2 shadow-sm">
                    <img
                      src={option.logoSrc}
                      alt={`${option.key} logo`}
                      className="max-h-full max-w-full object-contain"
                    />
                  </span>

                  {/* badge */}
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      {option.enabled ? (
                        <>
                          <Badge size="xs" variant="soft-success">
                            Available
                          </Badge>
                        </>
                      ) : (
                        <Badge size="xs" variant="soft-error">
                          Coming soon
                        </Badge>
                      )}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="error"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>

          <Button
            type="button"
            variant="pay"
            loading={isSubmitting}
            loadingText="Starting payment..."
            disabled={!selectedGateway || isSubmitting}
            onClick={() => {
              if (selectedGateway) {
                void onSelect(selectedGateway);
              }
            }}
          >
            Continue with{" "}
            {selectedGateway === PaymentGateway.BKASH ? "bKash" : "Payment"}
          </Button>
        </div>
      </div>
    </Modal>
  );
};
