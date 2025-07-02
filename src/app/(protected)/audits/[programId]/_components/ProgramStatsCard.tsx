import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import React from "react";

interface ProgramStatsCardProps {
  audits: any[];
}

export const ProgramStatsCard: React.FC<ProgramStatsCardProps> = ({ audits }) => (
  <Card>
    <CardHeader>
      <CardTitle className="text-lg">Program Statistics</CardTitle>
    </CardHeader>
    <CardContent className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="text-center">
          <div className="text-2xl font-bold text-blue-600">{audits.length}</div>
          <div className="text-sm text-gray-600">Total Audits</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-green-600">
            {audits.filter((a: any) => a.status === 'COMPLETED').length}
          </div>
          <div className="text-sm text-gray-600">Completed</div>
        </div>
      </div>
    </CardContent>
  </Card>
); 