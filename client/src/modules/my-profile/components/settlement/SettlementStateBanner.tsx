import { Button } from "@/shared/components/ui/Button";

import type { ProfileSettlementModal } from "../../configs/myProfile.settlement.config";
import type { SettlementBannerConfig } from "../../configs/myProfile.settlementBanner";
import { SettlementBanner } from "./SettlementBanner";

interface Props {
  config: SettlementBannerConfig;
  onAction: (modal: ProfileSettlementModal) => void;
}

export const SettlementStateBanner = ({ config, onAction }: Props) => {
  const { icon: Icon, action } = config;

  return (
    <SettlementBanner
      tone={config.tone}
      icon={<Icon />}
      title={config.title}
      description={config.description}
      status={config.status}
      action={
        action && (
          <Button
            type="button"
            variant={action.variant}
            disabled={action.disabled}
            onClick={() => onAction(action.modal)}
          >
            {action.label}
          </Button>
        )
      }
    />
  );
};
