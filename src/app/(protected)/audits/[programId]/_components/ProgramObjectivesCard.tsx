import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Target } from "lucide-react";
import React from "react";

interface ProgramObjectivesCardProps {
  objectives: string;
}

export const ProgramObjectivesCard: React.FC<ProgramObjectivesCardProps> = ({ objectives }) => (
  <Card className="border border-slate-200/60 shadow-sm bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-xl">
    <CardHeader>
      <CardTitle className="flex items-center gap-2 text-slate-900 dark:text-slate-100">
        <Target className="h-5 w-5 text-[#00A79D]" />
        Program Objectives
      </CardTitle>
    </CardHeader>
    <CardContent>
      <div className="prose prose-sm max-w-none prose-slate dark:prose-invert">
        <div dangerouslySetInnerHTML={{ __html: objectives }} />
      </div>
    </CardContent>
  </Card>
); 