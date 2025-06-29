import { createTimeFrameExtractor } from "@/utils/timeframe-extractor";
import { Suspense } from "react";
import PlanningMeetingsClient from "./_components/PlanningMeetingsClient";
import { PlanningMeetingsSkeleton } from "./_components/skeleton";

type PropsType = {
  searchParams: Promise<{
    selected_time_frame?: string;
  }>;
};

export default async function PlanningMeetingsPage({ searchParams }: PropsType) {
  const { selected_time_frame } = await searchParams;
  const extractTimeFrame = createTimeFrameExtractor(selected_time_frame);

  return (
    <>
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Planning Meetings
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-2">
          Manage and participate in audit planning meetings
        </p>
      </div>

      <Suspense fallback={<PlanningMeetingsSkeleton />}>
        <PlanningMeetingsClient selectedTimeFrame={extractTimeFrame} />
      </Suspense>
    </>
  );
} 