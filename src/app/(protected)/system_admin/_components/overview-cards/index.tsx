import { compactFormat } from "@/lib/format-number";
import { getOverviewData } from "../../fetch";
import { OverviewCard } from "./card";
import * as icons from "./icons";

export async function OverviewCardsGroup() {
  const { totalUsers, activeUsers, totalDepartments, totalCampuses } = await getOverviewData();

  return (
    <div className="grid gap-4 sm:grid-cols-2 sm:gap-6 xl:grid-cols-4 2xl:gap-7.5">
      <OverviewCard
        label="Total Users"
        data={{
          ...totalUsers,
          value: compactFormat(totalUsers.value),
        }}
        Icon={icons.Users}
      />

      <OverviewCard
        label="Active Users"
        data={{
          ...activeUsers,
          value: compactFormat(activeUsers.value),
        }}
        Icon={icons.Institution}
      />

      <OverviewCard
        label="Total Departments"
        data={{
          ...totalDepartments,
          value: compactFormat(totalDepartments.value),
        }}
        Icon={icons.Product}
      />

      <OverviewCard
        label="Total Campuses"
        data={{
          ...totalCampuses,
          value: compactFormat(totalCampuses.value),
        }}
        Icon={icons.NewClients}
      />
    </div>
  );
}
