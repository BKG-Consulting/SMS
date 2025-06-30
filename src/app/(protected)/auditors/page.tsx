import { createTimeFrameExtractor } from "@/utils/timeframe-extractor";
import { Suspense } from "react";
import AuditorDashboardClient from "./_components/AuditorDashboardClient";
import { OverviewCardsSkeleton } from "./_components/overview-cards/skeleton";

type PropsType = {
  searchParams: Promise<{
    selected_time_frame?: string;
  }>;
};

export default async function AuditorDashboard({ searchParams }: PropsType) {
  const { selected_time_frame } = await searchParams;
  const extractTimeFrame = createTimeFrameExtractor(selected_time_frame);

  return (
    <>
     
      <Suspense fallback={<div>Loading dashboard...</div>}>
        <AuditorDashboardClient selectedTimeFrame={selected_time_frame || "This Month"} />
      </Suspense>
    </>
  );
}
