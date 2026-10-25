export const KHALA_BILL_MESSAGES = {
  title: "Khala Bill",
  description: "Manage monthly Khala bills and payment records.",
  empty: {
    title: "No Khala Bills Found",
    description: "There are no Khala bills recorded for this month.",
  },
  error: {
    title: "Failed to Load Khala Bills",
    description: "Unable to fetch Khala bills. Please try again.",
  },
  memberNotFound: {
    title: "No Khala Bill History Found",
    description: "This member has no Khala bill records for this year.",
  },
  deleted: {
    empty: {
      title: "No Deleted Khala Bills",
      description: "Deleted Khala bills will appear here when available.",
    },
    error: {
      title: "Failed to Load Deleted Khala Bills",
      description: "Unable to load deleted Khala bills. Please try again.",
    },
    restore: {
      title: "Restore Khala Bill",
      description: "Are you sure you want to restore this Khala bill? It will return to the active list.",
      confirmText: "Restore",
    },
  },
} as const;
