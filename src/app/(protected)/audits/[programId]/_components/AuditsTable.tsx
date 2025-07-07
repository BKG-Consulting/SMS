import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, Plus, Bell, Eye, CheckCircle, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import React from "react";

interface AuditsTableProps {
  audits: any[];
  program: any;
  userRoles: string[];
  isMR: boolean;
  isPrincipal: boolean;
  onAddAudit: () => void;
  onAuditClick: (audit: any) => void;
  onGeneralNotification: (audit: any) => void;
  notifyAuditId: string | null;
  setNotifyAuditId: (id: string | null) => void;
  isNotifying: boolean;
}

export const AuditsTable: React.FC<AuditsTableProps> = ({
  audits,
  program,
  userRoles,
  isMR,
  isPrincipal,
  onAddAudit,
  onAuditClick,
  onGeneralNotification,
  notifyAuditId,
  setNotifyAuditId,
  isNotifying,
}) => {
  // Determine if user can interact with audits
  const canInteractWithAudits = isMR || userRoles.includes('AUDITOR') || isPrincipal;
  const canAddAudits = isMR && (program.status === 'DRAFT' || program.status === 'APPROVED');
  const canSendNotifications = isMR && program.status === 'APPROVED';

  // Validation function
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

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          Audits ({audits.length})
        </CardTitle>
        <CardDescription>
          {isPrincipal && program.status === 'UNDER_REVIEW' 
            ? 'Review audits before approving or declining the program'
            : 'Manage individual audits within this program'
          }
        </CardDescription>
      </CardHeader>
      <CardContent>
        {audits.length === 0 ? (
          <div className="text-center py-12">
            <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Audits Yet</h3>
            <p className="text-gray-500 mb-4">
              {isPrincipal && program.status === 'UNDER_REVIEW'
                ? 'This program has no audits to review.'
                : 'Start by adding audits to this program. Each audit will have its own schedule and team assignments.'
              }
            </p>
            {canAddAudits && (
              <Button
                onClick={onAddAudit}
                className="flex items-center gap-2"
              >
                <Plus className="h-4 w-4" />
                Add First Audit
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {audits.map((audit: any) => {
              const validation = validateAudit(audit);
              return (
                <div
                  key={audit.id}
                  className={`border rounded-lg p-4 ${
                    canInteractWithAudits
                      ? 'cursor-pointer hover:bg-gray-50 transition-colors'
                      : ''
                  }`}
                  onClick={() => {
                    if (canInteractWithAudits) {
                      onAuditClick(audit);
                    }
                  }}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <h4 className="font-medium">Audit #{String(audit.auditNo || '')}{audit.type ? ` - ${audit.type.replace('_', ' ')}` : ''}</h4>
                      <Badge variant="outline">{audit.status}</Badge>
                      
                      {/* Validation Status Indicator */}
                      {isMR && program.status === 'DRAFT' && (
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <div className="flex items-center gap-1">
                                {validation.isValid ? (
                                  <CheckCircle className="h-4 w-4 text-green-500" />
                                ) : (
                                  <AlertCircle className="h-4 w-4 text-yellow-500" />
                                )}
                              </div>
                            </TooltipTrigger>
                            <TooltipContent>
                              {validation.isValid 
                                ? 'Audit is complete and ready for commitment'
                                : 'Audit is incomplete - missing required fields'
                              }
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      )}
                      
                      {/* View icon for Principal */}
                      {isPrincipal && program.status === 'UNDER_REVIEW' && (
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Eye className="h-4 w-4 text-blue-600" />
                            </TooltipTrigger>
                            <TooltipContent>Click to view audit details</TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      )}
                      
                      {/* General Audit Notification Icon for MR, only if APPROVED */}
                      {canSendNotifications && (
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <button
                                type="button"
                                className="ml-2 text-blue-600 hover:text-blue-800 focus:outline-none"
                                onClick={e => {
                                  e.stopPropagation();
                                  setNotifyAuditId(audit.id);
                                }}
                                aria-label="General Audit Notification"
                              >
                                <Bell className="h-5 w-5" />
                              </button>
                            </TooltipTrigger>
                            <TooltipContent>General Audit Notification</TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-gray-600 mb-2">
                    {Array.isArray(audit.objectives) 
                      ? audit.objectives.join(', ')
                      : audit.objectives
                    }
                  </p>
                  <div className="flex items-center gap-4 text-sm text-gray-500">
                    <span>From: {audit.auditDateFrom ? new Date(audit.auditDateFrom).toLocaleDateString() : 'Not set'}</span>
                    <span>To: {audit.auditDateTo ? new Date(audit.auditDateTo).toLocaleDateString() : 'Not set'}</span>
                  </div>
                  
                  {/* Validation Details for MR */}
                  {isMR && program.status === 'DRAFT' && !validation.isValid && (
                    <div className="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded text-xs text-yellow-800">
                      <p className="font-medium mb-1">Missing required fields:</p>
                      <ul className="space-y-1">
                        {!validation.hasObjectives && <li>• Objectives</li>}
                        {!validation.hasScope && <li>• Scope</li>}
                        {!validation.hasCriteria && <li>• Criteria</li>}
                        {!validation.hasMethods && <li>• Methods</li>}
                        {!validation.hasDates && <li>• Audit dates</li>}
                      </ul>
                    </div>
                  )}
                  
                  {program.status === 'DRAFT' && canAddAudits && (
                    <div className="mt-2 text-xs text-blue-600">
                      Click to manage this audit
                    </div>
                  )}
                  {isPrincipal && program.status === 'UNDER_REVIEW' && (
                    <div className="mt-2 text-xs text-blue-600">
                      Click to review audit details
                    </div>
                  )}
                </div>
              );
            })}
            
            {/* Add Audit button for existing audits */}
            {canAddAudits && audits.length > 0 && (
              <div className="pt-4 border-t">
                <Button
                  onClick={onAddAudit}
                  variant="outline"
                  className="flex items-center gap-2"
                >
                  <Plus className="h-4 w-4" />
                  Add Another Audit
                </Button>
              </div>
            )}

            {/* Confirmation Dialog for General Audit Notification */}
            <Dialog open={!!notifyAuditId} onOpenChange={open => !open && setNotifyAuditId(null)}>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>Send General Audit Notification?</DialogTitle>
                  <DialogDescription>
                    This will notify all stakeholders about the audit. Are you sure you want to proceed?
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setNotifyAuditId(null)} disabled={isNotifying}>
                    Cancel
                  </Button>
                  <Button onClick={() => onGeneralNotification(audits.find((a: any) => a.id === notifyAuditId))} disabled={isNotifying}>
                    {isNotifying ? "Sending..." : "Send Notification"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        )}
      </CardContent>
    </Card>
  );
}; 