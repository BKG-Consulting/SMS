import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import React from "react";

interface ProgramInfoCardProps {
  program: {
    title?: string;
    description?: string;
    createdBy?: { firstName?: string; lastName?: string; email?: string };
    createdAt?: string;
    [key: string]: any;
  };
}

export const ProgramInfoCard: React.FC<ProgramInfoCardProps> = ({ program }) => (
  <Card className="border border-slate-200/60 shadow-sm bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-xl">
    <CardHeader>
      <CardTitle className="text-slate-900 dark:text-slate-100">Program Info</CardTitle>
    </CardHeader>
    <CardContent className="space-y-3">
      <div>
        <span className="font-semibold text-slate-700 dark:text-slate-300">Title:</span> 
        <span className="text-slate-600 dark:text-slate-400 ml-1">{program.title || "-"}</span>
      </div>
      {program.description && (
        <div>
          <span className="font-semibold text-slate-700 dark:text-slate-300">Description:</span> 
          <span className="text-slate-600 dark:text-slate-400 ml-1">{program.description}</span>
        </div>
      )}
      <div>
        <span className="font-semibold text-slate-700 dark:text-slate-300">Created By:</span> 
        <span className="text-slate-600 dark:text-slate-400 ml-1">{program.createdBy?.firstName} {program.createdBy?.lastName} ({program.createdBy?.email})</span>
      </div>
      <div>
        <span className="font-semibold text-slate-700 dark:text-slate-300">Created At:</span> 
        <span className="text-slate-600 dark:text-slate-400 ml-1">{program.createdAt ? new Date(program.createdAt).toLocaleString() : "-"}</span>
      </div>
    </CardContent>
  </Card>
); 