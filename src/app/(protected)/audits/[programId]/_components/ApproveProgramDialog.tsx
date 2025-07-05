import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { CheckCircle, AlertCircle, Target } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import React from "react";

interface ApproveProgramDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  approvalComment: string;
  setApprovalComment: (val: string) => void;
  isApproving: boolean;
  onApprove: () => void;
  program?: any;
}

export const ApproveProgramDialog: React.FC<ApproveProgramDialogProps> = ({
  open,
  onOpenChange,
  approvalComment,
  setApprovalComment,
  isApproving,
  onApprove,
  program,
}) => {
  const validateAudit = (audit: any) => {
    const hasObjectives = audit.objectives && 
      (Array.isArray(audit.objectives) ? audit.objectives.length > 0 : audit.objectives.trim());
    const hasScope = audit.scope && 
      (Array.isArray(audit.scope) ? audit.scope.length > 0 : audit.scope.trim());
    const hasCriteria = audit.criteria && 
      (Array.isArray(audit.criteria) ? audit.criteria.length > 0 : audit.criteria.trim());
    const hasMethods = audit.methods && 
      (Array.isArray(audit.methods) ? audit.methods.length > 0 : audit.methods.trim());
    const hasDates = audit.auditDateFrom && audit.auditDateTo;

    return {
      isValid: hasObjectives && hasScope && hasCriteria && hasMethods && hasDates,
      hasObjectives,
      hasScope,
      hasCriteria,
      hasMethods,
      hasDates
    };
  };

  const validAudits = program?.audits?.filter((audit: any) => validateAudit(audit).isValid) || [];
  const invalidAudits = program?.audits?.filter((audit: any) => !validateAudit(audit).isValid) || [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-green-600" />
            Approve Audit Program
          </DialogTitle>
          <DialogDescription>
            Review the audit program and provide an approval comment (optional).
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Program Summary */}
          {program && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">{program.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600 mb-3">{program.objectives}</p>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{program.status}</Badge>
                  <span className="text-sm text-gray-500">
                    {program.audits?.length || 0} audit(s) total
                  </span>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Audit Validation Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-4 w-4" />
                Audit Validation Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-500" />
                <span className="text-sm">
                  {validAudits.length} audit(s) are complete and ready
                </span>
              </div>
              {invalidAudits.length > 0 && (
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-yellow-500" />
                  <span className="text-sm text-yellow-700">
                    {invalidAudits.length} audit(s) are incomplete
                  </span>
                </div>
              )}
              
              {invalidAudits.length > 0 && (
                <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <h4 className="font-medium text-yellow-800 mb-2">Incomplete Audits:</h4>
                  <ul className="text-sm text-yellow-700 space-y-1">
                    {invalidAudits.map((audit: any) => {
                      const validation = validateAudit(audit);
                      const missingFields = [];
                      if (!validation.hasObjectives) missingFields.push('objectives');
                      if (!validation.hasScope) missingFields.push('scope');
                      if (!validation.hasCriteria) missingFields.push('criteria');
                      if (!validation.hasMethods) missingFields.push('methods');
                      if (!validation.hasDates) missingFields.push('audit dates');
                      
                      return (
                        <li key={audit.id}>
                          Audit #{audit.auditNo}: Missing {missingFields.join(', ')}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Approval Comment */}
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">
              Approval Comment (Optional)
            </label>
            <Textarea
              value={approvalComment}
              onChange={e => setApprovalComment(e.target.value)}
              placeholder="Enter approval comment (optional)"
              className="min-h-[80px]"
              disabled={isApproving}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isApproving}>
            Cancel
          </Button>
          <Button 
            onClick={onApprove} 
            disabled={isApproving || invalidAudits.length > 0}
            className={invalidAudits.length > 0 ? 'opacity-50 cursor-not-allowed' : ''}
          >
            {isApproving ? (
              <>
                <CheckCircle className="mr-2 h-4 w-4 animate-spin" />
                Approving...
              </>
            ) : (
              <>
                <CheckCircle className="mr-2 h-4 w-4" />
                Approve
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}; 