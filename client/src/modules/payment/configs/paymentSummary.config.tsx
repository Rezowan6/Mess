export const paymentSummaryCards = [
  { title: "Total Payments", key: "totalPayments", tone: "info" },
  { title: "Successful Payments", key: "successfulPayments", tone: "success" },
  { title: "Pending Payments", key: "pendingPayments", tone: "warning" },
  { title: "Total Paid", key: "totalAmount", tone: "primary" },
  { title: "Failed Payments", key: "failedPayments", tone: "danger" },
] as const;
