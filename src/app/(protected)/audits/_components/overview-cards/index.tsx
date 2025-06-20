import { compactFormat } from "@/lib/format-number";
import { OverviewCard } from "./card";
import * as icons from "./icons";

export function OverviewCardsGroup({ data }: { data: any }) {
  const { total, pending, approved, active, upcoming } = data;

  return (
    <div className="grid gap-4 sm:grid-cols-2 sm:gap-6 xl:grid-cols-5 2xl:gap-7.5">
      <OverviewCard
        label="Total Programs"
        data={{ ...total, value: compactFormat(total.value) }}
        Icon={icons.Product}
      />
      <OverviewCard
        label="Pending Approval"
        data={{ ...pending, value: compactFormat(pending.value) }}
        Icon={icons.NewClients}
      />
      <OverviewCard
        label="Approved"
        data={{ ...approved, value: compactFormat(approved.value) }}
        Icon={icons.Institution}
      />
      <OverviewCard
        label="Active Programs"
        data={{ ...active, value: compactFormat(active.value) }}
        Icon={icons.Users}
      />
      <OverviewCard
        label="Upcoming Programs"
        data={{ ...upcoming, value: compactFormat(upcoming.value) }}
        Icon={icons.Users}
      />
    </div>
  );
}
