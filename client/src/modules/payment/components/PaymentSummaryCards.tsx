import { paymentSummaryCards } from "../configs/paymentSummary.config";
import { usePaymentSummary } from "../hooks/usePaymentSummary";
import type { IPayment } from "../types/payment.types";
import { Timeline, TimelineItem } from "@/shared/components/ui/Timeline";

interface Props {
  payments: IPayment[];
}

export const PaymentSummaryCards = ({ payments }: Props) => {
  const values = usePaymentSummary(payments);

  return (
    <div className="grid gap-4 md:grid-cols-2 border border-theme-border p-3 md:p-4 rounded-theme-md shadow-theme-md">
      {[paymentSummaryCards.slice(0, 3), paymentSummaryCards.slice(3)].map(
        (cards, index) => (
          <Timeline key={index} className="space-y-5">
            {cards.map((card) => (
              <TimelineItem key={card.key} tone={card.tone}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm font-medium text-theme-text-muted">
                    {card.title}
                  </p>

                  <p className="text-sm font-semibold text-theme-text">
                    {values.values[card.key]}
                  </p>
                </div>
              </TimelineItem>
            ))}
          </Timeline>
        ),
      )}
    </div>
  );
};
