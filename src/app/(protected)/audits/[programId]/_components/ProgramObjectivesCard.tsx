import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Target } from "lucide-react";
import React from "react";

interface ProgramObjectivesCardProps {
  objectives: string;
}

export const ProgramObjectivesCard: React.FC<ProgramObjectivesCardProps> = ({ objectives }) => (
  <Card>
    <CardHeader>
      <CardTitle className="flex items-center gap-2">
        <Target className="h-5 w-5" />
        Program Objectives
      </CardTitle>
    </CardHeader>
    <CardContent>
      <div className="prose prose-sm max-w-none">
        <div dangerouslySetInnerHTML={{ __html: objectives }} />
      </div>
    </CardContent>
  </Card>
); 