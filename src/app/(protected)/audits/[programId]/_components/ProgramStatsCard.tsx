import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import React from "react";

interface ProgramStatsCardProps {
  audits: any[];
}

export const ProgramStatsCard: React.FC<ProgramStatsCardProps> = ({ audits }) => (
  <Card className="border border-slate-200/60 shadow-sm bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-xl">
    <CardHeader>
      <CardTitle className="text-lg text-slate-900 dark:text-slate-100">Program Statistics</CardTitle>
    </CardHeader>
    <CardContent className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="text-center">
          <div className="text-2xl font-bold text-[#00A79D]">{audits.length}</div>
          <div className="text-sm text-slate-600 dark:text-slate-400">Total Audits</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-[#EF8201]">
            {audits.filter((a: any) => a.status === 'COMPLETED').length}
          </div>
          <div className="text-sm text-slate-600 dark:text-slate-400">Completed</div>
        </div>
      </div>
    </CardContent>
  </Card>
); 