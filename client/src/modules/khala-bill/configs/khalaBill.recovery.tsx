import { FileClock } from "lucide-react";
import { RecoveryItem } from "@/shared/components/ui/RecoveryItem";
import { PERMISSIONS } from "@/shared/constants/permissions";
import { ROUTES } from "@/shared/constants/routes";
import type { RecoveryEntry } from "@/shared/types/recovery.types";

const KhalaBillRecoveryItem = () => (
  <RecoveryItem
    title="Khala Bills"
    description="View deleted monthly Khala bills and restore them within the recovery window."
    icon={<FileClock size={20} />}
    to={`${ROUTES.KHALA_BILL}/deleted`}
  />
);

export const khalaBillRecovery: RecoveryEntry = {
  key: "khala-bill",
  permission: PERMISSIONS.KHALA_BILL_VIEW,
  Component: KhalaBillRecoveryItem,
};
