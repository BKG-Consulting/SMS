"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { 
  Target, 
  Users, 
  Calendar,
  Loader2,
  CheckCircle
} from "lucide-react";
import { toast } from "sonner";

// Types
import { Audit, AuditProgram } from "@/types/audit";

// Custom Hook
import { useAuditManagement } from "@/hooks/useAuditManagement";

// Components
import { LoadingState } from "./_components/LoadingState";
import { ErrorState } from "./_components/ErrorState";
import { AuditHeader } from "./_components/AuditHeader";
import { PendingAppointmentBanner } from "./_components/PendingAppointmentBanner";
import { ApprovalBanner } from "./_components/ApprovalBanner";
import AuditDetailsForm from "./_components/AuditDetailsForm";
import TeamManagement from "./_components/TeamManagement";
import DateScheduling from "./_components/DateScheduling";
import { auditProgramService } from "@/api/auditProgramService";

interface AuditManagementClientProps {
  params: {
    programId: string;
    auditId: string;
  };
  initialAudit: Audit;
  initialProgram: AuditProgram;
}

export default function AuditManagementClient({ 
  params, 
  initialAudit, 
  initialProgram 
}: AuditManagementClientProps) {
  const router = useRouter();
  const [tab, setTab] = useState("details");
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
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Header */}
        <AuditHeader
          audit={audit}
          program={program}
          userPermissions={userPermissions}
          isDeleting={isDeleting}
          onDelete={handleDeleteAudit}
          onEdit={handleEdit}
          onStartExecution={handleStartExecution}
        />

        {/* Approval Banner for Principal */}
        {userPermissions.isPrincipal && userPermissions.isUnderReview && (
          <ApprovalBanner
            onApprove={() => setIsApproveModalOpen(true)}
            onDecline={handleDecline}
          />
        )}

        {/* Pending Appointment Banner */}
        {userPermissions.hasPendingAppointment && (
          <PendingAppointmentBanner onRespondNow={handleRespondNow} />
        )}

        {/* Main Content */}
        <Card className="border border-slate-200/60 shadow-sm bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-xl overflow-hidden">
          <Tabs value={tab} onValueChange={setTab} className="w-full">
            <TabsList className="grid w-full grid-cols-3 bg-slate-100/50 dark:bg-slate-800/50 border-b border-slate-200/60 dark:border-slate-700/60">
              <TabsTrigger 
                value="details"
                className="flex items-center gap-2 data-[state=active]:bg-[#00A79D] data-[state=active]:text-white"
              >
                <Target className="h-4 w-4" />
                Details
              </TabsTrigger>
              <TabsTrigger 
                value="team"
                className="flex items-center gap-2 data-[state=active]:bg-[#00A79D] data-[state=active]:text-white"
              >
                <Users className="h-4 w-4" />
                Team
              </TabsTrigger>
              <TabsTrigger 
                value="schedule"
                className="flex items-center gap-2 data-[state=active]:bg-[#00A79D] data-[state=active]:text-white"
              >
                <Calendar className="h-4 w-4" />
                Schedule
              </TabsTrigger>
            </TabsList>

            <div className="p-6">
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
                <TeamManagement 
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
        </Card>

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
