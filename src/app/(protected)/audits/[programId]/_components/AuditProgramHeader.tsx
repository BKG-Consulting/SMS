import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Edit, Plus, Send, CheckCircle, AlertCircle } from "lucide-react";
import React from "react";

interface AuditProgramHeaderProps {
  program: any;
  userRoles: string[];
  isMR: boolean;
  isPrincipal: boolean;
  onBack: () => void;
  onAddAudit: () => void;
  onEditProgram: () => void;
  onCommitProgram: () => void;
  isCommitting: boolean;
  onApprove: () => void;
  onDecline: () => void;
}

export const AuditProgramHeader: React.FC<AuditProgramHeaderProps> = ({
  program,
  userRoles,
  isMR,
  isPrincipal,
  onBack,
  onAddAudit,
  onEditProgram,
  onCommitProgram,
  isCommitting,
  onApprove,
  onDecline,
}) => {
  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'DRAFT': return 'secondary';
      case 'UNDER_REVIEW': return 'default';
      case 'APPROVED': return 'default';
      case 'REJECTED': return 'destructive';
      default: return 'secondary';
    }
  };

  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={onBack}
          className="flex items-center gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            {program.title}
          </h1>
          <div className="flex items-center gap-2 mt-1">
            <Badge variant={getStatusBadgeVariant(program.status)}>
              {program.status.replace('_', ' ')}
            </Badge>
            <span className="text-sm text-gray-500">
              Created by {program.createdBy?.firstName} {program.createdBy?.lastName}
            </span>
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2">
        {/* MR actions for DRAFT only */}
        {isMR && program.status === 'DRAFT' && (
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={onAddAudit}
              className="flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              Add Audit
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={onEditProgram}
              className="flex items-center gap-2"
            >
              <Edit className="h-4 w-4" />
              Edit Program
            </Button>
            {program.audits.length > 0 && (
              <Button
                onClick={onCommitProgram}
                disabled={isCommitting}
                className="flex items-center gap-2 bg-green-600 hover:bg-green-700"
              >
                <Send className="h-4 w-4" />
                {isCommitting ? "Committing..." : "Commit for Approval"}
              </Button>
            )}
          </>
        )}
        {/* Principal actions for UNDER_REVIEW */}
        {isPrincipal && program.status === 'UNDER_REVIEW' && (
          <>
            <Button
              variant="default"
              size="sm"
              className="flex items-center gap-2"
              onClick={onApprove}
            >
              <CheckCircle className="h-4 w-4" />
              Approve
            </Button>
            <Button
              variant="destructive"
              size="sm"
              className="flex items-center gap-2"
              onClick={onDecline}
            >
              <AlertCircle className="h-4 w-4" />
              Decline
            </Button>
          </>
        )}
      </div>
    </div>
  );
}; 