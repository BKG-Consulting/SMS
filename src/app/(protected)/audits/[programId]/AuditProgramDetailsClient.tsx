"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Plus, 
  Calendar, 
  Users, 
  Target, 
  CheckCircle, 
  Clock, 
  AlertCircle,
  FileText,
  ArrowLeft,
  Edit,
  Trash2,
  Eye,
  Send,
  Bell
} from "lucide-react";
import { toast } from "sonner";
import { auditProgramService, convertRawAudit, RawAudit, RawAuditProgram } from "@/api/auditProgramService";
import { useAuthStore } from "@/store/authStore";
import { useAuditStore } from "@/store/auditStore";
import { AddAuditModal } from "./_components/AddAuditModal";
import { CreateAuditData } from "@/api/auditProgramService";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription, DialogClose } from "@/components/ui/dialog";
import { Timeline, TimelineItem } from "@/components/ui/timeline";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { AuditProgramHeader } from "./_components/AuditProgramHeader";
import { ProgramObjectivesCard } from "./_components/ProgramObjectivesCard";
import { AuditsTable } from "./_components/AuditsTable";
import { ProgramStatsCard } from "./_components/ProgramStatsCard";
import { ProgramInfoCard } from "./_components/ProgramInfoCard";
import { QuickActionsCard } from "./_components/QuickActionsCard";
import { useAuditProgramActions } from "./_components/useAuditProgramActions";
import ProgramHistoryModal from "./_components/ProgramHistoryModal";
import { ApproveProgramDialog } from "./_components/ApproveProgramDialog";
import { DeclineProgramDialog } from "./_components/DeclineProgramDialog";
import { AuditDetailsModal } from "./_components/AuditDetailsModal";

interface AuditProgramDetailsClientProps {
  program: any;
}

// Local conversion for AuditProgram if not exported
function convertRawAuditProgram(raw: RawAuditProgram) {
  return {
    id: raw.id,
    title: raw.title,
    objectives: raw.objectives,
    status: raw.status,
    tenantId: raw.tenantId,
    createdById: raw.createdById,
    committedAt: raw.committedAt,
    approvedById: raw.approvedById,
    approvedAt: raw.approvedAt,
    approvalComment: raw.approvalComment,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
    createdBy: raw.createdBy,
    approvedBy: raw.approvedBy,
    tenant: raw.tenant,
    audits: raw.audits ? raw.audits.map(convertRawAudit) : undefined,
  };
}

function ensureArray<T>(arr: T[] | undefined): T[] {
  return Array.isArray(arr) ? arr : [];
}

export default function AuditProgramDetailsClient({ program }: AuditProgramDetailsClientProps) {
  const router = useRouter();
  const { user } = useAuthStore();

  const [isAddAuditModalOpen, setIsAddAuditModalOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isApproveModalOpen, setIsApproveModalOpen] = useState(false);
  const [approvalComment, setApprovalComment] = useState("");
  const [isDeclineModalOpen, setIsDeclineModalOpen] = useState(false);
  const [declineComment, setDeclineComment] = useState("");
  const [notifyAuditId, setNotifyAuditId] = useState<string | null>(null);
  const [selectedAuditForReview, setSelectedAuditForReview] = useState<any>(null);
  const [isAuditDetailsModalOpen, setIsAuditDetailsModalOpen] = useState(false);

  // Memoized user roles and permissions
  const { userRoles, isMR, isPrincipal, isAuditor, validatedProgram } = useMemo(() => {
    const userRoles = user?.roles?.map((r: any) => r.name) || [];
    const isMR = userRoles.includes('MR');
    const isPrincipal = userRoles.includes('Principal');
    const isAuditor = userRoles.includes('AUDITOR') || userRoles.includes('HOD AUDITOR');

    // Validate and normalize program data
    const validatedProgram = program ? {
      ...program,
      id: program.id || '',
      title: program.title || '',
      status: program.status || 'DRAFT',
      objectives: program.objectives || '',
      audits: Array.isArray(program.audits) ? program.audits.map((audit: any) => ({
        ...audit,
        id: audit.id || '',
        auditNo: audit.auditNo || 0,
        type: audit.type || '',
        objectives: audit.objectives || [],
        scope: audit.scope || [],
        criteria: audit.criteria || [],
        methods: audit.methods || [],
        status: audit.status || 'DRAFT',
        auditDateFrom: audit.auditDateFrom || null,
        auditDateTo: audit.auditDateTo || null,
      })) : []
    } : null;

    return {
      userRoles,
      isMR,
      isPrincipal,
      isAuditor,
      validatedProgram
    };
  }, [user?.roles, program]);

  const {
    isCommitting,
    isApproving,
    isDeclining,
    isNotifying,
    handleAddAudit,
    handleCommitProgram,
    handleApprove,
    handleDecline,
    handleGeneralAuditNotification,
    refreshProgramData,
  } = useAuditProgramActions(validatedProgram);

  const handleAuditClick = (audit: any) => {
    if (isPrincipal && validatedProgram?.status === 'UNDER_REVIEW') {
      // For Principal reviewing, show audit details modal
      setSelectedAuditForReview(audit);
      setIsAuditDetailsModalOpen(true);
    } else {
      // For MR and AUDITOR, navigate to audit details page
      router.push(`/audits/${validatedProgram?.id}/${audit.id}`);
    }
  };

  // When fetching or mapping audits/programs, convert them strictly
  const strictProgram = convertRawAuditProgram(program as RawAuditProgram);
  const auditsArray: any[] = Array.isArray(strictProgram.audits) ? strictProgram.audits : [];

  // Early return if program data is not ready
  if (!strictProgram) {
    return (
      <div className="container mx-auto py-6 space-y-6">
        <Card className="border border-slate-200/60 shadow-sm bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-xl">
          <CardContent className="flex items-center justify-center py-12">
            <div className="flex items-center space-x-2">
              <div className="w-6 h-6 border-2 border-slate-300 border-t-[#00A79D] dark:border-slate-600 dark:border-t-[#00A79D] rounded-full animate-spin" />
              <span className="text-slate-600 dark:text-slate-400 font-medium">Loading program data...</span>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header */}
      <AuditProgramHeader
        program={strictProgram}
        userRoles={userRoles}
        isMR={isMR}
        isPrincipal={isPrincipal}
        onBack={() => router.push("/audits")}
        onAddAudit={() => setIsAddAuditModalOpen(true)}
        onEditProgram={() => {}}
        onCommitProgram={handleCommitProgram}
        isCommitting={isCommitting}
        onApprove={() => setIsApproveModalOpen(true)}
        onDecline={() => setIsDeclineModalOpen(true)}
      />
      <div className="border-t border-slate-200/60 dark:border-slate-700/60 my-6"></div>
      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Program Details & Audits */}
        <div className="lg:col-span-2 space-y-6">
          <ProgramObjectivesCard objectives={strictProgram.objectives} />
          <AuditsTable
            audits={auditsArray}
            program={strictProgram}
            userRoles={userRoles}
            isMR={isMR}
            isPrincipal={isPrincipal}
            onAddAudit={() => setIsAddAuditModalOpen(true)}
            onAuditClick={handleAuditClick}
            onGeneralNotification={audit => handleGeneralAuditNotification(audit, () => setNotifyAuditId(null))}
            notifyAuditId={notifyAuditId}
            setNotifyAuditId={setNotifyAuditId}
            isNotifying={isNotifying}
          />
        </div>
        {/* Sidebar */}
        <div className="space-y-6">
          <ProgramStatsCard audits={auditsArray} />
          <ProgramInfoCard program={strictProgram} />
          <QuickActionsCard
            isMR={isMR}
            program={strictProgram}
            onAddAudit={() => setIsAddAuditModalOpen(true)}
            onEditProgram={() => {}}
            onViewHistory={() => setIsHistoryOpen(true)}
          />
        </div>
      </div>
      {/* Modals remain as in the original file */}
      <AddAuditModal
        isOpen={isAddAuditModalOpen}
        onClose={() => setIsAddAuditModalOpen(false)}
        onSubmit={(auditData) => handleAddAudit(auditData, () => setIsAddAuditModalOpen(false))}
        programId={strictProgram.id}
        existingAudits={strictProgram.audits ?? []}
      />
      <ProgramHistoryModal open={isHistoryOpen} onOpenChange={setIsHistoryOpen} programId={strictProgram.id} />
      <ApproveProgramDialog
        open={isApproveModalOpen}
        onOpenChange={setIsApproveModalOpen}
        approvalComment={approvalComment}
        setApprovalComment={setApprovalComment}
        isApproving={isApproving}
        onApprove={() => handleApprove(approvalComment, () => {
          setIsApproveModalOpen(false);
          setApprovalComment("");
        })}
        program={strictProgram}
      />
      <DeclineProgramDialog
        open={isDeclineModalOpen}
        onOpenChange={setIsDeclineModalOpen}
        declineComment={declineComment}
        setDeclineComment={setDeclineComment}
        isDeclining={isDeclining}
        onDecline={() => handleDecline(declineComment, () => {
          setIsDeclineModalOpen(false);
          setDeclineComment("");
        })}
        program={strictProgram}
      />
      
      {/* Audit Details Modal for Principal Review */}
      <AuditDetailsModal
        isOpen={isAuditDetailsModalOpen}
        onClose={() => {
          setIsAuditDetailsModalOpen(false);
          setSelectedAuditForReview(null);
        }}
        audit={selectedAuditForReview}
        program={strictProgram}
      />
    </div>
  );
} 