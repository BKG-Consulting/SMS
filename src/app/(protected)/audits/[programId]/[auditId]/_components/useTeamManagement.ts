import { useState, useEffect, useMemo } from "react";
import { toast } from "sonner";
import { auditProgramService } from "@/api/auditProgramService";
import { useAuthStore } from "@/store/authStore";
import { useAuditStore } from "@/store/auditStore";
import { format } from "date-fns";

// Types
interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
}
interface TeamMember {
  user: User;
  userId: string;
  role: "TEAM_LEADER" | "TEAM_MEMBER";
  status: string;
  appointedAt?: string;
}
interface EligibleUsers {
  members: User[];
  leaders: User[];
}
interface Option {
  value: string;
  label: string;
}

const ELIGIBLE_USERS_TTL = 10 * 60 * 1000; // 10 minutes

/**
 * Custom hook for managing audit team selection and management logic.
 * Uses cached eligible users from the store, only fetching if not present or expired.
 */
export function useTeamManagement(audit: any, program: any, currentUser: any) {
  // State
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [userError, setUserError] = useState<string | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [selectedOptions, setSelectedOptions] = useState<Option[]>([]);
  const [declineReason, setDeclineReason] = useState("");
  const [responding, setResponding] = useState(false);
  const [myTeamMembership, setMyTeamMembership] = useState<TeamMember | null>(null);
  const [auditState, setAudit] = useState<any>(audit);

  // Store
  const {
    eligibleUsersByAuditId,
    setEligibleUsersForAudit,
    clearEligibleUsersForAudit,
  } = useAuditStore();

  // Get cached eligible users for this audit
  const cache = eligibleUsersByAuditId[audit?.id];
  const eligibleUsers: EligibleUsers = cache?.users || { members: [], leaders: [] };
  const isCacheValid = cache && (Date.now() - cache.fetchedAt < ELIGIBLE_USERS_TTL);

  // Fetch eligible users if not cached or expired
  useEffect(() => {
    if (!audit?.id) return;
    if (isCacheValid) return;
    let cancelled = false;
    const fetchEligible = async () => {
      setIsLoadingUsers(true);
      setUserError(null);
      try {
        const [membersRes, leadersRes] = await Promise.all([
          auditProgramService.getEligibleTeamMembers(audit.id),
          auditProgramService.getEligibleTeamLeaders(audit.id),
        ]);
        if (!cancelled) {
          setEligibleUsersForAudit(audit.id, {
            members: membersRes.users || [],
            leaders: leadersRes.users || [],
          });
        }
      } catch (error: unknown) {
        if (!cancelled) {
          setUserError("Failed to load eligible users");
        }
      } finally {
        if (!cancelled) setIsLoadingUsers(false);
      }
    };
    fetchEligible();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audit?.id]);

  // Manual refresh function
  const refreshEligibleUsers = async () => {
    if (!audit?.id) return;
    setIsLoadingUsers(true);
    setUserError(null);
    try {
      const [membersRes, leadersRes] = await Promise.all([
        auditProgramService.getEligibleTeamMembers(audit.id),
        auditProgramService.getEligibleTeamLeaders(audit.id),
      ]);
      setEligibleUsersForAudit(audit.id, {
        members: membersRes.users || [],
        leaders: leadersRes.users || [],
      });
      toast.success("Eligible users refreshed.");
    } catch (error: unknown) {
      setUserError("Failed to refresh eligible users");
      toast.error("Failed to refresh eligible users");
    } finally {
      setIsLoadingUsers(false);
    }
  };

  // Find my team membership
  useEffect(() => {
    if (!audit || !currentUser) return;
    const found = audit.teamMembers?.find((tm: TeamMember) => (tm.userId === currentUser.id || tm.user?.id === currentUser.id)) || null;
    setMyTeamMembership(found);
  }, [audit, currentUser]);

  // Enable/disable logic for appointing
  const leaderEnabled = useMemo(() => {
    if (program.status !== "APPROVED") return false;
    if (!audit.teamLeaderAppointmentDate) return false;
    return new Date() >= new Date(audit.teamLeaderAppointmentDate);
  }, [program.status, audit.teamLeaderAppointmentDate]);

  const memberEnabled = useMemo(() => {
    if (program.status !== "APPROVED") return false;
    if (!audit.teamMemberAppointmentDate) return false;
    return new Date() >= new Date(audit.teamMemberAppointmentDate);
  }, [program.status, audit.teamMemberAppointmentDate]);

  // Tooltip messages
  const leaderTooltip = !leaderEnabled
    ? program.status !== "APPROVED"
      ? "Program must be approved before appointing team leader."
      : `Appointment can be made on or after ${audit.teamLeaderAppointmentDate ? format(new Date(audit.teamLeaderAppointmentDate), "PPP") : "-"}.`
    : "";

  const memberTooltip = !memberEnabled
    ? program.status !== "APPROVED"
      ? "Program must be approved before appointing team members."
      : `Appointment can be made on or after ${audit.teamMemberAppointmentDate ? format(new Date(audit.teamMemberAppointmentDate), "PPP") : "-"}.`
    : "";

  // Handler: Assign team leader
  const handleAssignTeamLeader = async (userId: string) => {
    const newLeaderUser = eligibleUsers.leaders.find(u => u.id === userId);
    if (!newLeaderUser) return;
    const prevTeamMembers = audit.teamMembers;
    const newTeamMembers: TeamMember[] = [
      ...audit.teamMembers.filter((tm: TeamMember) => tm.role !== "TEAM_LEADER"),
      {
        user: newLeaderUser,
        userId: newLeaderUser.id,
        role: "TEAM_LEADER",
        status: "PENDING",
        appointedAt: new Date().toISOString(),
      }
    ];
    setAudit({ ...audit, teamMembers: newTeamMembers });
    setIsUpdating(true);
    try {
      await auditProgramService.assignTeamLeader(audit.id, userId);
      toast.success("Team leader assigned successfully.");
    } catch (error: unknown) {
      setAudit({ ...audit, teamMembers: prevTeamMembers });
      let msg = "Failed to assign team leader.";
      if (error && typeof error === "object" && "response" in error && (error as any).response?.data?.message) {
        msg = (error as any).response.data.message;
      } else if (error instanceof Error) {
        msg = error.message;
      }
      toast.error(msg);
    } finally {
      setIsUpdating(false);
    }
  };

  // Handler: Multi-select change
  const handleSelectChange = (e: any) => {
    const values = Array.from(e.target.selectedOptions).map((opt: any) => opt.value as string);
    setSelectedMemberIds(values);
  };

  // Handler: Add team members
  const handleAddTeamMembers = async (userIds: string[]) => {
    if (!userIds.length) return;
    try {
      setIsUpdating(true);
      await auditProgramService.addTeamMembers(audit.id, userIds);
      toast.success("Team members added successfully.");
      setSelectedOptions([]);
      // Optionally, refresh audit state if onUpdate is provided
      if (typeof audit.refresh === 'function') {
        await audit.refresh();
      }
    } catch (error: unknown) {
      let msg = "Failed to add team members.";
      if (error && typeof error === "object" && "response" in error && (error as any).response?.data?.message) {
        msg = (error as any).response.data.message;
      } else if (error instanceof Error) {
        msg = error.message;
      }
      toast.error(msg);
    } finally {
      setIsUpdating(false);
    }
  };

  // Handler: Remove team member
  const handleRemoveTeamMember = async (userId: string) => {
    try {
      setIsUpdating(true);
      await auditProgramService.removeTeamMember(audit.id, userId);
      toast.success("Team member removed successfully.");
    } catch (error: unknown) {
      let msg = "Failed to remove team member.";
      if (error && typeof error === "object" && "response" in error && (error as any).response?.data?.message) {
        msg = (error as any).response.data.message;
      } else if (error instanceof Error) {
        msg = error.message;
      }
      toast.error(msg);
    } finally {
      setIsUpdating(false);
    }
  };

  // Handler: Respond to appointment
  const handleRespond = async (status: "ACCEPTED" | "DECLINED") => {
    setResponding(true);
    try {
      await auditProgramService.respondToTeamAppointment(
        audit.id,
        currentUser.id,
        status,
        status === "DECLINED" ? declineReason : undefined
      );
      toast.success("Response submitted.");
      setDeclineReason("");
      // Update local myTeamMembership state so UI disables/hides buttons
      setMyTeamMembership((prev) => prev ? { ...prev, status } : prev);
      // Optionally, refresh parent data if audit.refresh exists
      if (typeof audit.refresh === 'function') {
        await audit.refresh();
      }
    } catch (error: unknown) {
      let msg = "Failed to respond to appointment.";
      if (error && typeof error === "object" && "response" in error && (error as any).response?.data?.message) {
        msg = (error as any).response.data.message;
      } else if (error instanceof Error) {
        msg = error.message;
      }
      toast.error(msg);
    } finally {
      setResponding(false);
    }
  };

  // Derived values
  const teamLeader = useMemo(() => audit.teamMembers?.find((tm: TeamMember) => tm.role === "TEAM_LEADER"), [audit]);
  const teamMembers = useMemo(() => audit.teamMembers?.filter((tm: TeamMember) => tm.role === "TEAM_MEMBER"), [audit]);
  const canEdit = useMemo(() => {
    // Add your logic for edit permissions
    return true;
  }, [currentUser, program]);

  // Return all state and handlers
  return {
    eligibleUsers,
    isLoadingUsers: !isCacheValid && isLoadingUsers,
    userError,
    isUpdating,
    selectedMemberIds,
    setSelectedMemberIds,
    selectedOptions,
    setSelectedOptions,
    declineReason,
    setDeclineReason,
    responding,
    myTeamMembership,
    audit: auditState,
    setAudit,
    teamLeader,
    teamMembers,
    canEdit,
    leaderEnabled,
    memberEnabled,
    leaderTooltip,
    memberTooltip,
    handleAssignTeamLeader,
    handleSelectChange,
    handleAddTeamMembers,
    handleRemoveTeamMember,
    handleRespond,
    refreshEligibleUsers,
  };
} 