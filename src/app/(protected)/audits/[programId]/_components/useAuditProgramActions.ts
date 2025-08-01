import { useState } from "react";
import { auditProgramService, CreateAuditData } from "@/api/auditProgramService";
import { sendGeneralAuditNotification } from "@/api/auditService";
import { useAuditStore } from "@/store/auditStore";
import { toast } from "sonner";
import { useAuth } from "@/context/auth-context";

export function useAuditProgramActions(program: any) {
  const { setCurrentProgram } = useAuditStore();
  const { token: accessToken } = useAuth();
  const [isCommitting, setIsCommitting] = useState(false);
  const [isApproving, setIsApproving] = useState(false);
  const [isDeclining, setIsDeclining] = useState(false);
  const [isNotifying, setIsNotifying] = useState(false);

  const refreshProgramData = async () => {
    console.debug('[refreshProgramData] Called for program id:', program.id);
    try {
      const response = await auditProgramService.getAuditProgramById(program.id);
      setCurrentProgram(response.auditProgram);
      console.debug('[refreshProgramData] Program set in store:', response.auditProgram);
    } catch (error) {
      console.error('Error refreshing program data:', error);
    }
  };

  const handleAddAudit = async (auditData: CreateAuditData, onSuccess: () => void) => {
    console.debug('[handleAddAudit] Called with data:', auditData);
    try {
      const response = await auditProgramService.createAudit(auditData);
      const newAudit = response.audit;
      toast.success("Audit added successfully!");
      setCurrentProgram({
        ...program,
        audits: [...(program.audits || []), newAudit],
      });
      console.debug('[handleAddAudit] New audit added to store:', newAudit);
      onSuccess();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to add audit");
    }
  };

  const handleCommitProgram = async () => {
    if (!program.audits || program.audits.length === 0) {
      toast.error("Cannot commit program without audits");
      return;
    }

    // Validate that audits have required information
    const incompleteAudits = program.audits.filter((audit: any) => {
      const hasObjectives = audit.objectives && 
        (Array.isArray(audit.objectives) ? audit.objectives.length > 0 : audit.objectives.trim());
      const hasScope = audit.scope && 
        (Array.isArray(audit.scope) ? audit.scope.length > 0 : audit.scope.trim());
      const hasCriteria = audit.criteria && 
        (Array.isArray(audit.criteria) ? audit.criteria.length > 0 : audit.criteria.trim());
      const hasMethods = audit.methods && 
        (Array.isArray(audit.methods) ? audit.methods.length > 0 : audit.methods.trim());
      const hasDates = audit.auditDateFrom && audit.auditDateTo;

      return !hasObjectives || !hasScope || !hasCriteria || !hasMethods || !hasDates;
    });

    if (incompleteAudits.length > 0) {
      toast.error(`Cannot commit program. ${incompleteAudits.length} audit(s) are incomplete. Please fill in all required fields.`);
      return;
    }

    try {
      setIsCommitting(true);
      const response = await auditProgramService.commitAuditProgram(program.id);
      toast.success("Audit program committed for approval!");
      if (response.auditProgram && response.auditProgram.audits) {
        setCurrentProgram(response.auditProgram);
      } else {
        await refreshProgramData();
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to commit program");
    } finally {
      setIsCommitting(false);
    }
  };

  const handleApprove = async (approvalComment: string, onSuccess: () => void) => {
    setIsApproving(true);
    try {
      const response = await auditProgramService.approveAuditProgram(program.id, approvalComment);
      toast.success("Program approved successfully!");
      onSuccess();
      if (response.auditProgram && response.auditProgram.audits) {
        setCurrentProgram(response.auditProgram);
      } else {
        await refreshProgramData();
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to approve program");
    } finally {
      setIsApproving(false);
    }
  };

  const handleDecline = async (declineComment: string, onSuccess: () => void) => {
    setIsDeclining(true);
    try {
      const response = await auditProgramService.rejectAuditProgram(program.id, declineComment);
      toast.success("Program declined successfully!");
      onSuccess();
      if (response.auditProgram && response.auditProgram.audits) {
        setCurrentProgram(response.auditProgram);
      } else {
        await refreshProgramData();
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to decline program");
    } finally {
      setIsDeclining(false);
    }
  };

  const handleGeneralAuditNotification = async (audit: any, onSuccess: () => void) => {
    if (!accessToken) {
      toast.error('Authentication required. Please log in again.');
      return;
    }
    setIsNotifying(true);
    try {
      await sendGeneralAuditNotification(audit.id, accessToken);
      toast.success('General Audit Notification sent!');
      onSuccess();
    } catch (error: any) {
      // Check if it's the idempotency error and show a more specific message
      if (error.message?.includes('already sent recently')) {
        toast.error('Notification already sent recently. Please wait before sending again.');
      } else {
        toast.error(error.message || 'Failed to send notification');
      }
    } finally {
      setIsNotifying(false);
    }
  };

  return {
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
  };
} 