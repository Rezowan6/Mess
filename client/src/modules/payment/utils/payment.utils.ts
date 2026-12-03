import type { IPayment } from "../types/payment.types";

export const getLatestFailedPayment = (
  payments: IPayment[],
): IPayment | undefined => {
  return [...payments]
    .filter((payment) => payment.status.toLowerCase() === "failed")
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )[0];
};

export const getLatestPendingPayment = (
  payments: IPayment[],
): IPayment | undefined => {
  return [...payments]
    .filter(
      (payment) =>
        payment.status.toLowerCase() === "pending" ||
        payment.status.toLowerCase() === "processing",
    )
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )[0];
};
