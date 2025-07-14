import { BarChart3, FileText, CheckCircle, Users, Calendar, Target } from "lucide-react";
import { cn } from "@/lib/utils";

const cardData = [
  {
    key: "totalAuditPrograms",
    label: "Total Programs",
    Icon: BarChart3,
    accent: "from-[#00A79D]/10 to-[#00A79D]/5 dark:from-[#00A79D]/20 dark:to-[#00A79D]/10",
  },
  {
    key: "activeAuditPrograms",
    label: "Active Programs",
    Icon: Target,
    accent: "from-[#EF8201]/10 to-[#EF8201]/5 dark:from-[#EF8201]/20 dark:to-[#EF8201]/10",
  },
  {
    key: "totalAudits",
    label: "Total Audits",
    Icon: FileText,
    accent: "from-blue-100 to-blue-50 dark:from-blue-900/20 dark:to-blue-800/20",
  },
  {
    key: "completedAudits",
    label: "Completed Audits",
    Icon: CheckCircle,
    accent: "from-green-100 to-green-50 dark:from-green-900/20 dark:to-green-800/20",
  },
  {
    key: "pendingAudits",
    label: "Pending Audits",
    Icon: Calendar,
    accent: "from-slate-100 to-slate-50 dark:from-slate-800/20 dark:to-slate-700/20",
  },
];

export function OverviewCardsGroup({ data }: { data: any }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 sm:gap-6 xl:grid-cols-5 2xl:gap-7.5">
      {cardData.map(({ key, label, Icon, accent }) => {
        const value = data?.[key]?.value ?? 0;
        return (
          <div
            key={key}
            className={cn(
              "rounded-xl shadow-sm border border-slate-200/60 bg-gradient-to-br p-5 flex flex-col gap-2 min-h-[110px] justify-between transition-colors",
              accent
            )}
          >
            <div className="flex items-center gap-3">
              <div className={cn(
                "p-2 rounded-lg border border-transparent flex items-center justify-center",
                key === "totalAuditPrograms" ? "bg-[#00A79D]/20" :
                key === "activeAuditPrograms" ? "bg-[#EF8201]/20" :
                key === "completedAudits" ? "bg-green-500/10" :
                key === "pendingAudits" ? "bg-slate-400/10" :
                "bg-blue-500/10"
              )}>
                <Icon className={cn(
                  "h-5 w-5",
                  key === "totalAuditPrograms" ? "text-[#00A79D]" :
                  key === "activeAuditPrograms" ? "text-[#EF8201]" :
                  key === "completedAudits" ? "text-green-600" :
                  key === "pendingAudits" ? "text-slate-500" :
                  "text-blue-600"
                )} />
              </div>
              <span className="text-base font-medium text-slate-700 dark:text-slate-200">{label}</span>
            </div>
            <div className="text-3xl font-bold text-slate-900 dark:text-white mt-2">
              {value}
            </div>
          </div>
        );
      })}
    </div>
  );
}
