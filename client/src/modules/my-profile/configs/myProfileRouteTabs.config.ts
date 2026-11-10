import { ROUTES } from "@/shared/constants/routes";

export const myProfileRouteTabs = [
  {
    key: "overview",
    label: "Overview",
    path: `${ROUTES.MY_PROFILE}`,
  },
  {
    key: "meals",
    label: "Meals",
    path: `${ROUTES.MY_PROFILE}/meal-history`,
  },
  {
    key: "deposit",
    label: "Deposits",
    path: `${ROUTES.MY_PROFILE}/deposit-history`,
  },
  {
    key: "egg",
    label: "Egg",
    path: `${ROUTES.MY_PROFILE}/eggs-history`,
  },
  {
    key: "current-bill",
    label: "Current-bill",
    path: `${ROUTES.MY_PROFILE}/current-bill-history`,
  },
  {
    key: "khala-bill",
    label: "Khala-bill",
    path: `${ROUTES.MY_PROFILE}/khala-bill-history`,
  },
] as const;
