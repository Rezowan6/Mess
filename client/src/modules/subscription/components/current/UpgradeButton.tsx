import { ArrowUpRight } from "lucide-react";

import { Button } from "@/shared/components/ui/Button";
import { PERMISSIONS } from "@/shared/constants/permissions";
import { ROUTES } from "@/shared/constants/routes";
import { Link } from "react-router-dom";

interface Props {
  label?: string;
}
export const UpgradeButton = ({ label = "Choose a Plan" }: Props) => {
  return (
    <Link to={`${ROUTES.SUBSCRIPTION}/upgrade`}>
      <Button
        fullWidth
        variant="premium"
        leftIcon={<ArrowUpRight size={18} />}
        permission={PERMISSIONS.SUBSCRIPTION_CREATE}
      >
        {label}
      </Button>
    </Link>
  );
};
