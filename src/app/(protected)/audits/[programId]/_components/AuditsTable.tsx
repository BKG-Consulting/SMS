import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, Plus, Bell, Eye, CheckCircle, AlertCircle, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import React, { useMemo } from "react";
import { convertRawAudit, RawAudit } from '@/api/auditProgramService';
import { useRouter } from "next/navigation";
import { useAuditStore } from "@/store/auditStore";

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
  user?: any;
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
  user,
}) => {
  // Memoized validation and permissions
  const {
    canInteractWithAudits,
    canAddAudits,
    canSendNotifications,
    validatedAudits
  } = useMemo(() => {
    // Determine if user can interact with audits
    const canInteractWithAudits = isMR || userRoles.includes('AUDITOR') || isPrincipal;
    // MR can only add audits if status is DRAFT (not APPROVED)
    const canAddAudits = isMR && program?.status === 'DRAFT';
    const canSendNotifications = isMR && program?.status === 'APPROVED';

    // Validate and normalize audit data
    const validatedAudits = Array.isArray(audits)
      ? audits.map((audit) => convertRawAudit(audit as RawAudit))
      : [];

    return {
      canInteractWithAudits,
      canAddAudits,
      canSendNotifications,
      validatedAudits
    };
  }, [audits, program?.status, isMR, userRoles, isPrincipal]);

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

  // Early return if program data is not ready
  if (!program || !validatedAudits) {
    return (
      <Card className="border border-slate-200/60 shadow-sm bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-slate-900 dark:text-slate-100">
            <Calendar className="h-5 w-5 text-slate-600 dark:text-slate-400" />
            Audits
          </CardTitle>
          <CardDescription className="text-slate-600 dark:text-slate-400">Loading audit data...</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-12">
            <div className="w-8 h-8 border-2 border-slate-300 border-t-[#00A79D] dark:border-slate-600 dark:border-t-[#00A79D] rounded-full animate-spin mx-auto mb-4" />
            <p className="text-slate-500 dark:text-slate-400">Loading audits...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const router = useRouter();
  const setCurrentAudit = useAuditStore(s => s.setCurrentAudit);

  return (
    <Card className="border border-slate-200/60 shadow-sm bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-slate-900 dark:text-slate-100">
          <Calendar className="h-5 w-5 text-slate-600 dark:text-slate-400" />
          Audits ({validatedAudits.length})
        </CardTitle>
        <CardDescription className="text-slate-600 dark:text-slate-400">
          {isPrincipal && program.status === 'UNDER_REVIEW' 
            ? 'Review audits before approving or declining the program'
            : 'Manage individual audits within this program'
          }
        </CardDescription>
      </CardHeader>
      <CardContent>
        {validatedAudits.length === 0 ? (
          <div className="text-center py-12">
            <Calendar className="h-12 w-12 text-slate-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-slate-900 dark:text-slate-100 mb-2">No Audits Yet</h3>
            <p className="text-slate-500 dark:text-slate-400 mb-4">
              {isPrincipal && program.status === 'UNDER_REVIEW'
                ? 'This program has no audits to review.'
                : 'Start by adding audits to this program. Each audit will have its own schedule and team assignments.'
              }
            </p>
            {canAddAudits && (
              <Button
                onClick={onAddAudit}
                className="flex items-center gap-2 bg-[#00A79D] hover:bg-[#00A79D]/90 text-white"
              >
                <Plus className="h-4 w-4" />
                Add First Audit
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {validatedAudits.map((audit: any) => {
              const validation = validateAudit(audit);
              // Check if current user is team leader for this audit
              const isTeamLeader = audit.teamMembers?.some(
                (tm: any) => tm.userId === user?.id && tm.role === 'TEAM_LEADER'
              );
              // Debug logs
              console.log('[Audit Row]', {
                auditId: audit.id,
                auditNo: audit.auditNo,
                teamMembers: audit.teamMembers,
                currentUser: user,
                isTeamLeader
              });
              return (
                <div
                  key={audit.id}
                  className={
                    'border border-slate-200/60 rounded-lg p-4 transition-all duration-200 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:shadow-sm'
                  }
                  onClick={() => {
                    onAuditClick(convertRawAudit(audit as RawAudit));
                  }}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <h4 className="font-medium text-slate-900 dark:text-slate-100">
                        Audit #{String(audit.auditNo || '')}{audit.type ? ` - ${audit.type.replace('_', ' ')}` : ''}
                      </h4>
                      <Badge 
                        variant="outline" 
                        className="border-slate-300 text-slate-700 dark:border-slate-600 dark:text-slate-300"
                      >
                        {audit.status}
                      </Badge>
                      
                      {/* Validation Status Indicator */}
                      {isMR && program.status === 'DRAFT' && (
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <div className="flex items-center gap-1">
                                {validation.isValid ? (
                                  <CheckCircle className="h-4 w-4 text-[#00A79D]" />
                                ) : (
                                  <AlertCircle className="h-4 w-4 text-[#EF8201]" />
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
                              <Eye className="h-4 w-4 text-slate-600 dark:text-slate-400" />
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
                                className="ml-2 text-slate-600 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-300 focus:outline-none transition-colors"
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
                      {/* Planning Meeting Icon for Team Leader */}
                      {isTeamLeader && (
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <button
                                type="button"
                                className="ml-2 text-[#EF8201] hover:text-[#d97706] focus:outline-none transition-colors"
                                onClick={e => {
                                  e.stopPropagation();
                                  router.push(`/audits/${program.id}/${audit.id}/planning-meeting`);
                                }}
                                aria-label="Planning Meeting"
                              >
                                <Calendar className="h-5 w-5" />
                              </button>
                            </TooltipTrigger>
                            <TooltipContent>Start Planning Meeting</TooltipContent>
                          </Tooltip>
                          {/* Audit Plan Action for Team Leaders */}
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <button
                                type="button"
                                className="ml-2 text-[#00A79D] hover:text-[#00796b] focus:outline-none transition-colors"
                                onClick={e => {
                                  e.stopPropagation();
                                  router.push(`/audits/${program.id}/${audit.id}/create-plan`);
                                }}
                                aria-label="Audit Plan"
                              >
                                <FileText className="h-5 w-5" />
                              </button>
                            </TooltipTrigger>
                            <TooltipContent>Manage Audit Plan</TooltipContent>
                          </Tooltip>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <button
                                type="button"
                                className="ml-2 text-[#2563eb] hover:text-[#1d4ed8] focus:outline-none transition-colors"
                                onClick={e => {
                                  e.stopPropagation();
                                  setCurrentAudit(audit); // Set audit context before navigation
                                  router.push(`/audits/${program.id}/${audit.id}/findings-manager`); // Updated route
                                }}
                                aria-label="Manage Findings"
                              >
                                <AlertCircle className="h-5 w-5" />
                              </button>
                            </TooltipTrigger>
                            <TooltipContent>Manage Findings</TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mb-2">
                    {Array.isArray(audit.objectives) 
                      ? audit.objectives.join(', ')
                      : audit.objectives
                    }
                  </p>
                  <div className="flex items-center gap-4 text-sm text-slate-500 dark:text-slate-400">
                    <span>From: {audit.auditDateFrom ? new Date(audit.auditDateFrom).toLocaleDateString() : 'Not set'}</span>
                    <span>To: {audit.auditDateTo ? new Date(audit.auditDateTo).toLocaleDateString() : 'Not set'}</span>
                  </div>
                  
                  {/* Validation Details for MR */}
                  {isMR && program.status === 'DRAFT' && !validation.isValid && (
                    <div className="mt-2 p-2 bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-800 rounded text-xs text-orange-800 dark:text-orange-200">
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
                  
                  {/* Action hints */}
                  {program.status === 'DRAFT' && canAddAudits && (
                    <div className="mt-2 text-xs text-slate-600 dark:text-slate-400">
                      Click to manage this audit
                    </div>
                  )}
                  {isPrincipal && program.status === 'UNDER_REVIEW' && (
                    <div className="mt-2 text-xs text-slate-600 dark:text-slate-400">
                      Click to review audit details
                    </div>
                  )}
                </div>
              );
            })}
            
            {/* Add Audit button for existing audits */}
            {canAddAudits && validatedAudits.length > 0 && (
              <div className="pt-4 border-t border-slate-200 dark:border-slate-700">
                <Button
                  onClick={onAddAudit}
                  className="flex items-center gap-2 bg-[#00A79D] hover:bg-[#00A79D]/90 text-white"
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
                  <Button 
                    onClick={() => onGeneralNotification(validatedAudits.find((a: any) => a.id === notifyAuditId))} 
                    disabled={isNotifying}
                    className="bg-[#00A79D] hover:bg-[#00A79D]/90 text-white"
                  >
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