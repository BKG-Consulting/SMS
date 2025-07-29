"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Users, 
  ClipboardList, 
  Calendar,
  Search,
  Plus,
  UserCheck,
  CheckSquare,
  Clock,
  AlertCircle,
  Edit,
  Trash2
} from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

// Import existing team management components
import { useTeamManagement } from "./useTeamManagement";
import OptimizedTeamManagement from "./OptimizedTeamManagement";
import TeamAppointmentScheduler from "./TeamAppointmentScheduler";
import AppointmentResponseSection from "./AppointmentResponseSection";
import MeetingManagement from "./MeetingManagement";
import AuditFindingsManagement from "./AuditFindingsManagement";

// Import checklist APIs
import { getChecklistsByAudit, deleteChecklist } from "@/api/auditService";
import { getFindingsByAudit } from "@/api/findingService";
import { useAuthStore } from "@/store/authStore";

interface EnhancedTeamManagementProps {
  audit: any;
  program: any;
  currentUser: any;
  onUpdate: () => Promise<void>;
  canEdit: boolean;
}

export default function EnhancedTeamManagement({ 
  audit, 
  program, 
  currentUser, 
  onUpdate, 
  canEdit 
}: EnhancedTeamManagementProps) {
  const router = useRouter();
  const { accessToken } = useAuthStore();
  const team = useTeamManagement(audit, program, currentUser);
  
  // Checklist state
  const [checklists, setChecklists] = useState<any[]>([]);
  const [checklistsLoading, setChecklistsLoading] = useState(false);
  
  // Findings state
  const [findings, setFindings] = useState<any[]>([]);
  const [findingsLoading, setFindingsLoading] = useState(false);
  
  const [activeTab, setActiveTab] = useState("team");

  // Check if current user is team leader
  const isTeamLeader = team.myTeamMembership?.role === 'TEAM_LEADER';

  // Load checklists when component mounts or audit changes
  useEffect(() => {
    if (audit?.id && accessToken && activeTab === "checklists") {
      loadChecklists();
    }
  }, [audit?.id, accessToken, activeTab]);

  // Load findings when component mounts or audit changes
  useEffect(() => {
    if (audit?.id && accessToken && activeTab === "findings") {
      loadFindings();
    }
  }, [audit?.id, accessToken, activeTab]);

  const loadChecklists = async () => {
    if (!audit?.id || !accessToken) return;
    
    setChecklistsLoading(true);
    try {
      const response = await getChecklistsByAudit(audit.id, accessToken);
      setChecklists(response.checklists || []);
    } catch (error) {
      console.error("Failed to load checklists:", error);
      toast.error("Failed to load checklists");
    } finally {
      setChecklistsLoading(false);
    }
  };

  const loadFindings = async () => {
    if (!audit?.id || !accessToken) return;
    
    setFindingsLoading(true);
    try {
      const response = await getFindingsByAudit(audit.id, accessToken);
      setFindings(response.findings || []);
    } catch (error) {
      console.error("Failed to load findings:", error);
      toast.error("Failed to load findings");
    } finally {
      setFindingsLoading(false);
    }
  };

  const handleCreateChecklist = () => {
    // Navigate to checklist creation page with audit context
    router.push(`/auditors/checklists?auditId=${audit.id}`);
  };

  const handleEditChecklist = (checklist: any) => {
    // Navigate to checklist editing page
    router.push(`/auditors/checklists?auditId=${audit.id}&checklistId=${checklist.id}`);
  };

  const handleDeleteChecklist = async (checklistId: string) => {
    if (!window.confirm("Are you sure you want to delete this checklist?")) return;
    
    try {
      await deleteChecklist(checklistId, accessToken!);
      toast.success("Checklist deleted successfully");
      loadChecklists(); // Refresh the list
    } catch (error) {
      console.error("Failed to delete checklist:", error);
      toast.error("Failed to delete checklist");
    }
  };

  // Access control: Check if user can create checklists
  const canCreateChecklist = () => {
    if (!currentUser?.id || !canEdit) return false;
    
    // Check if user has auditor role
    const userRoles = currentUser?.roles?.map((r: any) => r.name) || [];
    const isAuditor = userRoles.includes('AUDITOR') || userRoles.includes('HOD AUDITOR');
    
    return isAuditor;
  };

  // Access control: Check if user can edit a specific checklist
  const canEditChecklist = (checklist: any) => {
    if (!currentUser?.id) return false;
    
    // Creator can always edit
    if (checklist.createdBy?.id === currentUser.id) return true;
    
    // Check if user is an assignee
    return checklist.assignees?.some((assignee: any) => assignee.user?.id === currentUser.id);
  };

  // Access control: Check if user can view a specific checklist
  const canViewChecklist = (checklist: any) => {
    if (!currentUser?.id) return false;
    
    // Team members can view all checklists for transparency
    return true;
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
      {/* Team Appointment Scheduler - Only show if no dates are set or if can edit */}
      {(canEdit || !audit.teamLeaderAppointmentDate || !audit.teamMemberAppointmentDate) && (
        <TeamAppointmentScheduler audit={audit} canEdit={canEdit} />
      )}

      {/* Enhanced Tabs for Team Management and Checklists */}
      <Card className="border-slate-200/60 dark:border-slate-800/60 shadow-sm">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4 bg-slate-50/50 dark:bg-slate-900/50 border-b border-slate-200/60 dark:border-slate-800/60 h-12 rounded-none">
            <TabsTrigger 
              value="team"
              className="flex items-center gap-2 h-10 data-[state=active]:bg-[#00A79D] data-[state=active]:text-white transition-all"
            >
              <Users className="h-4 w-4" />
              Team Management
            </TabsTrigger>
            <TabsTrigger 
              value="findings"
              className="flex items-center gap-2 h-10 data-[state=active]:bg-[#00A79D] data-[state=active]:text-white transition-all"
            >
              <Search className="h-4 w-4" />
              Findings
              {findings.length > 0 && (
                <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-xs">
                  {findings.length}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger 
              value="checklists"
              className="flex items-center gap-2 h-10 data-[state=active]:bg-[#00A79D] data-[state=active]:text-white transition-all"
            >
              <ClipboardList className="h-4 w-4" />
              Checklists
            </TabsTrigger>
            <TabsTrigger 
              value="meetings"
              className="flex items-center gap-2 h-10 data-[state=active]:bg-[#00A79D] data-[state=active]:text-white transition-all"
            >
              <Calendar className="h-4 w-4" />
              Meetings
            </TabsTrigger>
          </TabsList>

          <div className="p-6">
            <TabsContent value="team" className="mt-0 space-y-6">
              {/* Existing Team Management Components */}
              <OptimizedTeamManagement
                audit={audit}
                program={program}
                currentUser={currentUser}
                onUpdate={onUpdate}
                canEdit={canEdit}
              />
              
              {/* Appointment Response Section */}
              {team.myTeamMembership && (
                <AppointmentResponseSection
                  myTeamMembership={team.myTeamMembership}
                  declineReason={team.declineReason}
                  setDeclineReason={team.setDeclineReason}
                  responding={team.responding}
                  handleRespond={team.handleRespond}
                />
              )}
            </TabsContent>

            <TabsContent value="findings" className="mt-0">
              <AuditFindingsManagement 
                audit={audit}
                program={program}
                currentUser={currentUser}
                findings={findings}
                loading={findingsLoading}
                isTeamLeader={isTeamLeader}
                onRefresh={loadFindings}
              />
            </TabsContent>

            <TabsContent value="meetings" className="mt-0">
              <MeetingManagement 
                audit={audit}
                program={program}
              />
            </TabsContent>

            <TabsContent value="checklists" className="mt-0">
              <div className="space-y-6">
                {/* Checklists Header */}
                <div className="flex items-center justify-between">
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
                      onClick={handleCreateChecklist}
                      className="bg-[#00A79D] hover:bg-[#00A79D]/90 text-white"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Create Checklist
                    </Button>
                  ) : (
                    <Button 
                      onClick={handleCreateChecklist}
                      variant="outline"
                      className="border-slate-300 text-slate-700 hover:bg-slate-50"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Create Checklist
                    </Button>
                  )}
                </div>

                {/* Checklists Grid */}
                {(() => {
                  if (checklistsLoading) {
                    return (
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
                    );
                  }
                  
                  if (checklists.length === 0) {
                    return (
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
                              onClick={handleCreateChecklist}
                              className="bg-[#00A79D] hover:bg-[#00A79D]/90 text-white"
                            >
                              <Plus className="h-4 w-4 mr-2" />
                              Create First Checklist
                            </Button>
                          ) : (
                            <Button 
                              onClick={handleCreateChecklist}
                              variant="outline"
                              className="border-slate-300 text-slate-700 hover:bg-slate-50"
                            >
                              <Plus className="h-4 w-4 mr-2" />
                              Create Checklist
                            </Button>
                          )}
                        </CardContent>
                      </Card>
                    );
                  }
                  
                  return (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {checklists.map((checklist) => {
                        // Check if current user is assigned to this checklist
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
                                // Check if current user can edit this checklist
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
                  );
                })()}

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
            </TabsContent>
          </div>
        </Tabs>
      </Card>
    </div>
  );
}
