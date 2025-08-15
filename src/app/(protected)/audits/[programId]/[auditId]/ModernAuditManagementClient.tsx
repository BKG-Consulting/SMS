"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Target, 
  Users, 
  Calendar,
  Loader2,
  CheckCircle,
  ClipboardList,
  ArrowLeft,
  Edit,
  Trash2,
  FileText,
  Clock,
  MapPin,
  AlertCircle,
  CheckSquare,
  UserCheck,
  BarChart3
} from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

// Types
import { Audit, AuditProgram } from "@/types/audit";

// Custom Hook
import { useAuditManagement } from "@/hooks/useAuditManagement";

// Components
import { LoadingState } from "./_components/LoadingState";
import { ErrorState } from "./_components/ErrorState";
import { PendingAppointmentBanner } from "./_components/PendingAppointmentBanner";
import { ApprovalBanner } from "./_components/ApprovalBanner";
import AuditDetailsForm from "./_components/AuditDetailsForm";
import TeamManagement from "./_components/TeamManagement";
import EnhancedTeamManagement from "./_components/EnhancedTeamManagement";
import DateScheduling from "./_components/DateScheduling";
import { auditProgramService } from "@/api/auditProgramService";
import { generateAuditReport } from "@/api/auditReportService";
import { useAuthStore } from "@/store/authStore";

interface ModernAuditManagementClientProps {
  params: {
    programId: string;
    auditId: string;
  };
  initialAudit: Audit;
  initialProgram: AuditProgram;
}

export default function ModernAuditManagementClient({ 
  params, 
  initialAudit, 
  initialProgram 
}: ModernAuditManagementClientProps) {
  const router = useRouter();
  const [tab, setTab] = useState("overview");
  const [isDeclineModalOpen, setIsDeclineModalOpen] = useState(false);
  const prevTab = useRef(tab);

  // ===== CUSTOM HOOK =====
  const {
    // State
    audit,
    program,
    isLoading,
    error,
    hasFetched,
    isDeleting,
    isApproveModalOpen,
    approvalComment,
    isApproving,
    declineReason,
    responding,
    
    // Derived state
    userPermissions,
    validateAudit,
    
    // Actions
    handleDeleteAudit,
    handleApprove,
    handleRespond,
    
    // UI state setters
    setIsApproveModalOpen,
    setApprovalComment,
    setDeclineReason,
    
    // Auth
    currentUser,
    hydrated,
    // Add refreshData to destructure
    refreshData,
  } = useAuditManagement({
    programId: params.programId,
    auditId: params.auditId,
    initialAudit,
    initialProgram,
  });

  useEffect(() => {
    // If the Teams tab is activated (either on mount or via tab change), refresh data
    if (tab === "team" && prevTab.current !== "team") {
      refreshData();
    }
    prevTab.current = tab;
  }, [tab, refreshData]);

  // ===== HANDLERS =====
  const handleEdit = () => {
    router.push(`/audits/${params.programId}/${params.auditId}/edit`);
  };

  const handleStartExecution = () => {
    router.push(`/audits/${params.programId}/${params.auditId}/execution`);
  };

  const handleRespondNow = () => {
    setTab("team");
    // Scroll to appointment response section after tab change
    setTimeout(() => {
      const el = document.getElementById('appointment-response-section');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 200);
  };

  const handleDecline = () => {
    setIsDeclineModalOpen(true);
  };

  const handleDeclineConfirm = async () => {
    if (!program) {
      toast.error("Program data not available");
      return;
    }

    try {
      await auditProgramService.rejectAuditProgram(program.id, declineReason);
      toast.success("Program rejected successfully!");
      setIsDeclineModalOpen(false);
      setDeclineReason("");
      // Refresh data or redirect
      router.push(`/audits/${program.id}`);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to reject program");
    }
  };

  // Helper function to check if current user is team leader for this audit
  const isTeamLeaderForAudit = () => {
    if (!currentUser?.id || !audit?.teamMembers) return false;
    return audit.teamMembers.some((member: any) => 
      member.user?.id === currentUser.id && member.role === 'TEAM_LEADER'
    );
  };

  const handleGenerateReport = async () => {
    if (!audit) return;
    
    // Check if user is team leader for this audit
    if (!isTeamLeaderForAudit()) {
      toast.error("Only team leaders can generate reports for this audit.");
      return;
    }
    
    const { accessToken } = useAuthStore.getState();
    if (!accessToken) {
      toast.error("You are not authenticated. Please log in again.");
      return;
    }
    try {
      const response = await generateAuditReport(audit.id, accessToken);
      if (response.document) {
        if (response.message && response.message.toLowerCase().includes('already exists')) {
          toast.info('A report for this audit already exists. You can view it in the Documents section.');
        } else {
          toast.success('Audit report generated successfully!');
        }
        // Redirect to the document
        router.push(`/documents/${response.document.id}`);
      }
    } catch (error: any) {
      console.error('Error generating audit report:', error);
      toast.error(error.message || 'Failed to generate audit report');
    }
  };

  // ===== UTILITY FUNCTIONS =====
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'DRAFT':
        return 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200';
      case 'OPEN':
        return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200';
      case 'IN_PROGRESS':
        return 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200';
      case 'COMPLETED':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'CANCELLED':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      default:
        return 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200';
    }
  };

  const getProgramStatusColor = (status: string) => {
    switch (status) {
      case 'DRAFT':
        return 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200';
      case 'UNDER_REVIEW':
        return 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200';
      case 'APPROVED':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'REJECTED':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      default:
        return 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200';
    }
  };

  // ===== LOADING & ERROR STATES =====
  if (!hydrated) {
    return <LoadingState message="Loading authentication..." />;
  }

  if (isLoading || !hasFetched) {
    return <LoadingState />;
  }

  if (error) {
    return (
      <ErrorState
        title="Error Loading Audit"
        message={error}
        onRetry={() => window.location.reload()}
      />
    );
  }

  if (!audit || !program) {
    return (
      <ErrorState
        title="Audit Data Not Found"
        message="Could not load the necessary audit or program information."
      />
    );
  }

  // ===== MAIN RENDER =====
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        
        {/* Modern Header Section */}
        <div className="mb-8">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400 mb-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => router.push(`/audits/${program.id}`)}
              className="flex items-center gap-2 h-8 px-2 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="h-3 w-3" />
              Back to Program
            </Button>
            <span>/</span>
            <span>Audit Management</span>
          </div>

          {/* Hero Section */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/60 dark:border-slate-800/60 shadow-sm overflow-hidden">
            <div className="bg-gradient-to-r from-[#00A79D] to-[#00B5A3] p-8 text-white">
              <div className="flex items-start justify-between">
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="bg-white/20 p-2 rounded-lg">
                      <Target className="h-6 w-6" />
                    </div>
                    <div>
                      <h1 className="text-3xl font-bold">
                        Audit #{String(audit.auditNo || '')}
                      </h1>
                      <p className="text-white/80 text-lg">
                        {audit.type.replace(/_/g, ' ')}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-6 text-sm">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-white/70" />
                      <span className="text-white/90">Program:</span>
                      <span className="font-medium">{program.title}</span>
                    </div>
                    {audit.auditDateFrom && audit.auditDateTo && (
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-white/70" />
                        <span className="text-white/90">Duration:</span>
                        <span className="font-medium">
                          {format(new Date(audit.auditDateFrom), 'MMM dd')} - {format(new Date(audit.auditDateTo), 'MMM dd, yyyy')}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-4">
                    <Badge className={`${getStatusColor(audit.status)} border-0 font-medium`}>
                      {audit.status}
                    </Badge>
                    <Badge className={`${getProgramStatusColor(program.status)} border-0 font-medium`}>
                      Program: {program.status}
                    </Badge>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-3">
                  {/* Planning Meeting Button */}
                  {userPermissions.canEditAudit && isTeamLeaderForAudit() && (
                    <Button
                      onClick={() => router.push(`/audits/${params.programId}/${params.auditId}/planning-meeting`)}
                      variant="outline"
                      className="bg-white/10 hover:bg-white/20 text-white border-white/30 hover:border-white/50 transition-all duration-200"
                    >
                      <Calendar className="h-4 w-4 mr-2" />
                      Planning Meeting
                    </Button>
                  )}
                  
                  {/* Meeting Buttons */}
                  {userPermissions.canEditAudit && isTeamLeaderForAudit() && (
                    <>
                      <Button
                        onClick={() => router.push(`/audits/${params.programId}/${params.auditId}/opening-meeting`)}
                        variant="outline"
                        className="bg-white/10 hover:bg-white/20 text-white border-white/30 hover:border-white/50 transition-all duration-200"
                      >
                        <Users className="h-4 w-4 mr-2" />
                        Opening Meeting
                      </Button>
                      
                      <Button
                        onClick={() => router.push(`/audits/${params.programId}/${params.auditId}/closing-meeting`)}
                        variant="outline"
                        className="bg-white/10 hover:bg-white/20 text-white border-white/30 hover:border-white/50 transition-all duration-200"
                      >
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Closing Meeting
                      </Button>
                    </>
                  )}
                  
                  {/* Report Generation Button */}
                  {userPermissions.canEditAudit && isTeamLeaderForAudit() && (
                    <Button
                      onClick={handleGenerateReport}
                      variant="outline"
                      className="bg-white/10 hover:bg-white/20 text-white border-white/30 hover:border-white/50 transition-all duration-200"
                    >
                      <BarChart3 className="h-4 w-4 mr-2" />
                      Generate Report
                    </Button>
                  )}
                  
                  {userPermissions.canEditAudit && (
                    <Button
                      onClick={handleEdit}
                      variant="outline"
                      className="bg-white/10 hover:bg-white/20 text-white border-white/30 hover:border-white/50 transition-all duration-200"
                    >
                      <Edit className="h-4 w-4 mr-2" />
                      Edit
                    </Button>
                  )}
                  
                  {userPermissions.canEditAudit && (
                    <Button
                      variant="outline"
                      onClick={handleDeleteAudit}
                      disabled={isDeleting}
                      className="bg-red-500/10 hover:bg-red-500/20 text-white border-red-500/30 hover:border-red-500/50 transition-all duration-200"
                    >
                      {isDeleting ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4 mr-2" />
                      )}
                      {isDeleting ? "Deleting..." : "Delete"}
                    </Button>
                  )}
                </div>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="p-6 bg-slate-50/50 dark:bg-slate-900/50 border-t border-slate-200/60 dark:border-slate-800/60">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="flex items-center gap-3">
                  <div className="bg-blue-100 dark:bg-blue-900/30 p-2 rounded-lg">
                    <MapPin className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-600 dark:text-slate-400">Scope Areas</p>
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      {(() => {
                        if (Array.isArray(audit.scope)) {
                          return audit.scope.length;
                        }
                        if (typeof audit.scope === 'string' && audit.scope) {
                          return (audit.scope as string).split(',').length;
                        }
                        return 0;
                      })()}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="bg-green-100 dark:bg-green-900/30 p-2 rounded-lg">
                    <Users className="h-5 w-5 text-green-600 dark:text-green-400" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-600 dark:text-slate-400">Team Members</p>
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      {audit.teamMembers?.length || 0}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="bg-purple-100 dark:bg-purple-900/30 p-2 rounded-lg">
                    <CheckSquare className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-600 dark:text-slate-400">Objectives</p>
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      {(() => {
                        if (Array.isArray(audit.objectives)) {
                          return audit.objectives.length;
                        }
                        if (typeof audit.objectives === 'string' && audit.objectives) {
                          return (audit.objectives as string).split(',').length;
                        }
                        return 0;
                      })()}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="bg-amber-100 dark:bg-amber-900/30 p-2 rounded-lg">
                    <ClipboardList className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-600 dark:text-slate-400">Checklists</p>
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      0 {/* We'll populate this when we integrate checklist API */}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Approval Banner for Principal */}
        {userPermissions.isPrincipal && userPermissions.isUnderReview && (
          <div className="mb-6">
            <ApprovalBanner
              onApprove={() => setIsApproveModalOpen(true)}
              onDecline={handleDecline}
            />
          </div>
        )}

        {/* Pending Appointment Banner */}
        {userPermissions.hasPendingAppointment && (
          <div className="mb-6">
            <PendingAppointmentBanner onRespondNow={handleRespondNow} />
          </div>
        )}

        {/* Modern Tabs Section */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/60 dark:border-slate-800/60 shadow-sm overflow-hidden">
          <Tabs value={tab} onValueChange={setTab} className="w-full">
            <TabsList className="grid w-full grid-cols-4 bg-slate-50/50 dark:bg-slate-900/50 border-b border-slate-200/60 dark:border-slate-800/60 h-14 rounded-none">
              <TabsTrigger 
                value="overview"
                className="flex items-center gap-3 h-12 data-[state=active]:bg-[#00A79D] data-[state=active]:text-white data-[state=active]:shadow-sm transition-all"
              >
                <Target className="h-4 w-4" />
                Overview
              </TabsTrigger>
              <TabsTrigger 
                value="details"
                className="flex items-center gap-3 h-12 data-[state=active]:bg-[#00A79D] data-[state=active]:text-white data-[state=active]:shadow-sm transition-all"
              >
                <FileText className="h-4 w-4" />
                Details
              </TabsTrigger>
              <TabsTrigger 
                value="team"
                className="flex items-center gap-3 h-12 data-[state=active]:bg-[#00A79D] data-[state=active]:text-white data-[state=active]:shadow-sm transition-all"
              >
                <Users className="h-4 w-4" />
                Team & Checklists
              </TabsTrigger>
              <TabsTrigger 
                value="schedule"
                className="flex items-center gap-3 h-12 data-[state=active]:bg-[#00A79D] data-[state=active]:text-white data-[state=active]:shadow-sm transition-all"
              >
                <Calendar className="h-4 w-4" />
                Schedule
              </TabsTrigger>
            </TabsList>

            <div className="p-8">
              <TabsContent value="overview" className="mt-0 space-y-6">
                {/* Overview content with modern cards */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Objectives Card */}
                  <Card className="border-slate-200/60 dark:border-slate-800/60 shadow-sm">
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center gap-2 text-lg">
                        <div className="bg-blue-100 dark:bg-blue-900/30 p-2 rounded-lg">
                          <Target className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                        </div>
                        Audit Objectives
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {Array.isArray(audit.objectives) ? (
                          audit.objectives.map((obj, idx) => (
                            <div key={idx} className="flex items-start gap-2">
                              <CheckCircle className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                              <span className="text-sm text-slate-700 dark:text-slate-300">{obj}</span>
                            </div>
                          ))
                        ) : (
                          <p className="text-sm text-slate-600 dark:text-slate-400">
                            {audit.objectives || "No objectives defined"}
                          </p>
                        )}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Scope Card */}
                  <Card className="border-slate-200/60 dark:border-slate-800/60 shadow-sm">
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center gap-2 text-lg">
                        <div className="bg-green-100 dark:bg-green-900/30 p-2 rounded-lg">
                          <MapPin className="h-5 w-5 text-green-600 dark:text-green-400" />
                        </div>
                        Audit Scope
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex flex-wrap gap-2">
                        {(() => {
                          if (Array.isArray(audit.scope)) {
                            return audit.scope.map((scope: string, idx: number) => (
                              <Badge key={idx} variant="secondary" className="bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800">
                                {scope}
                              </Badge>
                            ));
                          }
                          if (typeof audit.scope === 'string' && audit.scope) {
                            return (audit.scope as string).split(',').map((scope: string, idx: number) => (
                              <Badge key={idx} variant="secondary" className="bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800">
                                {scope.trim()}
                              </Badge>
                            ));
                          }
                          return (
                            <span className="text-sm text-slate-600 dark:text-slate-400">No scope defined</span>
                          );
                        })()}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Criteria Card */}
                  <Card className="border-slate-200/60 dark:border-slate-800/60 shadow-sm">
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center gap-2 text-lg">
                        <div className="bg-purple-100 dark:bg-purple-900/30 p-2 rounded-lg">
                          <CheckSquare className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                        </div>
                        Audit Criteria
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {Array.isArray(audit.criteria) ? (
                          audit.criteria.map((criteria, idx) => (
                            <div key={idx} className="flex items-start gap-2">
                              <CheckCircle className="h-4 w-4 text-purple-500 mt-0.5 flex-shrink-0" />
                              <span className="text-sm text-slate-700 dark:text-slate-300">{criteria}</span>
                            </div>
                          ))
                        ) : (
                          <p className="text-sm text-slate-600 dark:text-slate-400">
                            {audit.criteria || "No criteria defined"}
                          </p>
                        )}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Methods Card */}
                  <Card className="border-slate-200/60 dark:border-slate-800/60 shadow-sm">
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center gap-2 text-lg">
                        <div className="bg-amber-100 dark:bg-amber-900/30 p-2 rounded-lg">
                          <ClipboardList className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                        </div>
                        Audit Methods
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {Array.isArray(audit.methods) ? (
                          audit.methods.map((method, idx) => (
                            <div key={idx} className="flex items-start gap-2">
                              <CheckCircle className="h-4 w-4 text-amber-500 mt-0.5 flex-shrink-0" />
                              <span className="text-sm text-slate-700 dark:text-slate-300">{method}</span>
                            </div>
                          ))
                        ) : (
                          <p className="text-sm text-slate-600 dark:text-slate-400">
                            {audit.methods || "No methods defined"}
                          </p>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              <TabsContent value="details" className="mt-0">
                <AuditDetailsForm 
                  audit={audit}
                  onSave={async () => {
                    toast.success("Audit details updated successfully!");
                    // Refresh data if needed
                  }}
                  canEdit={userPermissions.canEditAudit}
                />
              </TabsContent>

              <TabsContent value="team" className="mt-0">
                <EnhancedTeamManagement 
                  audit={audit}
                  program={program}
                  currentUser={currentUser}
                  onUpdate={refreshData}
                  canEdit={userPermissions.canManageTeam}
                />
              </TabsContent>

              <TabsContent value="schedule" className="mt-0">
                <DateScheduling 
                  audit={audit}
                  onUpdate={async () => {
                    toast.success("Schedule updated successfully!");
                    // Refresh data if needed
                  }}
                  canEdit={userPermissions.canEditAudit}
                />
              </TabsContent>
            </div>
          </Tabs>
        </div>

        {/* Approve Modal */}
        <Dialog open={isApproveModalOpen} onOpenChange={setIsApproveModalOpen}>
          <DialogContent className="max-w-md border border-slate-200/60 bg-white/95 dark:bg-slate-800/95 backdrop-blur-sm">
            <DialogHeader>
              <DialogTitle className="text-slate-900 dark:text-slate-100">
                Approve Audit Program
              </DialogTitle>
              <DialogDescription className="text-slate-600 dark:text-slate-400">
                Please provide an approval comment (optional).
              </DialogDescription>
            </DialogHeader>
            <Textarea
              value={approvalComment}
              onChange={(e) => setApprovalComment(e.target.value)}
              placeholder="Enter approval comment (optional)"
              className="min-h-[80px] border-slate-200 dark:border-slate-700"
              disabled={isApproving}
            />
            <DialogFooter>
              <Button 
                variant="outline" 
                onClick={() => setIsApproveModalOpen(false)} 
                disabled={isApproving}
                className="border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </Button>
              <Button 
                onClick={handleApprove} 
                disabled={isApproving}
                className="bg-[#00A79D] hover:bg-[#00A79D]/90 text-white"
              >
                {isApproving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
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

        {/* Decline Modal */}
        <Dialog open={isDeclineModalOpen} onOpenChange={setIsDeclineModalOpen}>
          <DialogContent className="max-w-md border border-slate-200/60 bg-white/95 dark:bg-slate-800/95 backdrop-blur-sm">
            <DialogHeader>
              <DialogTitle className="text-slate-900 dark:text-slate-100">
                Reject Audit Program
              </DialogTitle>
              <DialogDescription className="text-slate-600 dark:text-slate-400">
                Please provide a reason for rejection.
              </DialogDescription>
            </DialogHeader>
            <Textarea
              value={declineReason}
              onChange={(e) => setDeclineReason(e.target.value)}
              placeholder="Enter rejection reason (required)"
              className="min-h-[80px] border-slate-200 dark:border-slate-700"
              required
            />
            <DialogFooter>
              <Button 
                variant="outline" 
                onClick={() => setIsDeclineModalOpen(false)}
                className="border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </Button>
              <Button 
                onClick={handleDeclineConfirm}
                disabled={!declineReason.trim()}
                className="bg-[#EF8201] hover:bg-[#EF8201]/90 text-white"
              >
                Reject Program
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
