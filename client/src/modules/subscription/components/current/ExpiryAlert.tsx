import { CreditCard, AlertTriangle, XCircle } from "lucide-react";
import type { IPayment } from "@/modules/payment/types/payment.types";
import type { ISubscription } from "../../types/subscription.types";
import {
  getRemainingSubscriptionDays,
  normalizeSubscriptionStatus,
} from "../../utils/subscription.utils";
import { Button } from "@/shared/components/ui/Button";

interface Props {
  subscription: ISubscription;
  failedPayment?: IPayment;
  onRenew?: () => void;
  renewing?: boolean;
}

export const ExpiryAlert = ({
  subscription,
  failedPayment,
  onRenew,
  renewing = false,
}: Props) => {
  const status = normalizeSubscriptionStatus(subscription.status);

  const remainingDays = getRemainingSubscriptionDays(subscription);

  if (failedPayment) {
    return (
      <div className="rounded-theme-xl border border-theme-danger/30 bg-theme-danger/10 p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
          <XCircle size={22} className="mt-1 shrink-0 text-theme-danger" />

          <div>
            <h4 className="font-semibold">Payment Failed</h4>

            <p className="mt-1 text-sm text-theme-text-muted">
              {failedPayment.failureReason ||
                "Your latest payment could not be completed."}
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (status === "pending") {
    return (
      <div className="rounded-theme-xl border border-theme-warning/30 bg-theme-warning/10 p-5">
        <div className="flex items-start gap-3">
          <CreditCard size={22} className="mt-1 shrink-0 text-theme-warning" />

          <div>
            <h4 className="font-semibold">Payment Required</h4>

            <p className="mt-1 text-sm text-theme-text-muted">
              Complete the pending bKash payment to activate this subscription.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (status === "expired") {
    return (
      <div className="rounded-theme-xl border border-theme-danger/30 bg-theme-danger/10 p-5">
        <div className="flex items-start gap-3">
          <AlertTriangle size={22} className="mt-1 shrink-0 text-theme-danger" />

          <div>
            <h4 className="font-semibold">Subscription Expired</h4>

            <p className="mt-1 text-sm text-theme-text-muted">
              Renew your subscription or choose a new plan to restore access.
            </p>
          </div>

          {onRenew && (
            <Button
              type="button"
              variant="premium"
              className="w-full sm:mt-0 sm:w-auto sm:shrink-0"
              onClick={onRenew}
              loading={renewing}
              loadingText="Preparing payment..."
            >
              Renew with bKash
            </Button>
          )}
        </div>
      </div>
    );
  }

  if (status === "cancelled") {
    return (
      <div className="rounded-theme-xl border border-theme-border bg-theme-surface p-5">
        <div className="flex items-start gap-3">
          <AlertTriangle
            size={22}
            className="mt-1 shrink-0 text-theme-text-muted"
          />

          <div>
            <h4 className="font-semibold">Subscription Cancelled</h4>

            <p className="mt-1 text-sm text-theme-text-muted">
              Start a new subscription whenever you are ready.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (status === "active" && remainingDays !== null && remainingDays <= 7) {
    return (
      <div className="rounded-theme-xl border border-theme-warning/30 bg-theme-warning/10 p-5">
        <div className="flex items-start gap-3">
          <AlertTriangle
            size={22}
            className="mt-1 shrink-0 text-theme-warning"
          />

          <div>
            <h4 className="font-semibold">Subscription Expiring Soon</h4>

            <p className="mt-1 text-sm text-theme-text-muted">
              Your subscription expires in {remainingDays} days. Renew before
              expiry to avoid interruption.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return null;
};
