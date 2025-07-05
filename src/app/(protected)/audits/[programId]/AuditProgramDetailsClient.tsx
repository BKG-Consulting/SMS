"use client";

import { useState, useEffect } from "react";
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
import { auditProgramService } from "@/api/auditProgramService";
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

export default function AuditProgramDetailsClient({ program }: AuditProgramDetailsClientProps) {
  const router = useRouter();
  const { user } = useAuthStore();
  const { setProgram } = useAuditStore();
  const [isAddAuditModalOpen, setIsAddAuditModalOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isApproveModalOpen, setIsApproveModalOpen] = useState(false);
  const [approvalComment, setApprovalComment] = useState("");
  const [isDeclineModalOpen, setIsDeclineModalOpen] = useState(false);
  const [declineComment, setDeclineComment] = useState("");
  const [notifyAuditId, setNotifyAuditId] = useState<string | null>(null);
  const [selectedAuditForReview, setSelectedAuditForReview] = useState<any>(null);
  const [isAuditDetailsModalOpen, setIsAuditDetailsModalOpen] = useState(false);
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
  } = useAuditProgramActions(program);

  const userRoles = user?.roles?.map((r: any) => r.name) || [];
  const isMR = userRoles.includes('MR');
  const isPrincipal = userRoles.includes('Principal');

  const handleAuditClick = (audit: any) => {
    if (isPrincipal && program.status === 'UNDER_REVIEW') {
      // For Principal reviewing, show audit details modal
      setSelectedAuditForReview(audit);
      setIsAuditDetailsModalOpen(true);
    } else {
      // For MR and AUDITOR, navigate to audit details page
      router.push(`/audits/${program.id}/${audit.id}`);
    }
  };

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header */}
      <AuditProgramHeader
        program={program}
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
      <div className="border-t border-gray-200 my-6"></div>
      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Program Details & Audits */}
        <div className="lg:col-span-2 space-y-6">
          <ProgramObjectivesCard objectives={program.objectives} />
          <AuditsTable
            audits={program.audits}
            program={program}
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
          <ProgramStatsCard audits={program.audits} />
          <ProgramInfoCard program={program} />
          <QuickActionsCard
            isMR={isMR}
            program={program}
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
        programId={program.id}
        existingAudits={program.audits}
      />
      <ProgramHistoryModal open={isHistoryOpen} onOpenChange={setIsHistoryOpen} programId={program.id} />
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
        program={program}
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
        program={program}
      />
      
      {/* Audit Details Modal for Principal Review */}
      <AuditDetailsModal
        isOpen={isAuditDetailsModalOpen}
        onClose={() => {
          setIsAuditDetailsModalOpen(false);
          setSelectedAuditForReview(null);
        }}
        audit={selectedAuditForReview}
        program={program}
      />
    </div>
  );
} 