import { Suspense } from "react";
import AuditorDashboardClient from "./_components/AuditorDashboardClient";

export default function AuditorDashboard() {
  // Hardcode selectedTimeFrame for now, since it is not used for real filtering
  return (
    <Suspense fallback={<div>Loading dashboard...</div>}>
      <AuditorDashboardClient selectedTimeFrame="This Month" />
    </Suspense>
  );
}
