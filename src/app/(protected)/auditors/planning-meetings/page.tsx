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

  return (
    <>
      <Suspense fallback={<PlanningMeetingsSkeleton />}>
        <PlanningMeetingsClient selectedTimeFrame={selected_time_frame || "This Month"} />
      </Suspense>
    </>
  );
} 