import { EmptyState } from "@/shared/components/feedback/EmptyState";
import { ErrorState } from "@/shared/components/feedback/ErrorState";
import { MyProfileFinancialSummary } from "../components/MyProfileFinancialSummary";
import { MyProfileMealBreakdown } from "../components/MyProfileMealBreakdown";
import { MyProfileRecentDeposits } from "../components/MyProfileRecentDeposits";
import { MyProfileOverviewSkeleton } from "../components/skeleton/MyProfileOverviewSkeleton";
import { MY_PROFILE_MESSAGES } from "../configs/myProfile.messages";
import { useMyProfile } from "../hooks/useMyProfile";
import { MyProfileSettlementAction } from "../components/MyProfileSettlementAction";

export const MyProfileOverviewPage = () => {
  const { data, isPending, isError, refetch } = useMyProfile();

  const profile = data?.data;

  if (isPending) {
    return <MyProfileOverviewSkeleton />;
  }

  // Show the error only when there is no cached data to display
  if (isError && !data) {
    const { title, description } = MY_PROFILE_MESSAGES.error;
    return (
      <ErrorState
        title={title}
        description={description}
        onRetry={() => refetch()}
      />
    );
  }

  if (!profile) {
    const { title, description } = MY_PROFILE_MESSAGES.empty;

    return <EmptyState title={title} description={description} />;
  }

  console.log(profile);

  return (
    <div className="space-y-6">
      <MyProfileFinancialSummary summary={profile.summary} />

      <MyProfileSettlementAction
        memberId={profile.member.id}
        summary={profile.summary}
        settlement={profile.settlement}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <MyProfileMealBreakdown summary={profile.mealSummary} />

        <MyProfileRecentDeposits deposits={profile.deposits} />
      </div>
    </div>
  );
};
