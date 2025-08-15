"use client";

import { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ClipboardList, Plus, Edit, Trash2, CheckSquare, Clock, AlertCircle, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { useRouter, useSearchParams } from "next/navigation";
import { getChecklistsByAudit, deleteChecklist, getAuditPlansByAudit } from "@/api/auditService";
import { useAuthStore } from "@/store/authStore";

export default function EnhancedChecklist({ audit, program, currentUser, canEdit }: any) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { accessToken } = useAuthStore();
  const [checklists, setChecklists] = useState<any[]>([]);
  const [checklistsLoading, setChecklistsLoading] = useState(false);
  const [assignedScopes, setAssignedScopes] = useState<string[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);

  useEffect(() => {
    if (audit?.id && accessToken) {
      loadChecklists();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audit?.id, accessToken]);

  // Load audit plan and derive scopes for current user
  useEffect(() => {
    const planIdFromUrl = searchParams.get('planId');
    const scopeFromUrl = searchParams.get('scope');
    async function loadPlanScopes() {
      if (!audit?.id || !accessToken || !currentUser?.id) return;
      try {
        const plansRes = await getAuditPlansByAudit(audit.id, accessToken);
        const plans: any[] = plansRes?.auditPlans || [];
        if (plans.length === 0) return;
        let plan = plans.find(p => p.id === planIdFromUrl) || plans.find(p => p.status === 'APPROVED') || plans[0];
        setSelectedPlanId(plan?.id || null);
        // Derive scopes from timetable where current user appears in participants
        const entries: any[] = Array.isArray(plan?.timetable) ? plan.timetable : [];
        const userId = currentUser.id;
        const scopes = new Set<string>();
        entries.forEach((slot: any) => {
          const participants: string[] = Array.isArray(slot?.participants) ? slot.participants : [];
          const hasUser = participants.includes(userId);
          if (hasUser) {
            const label = (slot.scope || slot.activity || '').toString().trim();
            if (label) scopes.add(label);
          }
        });
        // If scope provided in URL, prioritize it
        const result = Array.from(scopes);
        if (scopeFromUrl && result.indexOf(scopeFromUrl) === -1) {
          result.unshift(scopeFromUrl);
        }
        setAssignedScopes(result);
      } catch (e) {
        // Best-effort: do not block UI
      }
    }
    loadPlanScopes();
  }, [audit?.id, accessToken, currentUser?.id, searchParams]);

  const loadChecklists = async () => {
    if (!audit?.id || !accessToken) return;
    setChecklistsLoading(true);
    try {
      const response = await getChecklistsByAudit(audit.id, accessToken);
      setChecklists(response.checklists || []);
    } catch (error) {
      toast.error("Failed to load checklists");
    } finally {
      setChecklistsLoading(false);
    }
  };

  const handleCreateChecklist = (scope?: string) => {
    const params = new URLSearchParams({ auditId: audit.id });
    if (selectedPlanId) params.set('planId', selectedPlanId);
    if (scope) params.set('scope', scope);
    router.push(`/auditors/checklists?${params.toString()}`);
  };

  const handleEditChecklist = (checklist: any) => {
    router.push(`/auditors/checklists?auditId=${audit.id}&checklistId=${checklist.id}`);
  };

  const handleDeleteChecklist = async (checklistId: string) => {
    if (!window.confirm("Are you sure you want to delete this checklist?")) return;
    try {
      await deleteChecklist(checklistId, accessToken!);
      toast.success("Checklist deleted successfully");
      loadChecklists();
    } catch (error) {
      toast.error("Failed to delete checklist");
    }
  };

  const canCreateChecklist = () => {
    if (!currentUser?.id || !canEdit) return false;
    const userRoles = currentUser?.roles?.map((r: any) => r.name) || [];
    return userRoles.includes('AUDITOR') || userRoles.includes('HOD AUDITOR');
  };

  const getChecklistStatusColor = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
      case 'IN_PROGRESS':
        return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400';
      case 'PENDING':
      default:
        return 'bg-slate-100 text-slate-800 dark:bg-slate-800/30 dark:text-slate-400';
    }
  };

  return (
    <div className="space-y-6">
      <Card className="border-slate-200/60 dark:border-slate-800/60 shadow-sm">
        <div className="flex items-center justify-between p-6 pb-0">
          <div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Audit Checklists
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Manage checklists for this audit. Only assigned members can edit their checklists.
            </p>
          </div>
          {canCreateChecklist() ? (
            <Button 
              onClick={() => handleCreateChecklist(assignedScopes[0])}
              className="bg-[#00A79D] hover:bg-[#00A79D]/90 text-white"
            >
              <Plus className="h-4 w-4 mr-2" />
              {assignedScopes[0] ? `Create Checklist for ${assignedScopes[0]}` : 'Create Checklist'}
            </Button>
          ) : (
            <Button 
              onClick={() => handleCreateChecklist(assignedScopes[0])}
              variant="outline"
              className="border-slate-300 text-slate-700 hover:bg-slate-50"
            >
              <Plus className="h-4 w-4 mr-2" />
              {assignedScopes[0] ? `Create Checklist for ${assignedScopes[0]}` : 'Create Checklist'}
            </Button>
          )}
        </div>
        <CardContent>
          {/* Scope awareness banner */}
          {assignedScopes.length > 0 && (
            <div className="mb-4 p-3 border rounded bg-slate-50 text-sm">
              <div className="mb-2 font-medium">Your assigned scopes from the approved audit plan:</div>
              <div className="flex flex-wrap gap-2">
                {assignedScopes.map(sc => (
                  <div key={sc} className="flex items-center gap-2">
                    <Badge variant="secondary" className="text-xs">{sc}</Badge>
                    {canCreateChecklist() && (
                      <Button size="sm" variant="outline" onClick={() => handleCreateChecklist(sc)}>
                        <Plus className="h-3 w-3 mr-1" /> New checklist
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
          {/* Checklist grid logic */}
          {checklistsLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => (
                <Card key={i} className="animate-pulse">
                  <CardHeader className="pb-3">
                    <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-3/4"></div>
                    <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded w-1/2"></div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded"></div>
                      <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded w-2/3"></div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : checklists.length === 0 ? (
            <Card className="border-dashed border-slate-300 dark:border-slate-700">
              <CardContent className="flex flex-col items-center justify-center py-12">
                <ClipboardList className="h-12 w-12 text-slate-400 mb-4" />
                <h3 className="text-lg font-medium text-slate-900 dark:text-slate-100 mb-2">
                  No checklists yet
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 text-center mb-4">
                  Create your first checklist to start organizing audit tasks and requirements.
                </p>
                {canCreateChecklist() ? (
                  <Button 
                    onClick={() => handleCreateChecklist()}
                    className="bg-[#00A79D] hover:bg-[#00A79D]/90 text-white"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Create First Checklist
                  </Button>
                ) : (
                  <Button 
                    onClick={() => handleCreateChecklist()}
                    variant="outline"
                    className="border-slate-300 text-slate-700 hover:bg-slate-50"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Create Checklist
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {checklists.map((checklist) => {
                const isAssigned = checklist.assignees?.some(
                  (assignee: any) => assignee.user?.id === currentUser?.id
                ) || checklist.createdBy?.id === currentUser?.id;
                return (
                  <Card key={checklist.id} className={`border-slate-200/60 dark:border-slate-800/60 hover:shadow-md transition-shadow ${
                    isAssigned ? 'ring-2 ring-blue-200 dark:ring-blue-800' : ''
                  }`}>
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <CardTitle className="text-base font-medium text-slate-900 dark:text-slate-100 truncate">
                              {checklist.title || "Untitled Checklist"}
                            </CardTitle>
                            {isAssigned && (
                              <Badge variant="secondary" className="text-xs">
                                Assigned
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-400">
                            {checklist.type || "GENERAL"}
                          </p>
                        </div>
                        <Badge className={getChecklistStatusColor(checklist.status || 'PENDING')}>
                          {checklist.status || 'PENDING'}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {/* Department/Scope */}
                      {checklist.department && (
                        <div>
                          <p className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                            Departments
                          </p>
                          <div className="flex flex-wrap gap-1">
                            {checklist.department.split(',').map((dept: string, index: number) => (
                              <Badge key={`dept-${checklist.id}-${index}`} variant="outline" className="text-xs">
                                {dept.trim()}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Assignees */}
                      {checklist.assignees && checklist.assignees.length > 0 && (
                        <div>
                          <p className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                            Assigned to
                          </p>
                          <div className="flex flex-wrap gap-1">
                            {checklist.assignees.slice(0, 3).map((assignee: any, index: number) => (
                              <Badge key={`assignee-${checklist.id}-${index}`} variant="secondary" className="text-xs">
                                {assignee.user?.firstName} {assignee.user?.lastName}
                              </Badge>
                            ))}
                            {checklist.assignees.length > 3 && (
                              <Badge variant="secondary" className="text-xs">
                                +{checklist.assignees.length - 3} more
                              </Badge>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Stats */}
                      <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                        <div className="flex items-center gap-1">
                          <CheckSquare className="h-3 w-3" />
                          <span>{checklist.items?.length || 0} items</span>
                        </div>
                        {checklist.createdAt && (
                          <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            <span>{new Date(checklist.createdAt).toLocaleDateString()}</span>
                          </div>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2 pt-2 border-t border-slate-200/60 dark:border-slate-800/60">
                        {(() => {
                          const canEditChecklist = checklist.assignees?.some(
                            (assignee: any) => assignee.user?.id === currentUser?.id
                          ) || checklist.createdBy?.id === currentUser?.id;
                          return canEditChecklist ? (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleEditChecklist(checklist)}
                                className="flex-1"
                              >
                                <Edit className="h-3 w-3 mr-1" />
                                Edit
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleDeleteChecklist(checklist.id)}
                                className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </>
                          ) : (
                            <div className="flex-1 text-center">
                              <span className="text-xs text-slate-500 dark:text-slate-400">
                                Not assigned to this checklist
                              </span>
                            </div>
                          );
                        })()}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
      {/* Team Access Info */}
      <Card className="bg-blue-50/50 dark:bg-blue-900/10 border-blue-200/60 dark:border-blue-800/60">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <div className="bg-blue-100 dark:bg-blue-900/30 p-2 rounded-lg">
              <AlertCircle className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-1">
                Checklist Access Control
              </h4>
              <p className="text-sm text-blue-800 dark:text-blue-200">
                Only team members assigned to a checklist can edit or delete it. This ensures 
                proper task ownership and prevents unauthorized modifications. All team members 
                can view checklists, but editing is restricted to assignees and creators.
              </p>
              <div className="mt-2 flex items-center gap-4 text-xs text-blue-700 dark:text-blue-300">
                <div className="flex items-center gap-1">
                  <UserCheck className="h-3 w-3" />
                  <span>{audit.teamMembers?.length || 0} team members</span>
                </div>
                <div className="flex items-center gap-1">
                  <ClipboardList className="h-3 w-3" />
                  <span>{checklists.length} checklists</span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
