import { matchPath } from "react-router-dom";
import { ROUTES } from "@/shared/constants/routes";

interface Props {
  pathname: string;
  onAddKhalaBill: () => void;
}

export const getKhalaBillPageConfig = ({ pathname, onAddKhalaBill }: Props) => {
  const config = {
    [ROUTES.KHALA_BILL]: {
      title: "Khala Bill Management",
      description: "Manage members' monthly Khala bills and payment records.",
      actionText: "Khala Bill",
      onAction: onAddKhalaBill,
    },
    [ROUTES.KHALA_BILL + "/deleted"]: {
      title: "Deleted Khala Bills",
      description: "View and restore previously deleted Khala bills.",
      actionText: "Khala Bill",
      onAction: onAddKhalaBill,
    },
    [ROUTES.KHALA_BILL + "/history"]: {
      title: "Khala Bill History",
      description: "View a member's Khala bill history.",
      actionText: "Khala Bill",
      onAction: onAddKhalaBill,
    },
  };

  const historyPath = ROUTES.KHALA_BILL + "/history";
  const configKey = matchPath(historyPath + "/:userId", pathname) ? historyPath : pathname;
  return config[configKey as keyof typeof config] ?? config[ROUTES.KHALA_BILL];
};
