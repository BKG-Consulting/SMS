import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Edit, Eye } from "lucide-react";
import React from "react";

interface QuickActionsCardProps {
  isMR: boolean;
  userRoles?: string[];
  program: any;
  onAddAudit: () => void;
  onEditProgram: () => void;
  onViewHistory: () => void;
}

export const QuickActionsCard: React.FC<QuickActionsCardProps> = ({ isMR, userRoles = [], program, onAddAudit, onEditProgram, onViewHistory }) => (
  <Card className="border border-slate-200/60 shadow-sm bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-xl">
    <CardHeader>
      <CardTitle className="text-lg text-slate-900 dark:text-slate-100">Quick Actions</CardTitle>
    </CardHeader>
    <CardContent className="space-y-2">
      <Button
        variant="outline"
        size="sm"
        className="w-full justify-start border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        onClick={onAddAudit}
        disabled={!((isMR || userRoles.includes('HOD AUDITOR')) && program.status === 'DRAFT')}
      >
        <Plus className="h-4 w-4 mr-2" />
        Add New Audit
      </Button>
      <Button
        variant="outline"
        size="sm"
        className="w-full justify-start border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        onClick={onEditProgram}
        disabled={!((isMR || userRoles.includes('HOD AUDITOR')) && program.status === 'DRAFT')}
      >
        <Edit className="h-4 w-4 mr-2" />
        Edit Program
      </Button>
      <Button
        variant="outline"
        size="sm"
        className="w-full justify-start border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        onClick={onViewHistory}
      >
        <Eye className="h-4 w-4 mr-2" />
        View History
      </Button>
    </CardContent>
  </Card>
); 