import PlanningMeetingsPageClient from "./_components/PlanningMeetingsPageClient";

export default function PlanningMeetingsPage({ searchParams }: { searchParams: { selected_time_frame?: string } }) {
  return <PlanningMeetingsPageClient searchParams={searchParams} />;
} 