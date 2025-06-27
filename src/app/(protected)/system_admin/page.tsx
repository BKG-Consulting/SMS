import { SystemAdminPaymentsOverview } from "@/components/Charts/system-admin-payments-overview";
import { UsedDevices } from "@/components/Charts/used-devices";
import { SystemAdminWeeksProfit } from "@/components/Charts/system-admin-weeks-profit";
import { createTimeFrameExtractor } from "@/utils/timeframe-extractor";
import { Suspense } from "react";
import { OverviewCardsGroup } from "./_components/overview-cards";
import { RecentUsersCard } from "./_components/recent-users-card";
import { OverviewCardsSkeleton } from "./_components/overview-cards/skeleton";
import { RegionLabels } from "./_components/region-labels";
import { ErrorBoundary } from "./_components/error-boundary";

type PropsType = {
  searchParams: Promise<{
    selected_time_frame?: string;
  }>;
};

export default async function SystemAdminDashboard({ searchParams }: PropsType) {
  const { selected_time_frame } = await searchParams;
  const extractTimeFrame = createTimeFrameExtractor(selected_time_frame);

  return (
    <ErrorBoundary>
      <div className="mb-8">
        <Suspense fallback={<OverviewCardsSkeleton />}>
          <OverviewCardsGroup />
        </Suspense>
      </div>

      <div className="mt-4 grid grid-cols-12 gap-4 md:mt-6 md:gap-6 2xl:mt-9 2xl:gap-7.5">
        <SystemAdminPaymentsOverview
          className="col-span-12 xl:col-span-7"
          key={extractTimeFrame("system_admin_payments_overview")}
          timeFrame={extractTimeFrame("system_admin_payments_overview")?.split(":")[1]}
        />

        <SystemAdminWeeksProfit
          key={extractTimeFrame("system_admin_weeks_profit")}
          timeFrame={extractTimeFrame("system_admin_weeks_profit")?.split(":")[1]}
          className="col-span-12 xl:col-span-5"
        />

        {/* <UsedDevices
          className="col-span-12 xl:col-span-5"
          key={extractTimeFrame("used_devices")}
          timeFrame={extractTimeFrame("used_devices")?.split(":")[1]}
        /> */}

        <RegionLabels />

        <Suspense fallback={null}>
          <RecentUsersCard />
        </Suspense>
      </div>
    </ErrorBoundary>
  );
}
