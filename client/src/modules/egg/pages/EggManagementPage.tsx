import { useState } from "react";

import { EggRateFormModal } from "@/modules/egg-rate/components/EggRateFormModal";
import { useEggRate } from "@/modules/egg-rate/hooks/useEggRate";
import { EggSummaryTable } from "../components/EggSummaryTable";

export const EggManagementPage = () => {
  const { data, isPending } = useEggRate();

  const [isDismissed, setIsDismissed] = useState(false);

  const eggRate = data?.data;

  const isOpen = !isPending && !eggRate && !isDismissed;

  return (
    <>
      <EggSummaryTable />

      <EggRateFormModal
        isOpen={isOpen}
        onClose={() => setIsDismissed(true)}
        eggRate={eggRate}
      />
    </>
  );
};
