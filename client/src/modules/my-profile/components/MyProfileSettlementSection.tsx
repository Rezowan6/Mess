import { useMealSessionStatus } from "@/shared/hooks/useMealSessionStatus";

import type { IMyProfile } from "../types/myProfile.types";
import { MyProfileSettlementContent } from "./settlement/MyProfileSettlementContent";

interface Props {
  profile: IMyProfile;
}

// Settlement actions exist only after the meal session is closed.
// The gate is a separate component, so the hooks of the content never run
// a different number of times between renders.
export const MyProfileSettlementSection = ({ profile }: Props) => {
  const { isClosed, isLoading, isStatusKnown } = useMealSessionStatus();

  if (isLoading || !isStatusKnown || !isClosed) {
    return null;
  }

  return <MyProfileSettlementContent profile={profile} />;
};
