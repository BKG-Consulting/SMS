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
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Auditor Dashboard
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-2">
          Comprehensive audit management and execution platform for ISO compliance
        </p>
      </div>

      {/* Overview Cards */}
      <div className="mb-8">
        <Suspense fallback={<OverviewCardsSkeleton />}>
          {/* Overview cards component will be added later */}
        </Suspense>
      </div>

      {/* Main Dashboard Content */}
      <Suspense fallback={<div>Loading dashboard...</div>}>
        <AuditorDashboardClient selectedTimeFrame={selected_time_frame || "This Month"} />
      </Suspense>
    </>
  );
}
