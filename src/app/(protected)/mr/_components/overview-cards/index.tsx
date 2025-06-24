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
  const totalDocuments = data?.totalDocuments || { value: 0, growthRate: 0 };
  const documentsUnderReview = data?.documentsUnderReview || { value: 0, growthRate: 0 };
  const changeRequests = data?.changeRequests || { value: 0, growthRate: 0 };
  const pendingChangeRequests = data?.pendingChangeRequests || { value: 0, growthRate: 0 };

  return (
    <div className="grid gap-4 sm:grid-cols-2 sm:gap-6 xl:grid-cols-4 2xl:gap-7.5">
      <OverviewCard
        label="Total Audit Programs"
        data={{ ...totalAuditPrograms, value: compactFormat(totalAuditPrograms.value || 0) }}
        Icon={icons.Product}
        bgClass="bg-gradient-to-br from-purple-500 via-indigo-500 to-fuchsia-700"
      />
      <OverviewCard
        label="Active Programs"
        data={{ ...activeAuditPrograms, value: compactFormat(activeAuditPrograms.value || 0) }}
        Icon={icons.NewClients}
        bgClass="bg-gradient-to-br from-orange-400 via-pink-400 to-pink-600"
      />
      <OverviewCard
        label="Total Audits"
        data={{ ...totalAudits, value: compactFormat(totalAudits.value || 0) }}
        Icon={icons.Institution}
        bgClass="bg-gradient-to-br from-green-400 via-green-500 to-emerald-600"
      />
      <OverviewCard
        label="Completed Audits"
        data={{ ...completedAudits, value: compactFormat(completedAudits.value || 0) }}
        Icon={icons.Users}
        bgClass="bg-gradient-to-br from-blue-400 via-cyan-400 to-sky-600"
      />
      <OverviewCard
        label="Pending Audits"
        data={{ ...pendingAudits, value: compactFormat(pendingAudits.value || 0) }}
        Icon={icons.Product}
        bgClass="bg-gradient-to-br from-fuchsia-600 via-pink-500 to-red-400"
      />
      <OverviewCard
        label="Total Documents"
        data={{ ...totalDocuments, value: compactFormat(totalDocuments.value || 0) }}
        Icon={icons.NewClients}
        bgClass="bg-gradient-to-br from-yellow-400 via-orange-400 to-pink-500"
      />
      <OverviewCard
        label="Under Review"
        data={{ ...documentsUnderReview, value: compactFormat(documentsUnderReview.value || 0) }}
        Icon={icons.Institution}
        bgClass="bg-gradient-to-br from-cyan-400 via-blue-400 to-indigo-500"
      />
      <OverviewCard
        label="Change Requests"
        data={{ ...changeRequests, value: compactFormat(changeRequests.value || 0) }}
        Icon={icons.Users}
        bgClass="bg-gradient-to-br from-emerald-400 via-green-400 to-lime-500"
      />
    </div>
  );
}
