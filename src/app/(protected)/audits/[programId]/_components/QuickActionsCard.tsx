import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Edit, Eye } from "lucide-react";
import React from "react";

interface QuickActionsCardProps {
  isMR: boolean;
  program: any;
  onAddAudit: () => void;
  onEditProgram: () => void;
  onViewHistory: () => void;
}

export const QuickActionsCard: React.FC<QuickActionsCardProps> = ({ isMR, program, onAddAudit, onEditProgram, onViewHistory }) => (
  <Card>
    <CardHeader>
      <CardTitle className="text-lg">Quick Actions</CardTitle>
    </CardHeader>
    <CardContent className="space-y-2">
      <Button
        variant="outline"
        size="sm"
        className="w-full justify-start"
        onClick={onAddAudit}
        disabled={!(isMR && program.status === 'DRAFT')}
      >
        <Plus className="h-4 w-4 mr-2" />
        Add New Audit
      </Button>
      <Button
        variant="outline"
        size="sm"
        className="w-full justify-start"
        onClick={onEditProgram}
        disabled={!(isMR && program.status === 'DRAFT')}
      >
        <Edit className="h-4 w-4 mr-2" />
        Edit Program
      </Button>
      <Button
        variant="outline"
        size="sm"
        className="w-full justify-start"
        onClick={onViewHistory}
      >
        <Eye className="h-4 w-4 mr-2" />
        View History
      </Button>
    </CardContent>
  </Card>
); 