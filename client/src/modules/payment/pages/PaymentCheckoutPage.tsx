// src/modules/payment/pages/PaymentCheckoutPage.tsx

import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import { ManagementPage } from "@/shared/components/layout/pages/ManagementPage";
import { BackButton } from "@/shared/components/ui/BackButton";

import { PaymentCheckoutHandler } from "../components/PaymentCheckoutHandler";
import { ROUTES } from "@/shared/constants/routes";
import { PaymentGateway } from "../types/payment.types";

interface PaymentCheckoutState {
  redirectUrl?: string;
  paymentId?: number;
  gateway?: string;
}

export const PaymentCheckoutPage = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const state = location.state as PaymentCheckoutState | null;
  const redirectUrl = state?.redirectUrl;

  const paymentId = state?.paymentId;
  const gateway = state?.gateway;

  const gatewayLabel =
    gateway === PaymentGateway.BKASH ? "bKash" : "secure payment gateway";

  useEffect(() => {
    if (!redirectUrl) {
      navigate(ROUTES.PAYMENT, { replace: true });
    }
  }, [redirectUrl, navigate]);

  if (!redirectUrl) {
    return null;
  }

  return (
    <ManagementPage
      title={`${gatewayLabel} Checkout`}
      description={`Redirecting you to the secure ${gatewayLabel} payment gateway...`}
      footer={<BackButton />}
    >
      <div className="flex min-h-50 items-center justify-center">
        <div className="w-full max-w-md rounded-2xl border border-theme-border bg-theme-card p-6 text-center shadow-theme-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-theme-brand/10">
            <span className="loading loading-spinner loading-md text-theme-brand" />
          </div>

          <h2 className="mt-5 text-lg font-semibold text-theme-text">
            Redirecting to {gatewayLabel}
          </h2>

          <p className="mt-2 text-sm text-theme-text-muted">
            Please wait while we securely open the payment checkout.
          </p>

          {paymentId ? (
            <p className="mt-4 text-xs text-theme-text-muted">
              Payment reference:{" "}
              <span className="font-semibold text-theme-text">
                #{paymentId}
              </span>
            </p>
          ) : null}

          <p className="mt-4 text-xs text-theme-text-muted">
            Do not close this page until the checkout opens.
          </p>
        </div>
      </div>

      <PaymentCheckoutHandler redirectUrl={redirectUrl} />
    </ManagementPage>
  );
};
