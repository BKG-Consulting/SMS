import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { io, Socket } from 'socket.io-client';
import { 
  Audit, 
  AuditProgram, 
  User, 
  UserPermissions, 
  AuditValidation,
  AuditManagementState,
  AuditManagementActions,
  TeamAppointmentResponse
} from '@/types/audit';
import { auditProgramService } from '@/api/auditProgramService';
import { getAuditById } from '@/api/auditService';
import { useAuthStore } from '@/store/authStore';
import { roleCheck } from '@/utils/roleUtils';

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://dualdauth.onrender.com";

export interface UseAuditManagementProps {
  programId: string;
  auditId: string;
  initialAudit: Audit;
  initialProgram: AuditProgram;
}

export function useAuditManagement({ 
  programId, 
  auditId, 
  initialAudit, 
  initialProgram 
}: UseAuditManagementProps) {
  const router = useRouter();
  const { user: currentUser, accessToken, isAuthenticated, hydrated } = useAuthStore();
  const socketRef = useRef<Socket | null>(null);

  // ===== STATE MANAGEMENT =====
  const [state, setState] = useState<AuditManagementState>({
    audit: null,
    program: null,
    isLoading: true,
    error: null,
    hasFetched: false,
  });

  const [isDeleting, setIsDeleting] = useState(false);
  const [isApproveModalOpen, setIsApproveModalOpen] = useState(false);
  const [approvalComment, setApprovalComment] = useState("");
  const [isApproving, setIsApproving] = useState(false);
  const [declineReason, setDeclineReason] = useState("");
  const [responding, setResponding] = useState(false);

  // ===== DERIVED STATE =====
  const isMR = roleCheck(currentUser, 'MR');
  const isPrincipal = currentUser?.roles?.find((r: any) => r.name === 'Principal');
  const isTeamLeader = state.audit?.teamMembers?.find((m) => 
    m.role === "TEAM_LEADER" && m.user.id === currentUser?.id
  );
  const canEditAudit = isMR && state.program?.status === 'DRAFT';
  const canManageTeam = isMR && (state.program?.status === 'DRAFT' || state.program?.status === 'APPROVED');
  const isUnderReview = state.program?.status === 'UNDER_REVIEW';

  // Find current user's team membership
  const myTeamMembership = state.audit?.teamMembers?.find((m) => m.user.id === currentUser?.id);
  const hasPendingAppointment = !!(myTeamMembership && myTeamMembership.status === "PENDING");

  const userPermissions: UserPermissions = {
    isMR,
    isPrincipal,
    isTeamLeader: !!isTeamLeader,
    canEditAudit,
    canManageTeam,
    isUnderReview,
    hasPendingAppointment,
  };

  // ===== VALIDATION LOGIC =====
  const validateAudit = useCallback((audit: Audit): AuditValidation => {
    const hasObjectives = audit.objectives && audit.objectives.length > 0;
    const hasScope = audit.scope && audit.scope.length > 0;
    const hasCriteria = audit.criteria && audit.criteria.length > 0;
    const hasMethods = audit.methods && audit.methods.length > 0;
    const hasDates = !!(audit.auditDateFrom && audit.auditDateTo);

    return {
      isValid: hasObjectives && hasScope && hasCriteria && hasMethods && hasDates,
      hasObjectives,
      hasScope,
      hasCriteria,
      hasMethods,
      hasDates,
    };
  }, []);

  // ===== STATE ACTIONS =====
  const setAudit = useCallback((audit: Audit | null) => {
    setState(prev => ({ ...prev, audit }));
  }, []);

  const setProgram = useCallback((program: AuditProgram | null) => {
    setState(prev => ({ ...prev, program }));
  }, []);

  const setIsLoading = useCallback((loading: boolean) => {
    setState(prev => ({ ...prev, isLoading: loading }));
  }, []);

  const setError = useCallback((error: string | null) => {
    setState(prev => ({ ...prev, error }));
  }, []);

  const setHasFetched = useCallback((fetched: boolean) => {
    setState(prev => ({ ...prev, hasFetched: fetched }));
  }, []);

  const clearState = useCallback(() => {
    setState({
      audit: null,
      program: null,
      isLoading: false,
      error: null,
      hasFetched: false,
    });
  }, []);

  // ===== DATA FETCHING =====
  const fetchData = useCallback(async () => {
    if (!auditId || !programId) {
      setError('Missing audit or program ID.');
      setIsLoading(false);
      setHasFetched(true);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Use the correct API service methods
      const [auditResponse, programResponse] = await Promise.all([
        getAuditById(auditId, accessToken!),
        auditProgramService.getAuditProgramById(programId)
      ]);

      setAudit(auditResponse.audit);
      setProgram(programResponse.auditProgram);
    } catch (err: any) {
      const errorMessage = err.message || 'Failed to load audit data.';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
      setHasFetched(true);
    }
  }, [auditId, programId, accessToken, setAudit, setProgram, setIsLoading, setError, setHasFetched]);

  const refreshData = useCallback(async () => {
    toast.info("Refreshing data...");
    await fetchData();
  }, [fetchData]);

  // ===== BUSINESS LOGIC =====
  const handleDeleteAudit = useCallback(async () => {
    if (!state.audit || !confirm('Are you sure you want to delete this audit? This action cannot be undone.')) {
      return;
    }

    try {
      setIsDeleting(true);
      await auditProgramService.deleteAudit(state.audit.id);
      toast.success('Audit deleted successfully');
      router.push(`/audits/${state.program?.id || programId}`);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to delete audit');
    } finally {
      setIsDeleting(false);
    }
  }, [state.audit, state.program, programId, router]);

  const handleApprove = useCallback(async () => {
    if (!state.program) {
      toast.error("Program data not available");
      return;
    }

    setIsApproving(true);
    try {
      await auditProgramService.approveAuditProgram(state.program.id, approvalComment);
      toast.success("Program approved successfully!");
      setIsApproveModalOpen(false);
      setApprovalComment("");
      await refreshData();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to approve program");
    } finally {
      setIsApproving(false);
    }
  }, [state.program, approvalComment, refreshData]);

  const handleRespond = useCallback(async (status: "ACCEPTED" | "DECLINED") => {
    if (!state.audit) {
      toast.error("Audit data not available");
      return;
    }

    try {
      setResponding(true);
      await auditProgramService.respondToTeamAppointment(
        state.audit.id, 
        currentUser!.id, 
        status, 
        status === "DECLINED" ? declineReason : undefined
      );
      toast.success(`You have ${status === "ACCEPTED" ? "accepted" : "declined"} the appointment.`);
      setDeclineReason("");
      await refreshData();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to respond to appointment.");
    } finally {
      setResponding(false);
    }
  }, [state.audit, currentUser, declineReason, refreshData]);

  // ===== SOCKET MANAGEMENT =====
  useEffect(() => {
    if (!state.audit?.id || !currentUser?.id || !accessToken) return;

    // Clean up previous socket
    if (socketRef.current) {
      socketRef.current.disconnect();
    }

    // Connect to socket
    const socket = io(API_URL, {
      query: {
        tenantId: currentUser.tenantId,
        userId: currentUser.id,
      },
      auth: { token: accessToken },
      transports: ["websocket"],
      reconnection: true,
    });

    socketRef.current = socket;

    // Join the audit room
    socket.emit("join", { room: `audit:${state.audit.id}` });

    // Listen for team appointment responses
    socket.on("teamAppointmentResponded", (data: TeamAppointmentResponse) => {
      if (data.auditId === state.audit!.id) {
        refreshData();
        toast.info(
          `Team member ${data.teamMember.user.firstName} ${data.teamMember.user.lastName} has ${data.status === "ACCEPTED" ? "accepted" : "declined"} their appointment.`
        );
      }
    });

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [state.audit?.id, currentUser?.id, accessToken, refreshData]);

  // ===== INITIALIZATION =====
  useEffect(() => {
    setAudit(initialAudit);
    setProgram(initialProgram);
    setIsLoading(false);
    setError(null);
    setHasFetched(true);
    return () => clearState();
  }, [initialAudit, initialProgram, setAudit, setProgram, setIsLoading, setError, setHasFetched, clearState]);

  // ===== RETURN VALUES =====
  const actions: AuditManagementActions = {
    setAudit,
    setProgram,
    setIsLoading,
    setError,
    setHasFetched,
    clearState,
    refreshData,
  };

  return {
    // State
    ...state,
    isDeleting,
    isApproveModalOpen,
    approvalComment,
    isApproving,
    declineReason,
    responding,
    
    // Derived state
    userPermissions,
    validateAudit: () => state.audit ? validateAudit(state.audit) : null,
    
    // Actions
    actions,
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
    // Add refreshData to return
    refreshData,
  };
} 