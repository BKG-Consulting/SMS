import { compactFormat } from "@/lib/format-number";
import { OverviewCard } from "./card";
import * as icons from "./icons";

export function OverviewCardsGroup({ data }: { data: any }) {
  // Extract data with proper defaults and null checks
  const totalAuditPrograms = data?.totalAuditPrograms || { value: 0, growthRate: 0 };
  const activeAuditPrograms = data?.activeAuditPrograms || { value: 0, growthRate: 0 };
  const totalAudits = data?.totalAudits || { value: 0, growthRate: 0 };
  const completedAudits = data?.completedAudits || { value: 0, growthRate: 0 };
  const pendingAudits = data?.pendingAudits || { value: 0, growthRate: 0 };

  return (
    <div className="grid gap-4 sm:grid-cols-2 sm:gap-6 xl:grid-cols-5 2xl:gap-7.5">
      <OverviewCard
        label="Total Programs"
        data={{ ...totalAuditPrograms, value: compactFormat(totalAuditPrograms.value || 0) }}
        Icon={icons.Product}
      />
      <OverviewCard
        label="Active Programs"
        data={{ ...activeAuditPrograms, value: compactFormat(activeAuditPrograms.value || 0) }}
        Icon={icons.NewClients}
      />
      <OverviewCard
        label="Total Audits"
        data={{ ...totalAudits, value: compactFormat(totalAudits.value || 0) }}
        Icon={icons.Institution}
      />
      <OverviewCard
        label="Completed Audits"
        data={{ ...completedAudits, value: compactFormat(completedAudits.value || 0) }}
        Icon={icons.Users}
      />
      <OverviewCard
        label="Pending Audits"
        data={{ ...pendingAudits, value: compactFormat(pendingAudits.value || 0) }}
        Icon={icons.Users}
      />
    </div>
  );
}
