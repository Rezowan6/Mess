import {
  PaymentGateway,
  type PaymentGatewayType,
} from "../types/payment.types";
type FutureGateway = "NAGAD" | "ROCKET" | "STRIPE";

type GatewayOption = {
  key: PaymentGatewayType | FutureGateway;
  logoSrc: string;
  accentClassName: string;
  enabled: boolean;
};

export const gatewayOptions: GatewayOption[] = [
  {
    key: PaymentGateway.BKASH,
    logoSrc: "/payment-gateways/bkash.svg",
    accentClassName:
      "border-[#e2136e]/40 hover:border-[#e2136e] hover:bg-[#e2136e]/5",
    enabled: true,
  },
  {
    key: "NAGAD",
    logoSrc: "/payment-gateways/nagad.svg",
    accentClassName: "border-[#f58220]/30 bg-[#f58220]/5 opacity-70",
    enabled: false,
  },
  {
    key: "ROCKET",
    logoSrc: "/payment-gateways/rocket.svg",
    accentClassName: "border-[#7b2cbf]/30 bg-[#7b2cbf]/5 opacity-70",
    enabled: false,
  },
  {
    key: "STRIPE",
    logoSrc: "/payment-gateways/stripe.svg",
    accentClassName: "border-[#635bff]/30 bg-[#635bff]/5 opacity-70",
    enabled: false,
  },
];
