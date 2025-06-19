import { compactFormat } from "@/lib/format-number";
import { OverviewCard } from "./card";
import * as icons from "./icons";

export function OverviewCardsGroup({ data }: { data: any }) {
  const { total, pending, approved, obsolete } = data;

  return (
    <div className="grid gap-4 sm:grid-cols-2 sm:gap-6 xl:grid-cols-4 2xl:gap-7.5">
      <OverviewCard
        label="Total Documents"
        data={{ ...total, value: compactFormat(total.value) }}
        Icon={icons.Product}
      />
      <OverviewCard
        label="Pending Review"
        data={{ ...pending, value: compactFormat(pending.value) }}
        Icon={icons.NewClients}
      />
      <OverviewCard
        label="Approved"
        data={{ ...approved, value: compactFormat(approved.value) }}
        Icon={icons.Institution}
      />
      <OverviewCard
        label="Obsolete"
        data={{ ...obsolete, value: compactFormat(obsolete.value) }}
        Icon={icons.Users}
      />
    </div>
  );
}
