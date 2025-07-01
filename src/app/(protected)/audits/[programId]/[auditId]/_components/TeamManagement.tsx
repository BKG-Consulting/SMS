"use client";

import { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { auditProgramService } from "@/api/auditProgramService";
import { Users, Trash2, Crown, Loader2 } from "lucide-react";
import { Combobox } from "@/components/ui/combobox";
import { userService, User } from "@/api/userService";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { format } from "date-fns";
import { useAuthStore } from "@/store/authStore";
import Select from 'react-select';
import { useAuditStore } from "@/store/auditStore";

interface TeamManagementProps {
  audit: any;
  program: any;
  currentUser: any;
  onUpdate: () => Promise<void>;
  canEdit: boolean;
}

export default function TeamManagement({ audit, program, currentUser, onUpdate, canEdit }: TeamManagementProps) {
  const [eligibleUsers, setEligibleUsers] = useState<{ members: User[]; leaders: User[] }>({ members: [], leaders: [] });
  const [isLoadingUsers, setIsLoadingUsers] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [declineReason, setDeclineReason] = useState("");
  const [responding, setResponding] = useState(false);
  const [userError, setUserError] = useState<string | null>(null);
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [selectedOptions, setSelectedOptions] = useState<{ value: string; label: string }[]>([]);

  const baseUrl = "https://auth-mfby.onrender.com/api";

  const { audit: auditStore, setAudit } = useAuditStore();

  // Extract team leader and members from audit.teamMembers
  const teamLeader = audit.teamMembers?.find((m: any) => m.role === "TEAM_LEADER");
  const teamMembers = audit.teamMembers?.filter((m: any) => m.role === "TEAM_MEMBER") || [];

  // Find current user's team membership
  const myTeamMembership = audit.teamMembers?.find((m: any) => m.user.id === currentUser?.id);

  useEffect(() => {
    const fetchEligibleUsers = async () => {
      try {
        setIsLoadingUsers(true);
        setUserError(null);
        const accessToken = useAuthStore.getState().accessToken;
        const headers = {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        };
        // Fetch eligible team members and leaders from backend audit-contextual endpoints
        const [membersRes, leadersRes] = await Promise.all([
          fetch(`${baseUrl}/audits/${audit.id}/eligible-team-members`, { credentials: 'include', headers }).then(r => r.json()),
          fetch(`${baseUrl}/audits/${audit.id}/eligible-team-leaders`, { credentials: 'include', headers }).then(r => r.json()),
        ]);
        setEligibleUsers({
          members: membersRes.users || [],
          leaders: leadersRes.users || [],
        });
      } catch (error: any) {
        setUserError("Failed to load eligible users");
        setEligibleUsers({ members: [], leaders: [] });
      } finally {
        setIsLoadingUsers(false);
      }
    };
    fetchEligibleUsers();
  }, [audit.id]);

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

  // Assign/Remove handlers
  const handleAssignTeamLeader = async (userId: string) => {
    // Find the user object for the new leader
    const newLeaderUser = eligibleUsers.leaders.find(u => u.id === userId);
    if (!newLeaderUser) return;

    // Optimistically update audit.teamMembers in Zustand
    const prevTeamMembers = audit.teamMembers;
    const newTeamMembers = [
      // Remove any existing TEAM_LEADER
      ...audit.teamMembers.filter((tm: any) => tm.role !== "TEAM_LEADER"),
      // Add the new leader
      {
        user: newLeaderUser,
        userId: newLeaderUser.id,
        role: "TEAM_LEADER",
        status: "PENDING", // or "ACCEPTED" if you want
        appointedAt: new Date().toISOString(),
      }
    ];
    setAudit({ ...audit, teamMembers: newTeamMembers });

    setIsUpdating(true);
    try {
      await auditProgramService.assignTeamLeader(audit.id, userId);
      toast.success("Team leader assigned successfully.");
      // Optionally: update status to "PENDING"/"ACCEPTED" if needed
    } catch (error: any) {
      // Revert on error
      setAudit({ ...audit, teamMembers: prevTeamMembers });
      toast.error(error.response?.data?.message || "Failed to assign team leader.");
    } finally {
      setIsUpdating(false);
    }
  };

  // Handle selection change in <select multiple>
  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const values = Array.from(e.target.selectedOptions).map(opt => opt.value);
    setSelectedMemberIds(values);
  };

  // Add multiple team members at once (react-select)
  const handleAddTeamMembers = async () => {
    const userIds = selectedOptions.map(opt => opt.value);
    if (!userIds.length) return;
    try {
      setIsUpdating(true);
      const res = await auditProgramService.addTeamMembers(audit.id, userIds);
      toast.success("Team members added successfully.");
      setSelectedOptions([]); // Clear selection
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to add team members.");
    } finally {
      setIsUpdating(false);
    }
  };

  const handleRemoveTeamMember = async (userId: string) => {
    try {
      setIsUpdating(true);
      await auditProgramService.removeTeamMember(audit.id, userId);
      toast.success("Team member removed successfully.");
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to remove team member.");
    } finally {
      setIsUpdating(false);
    }
  };

  // Respond to appointment
  const handleRespond = async (status: "ACCEPTED" | "DECLINED") => {
    try {
      setResponding(true);
      await auditProgramService.respondToTeamAppointment(audit.id, currentUser.id, status, status === "DECLINED" ? declineReason : undefined);
      toast.success(`You have ${status === "ACCEPTED" ? "accepted" : "declined"} the appointment.`);
      setDeclineReason("");
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to respond to appointment.");
    } finally {
      setResponding(false);
    }
  };

  // Available users for appointing
  const availableLeaders = eligibleUsers.leaders || [];
  const availableMembers = eligibleUsers.members || [];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {/* Team Leader Management */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Crown className="h-5 w-5 text-yellow-500" />Team Leader</CardTitle>
          <CardDescription>Assign a single team leader for this audit.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {isLoadingUsers ? (
            <Loader2 className="h-6 w-6 animate-spin" />
          ) : userError ? (
            <div className="text-red-500 text-sm">{userError}</div>
          ) : (
            <>
              {teamLeader ? (
                <div className="flex items-center gap-3 p-2 border rounded-md">
                  <span>{teamLeader.user.firstName} {teamLeader.user.lastName}</span>
                  <Badge variant={teamLeader.status === "ACCEPTED" ? "default" : teamLeader.status === "DECLINED" ? "destructive" : "secondary"}>
                    {teamLeader.status}
                  </Badge>
                  {teamLeader.status === "DECLINED" && teamLeader.declineReason && (
                    <span className="text-xs text-red-500 ml-2">Declined: {teamLeader.declineReason}</span>
                  )}
                  {canEdit && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleRemoveTeamMember(teamLeader.user.id)}
                      disabled={isUpdating}
                      title="Remove Team Leader"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ) : (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div>
                      <Combobox
                        options={availableLeaders.map(u => ({ value: u.id, label: `${u.firstName} ${u.lastName}` }))}
                        onSelect={handleAssignTeamLeader}
                        placeholder="Select a Team Leader..."
                        searchPlaceholder="Search users..."
                        disabled={!canEdit || !leaderEnabled || isUpdating}
                      />
                    </div>
                  </TooltipTrigger>
                  {!leaderEnabled && <TooltipContent>{leaderTooltip}</TooltipContent>}
                </Tooltip>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Team Members Management */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Users className="h-5 w-5" />Team Members</CardTitle>
          <CardDescription>Add or remove team members.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {isLoadingUsers ? (
            <Loader2 className="h-6 w-6 animate-spin" />
          ) : userError ? (
            <div className="text-red-500 text-sm">{userError}</div>
          ) : (
            <div className="space-y-2">
              {teamMembers.map((member: any) => (
                <div key={member.user.id} className="flex items-center gap-3 p-2 border rounded-md">
                  <span>{member.user.firstName} {member.user.lastName}</span>
                  <Badge variant={member.status === "ACCEPTED" ? "default" : member.status === "DECLINED" ? "destructive" : "secondary"}>
                    {member.status}
                  </Badge>
                  {member.status === "DECLINED" && member.declineReason && (
                    <span className="text-xs text-red-500 ml-2">Declined: {member.declineReason}</span>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleRemoveTeamMember(member.user.id)}
                    disabled={!canEdit || !memberEnabled || isUpdating}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              {/* Modern multi-select for adding team members (react-select) */}
              <label htmlFor="team-member-select" className="block mb-1 font-medium">Add Team Members</label>
              <Select
                inputId="team-member-select"
                isMulti
                options={availableMembers.map(u => ({ value: u.id, label: `${u.firstName} ${u.lastName}` }))}
                value={selectedOptions}
                onChange={(opts) => setSelectedOptions(Array.isArray(opts) ? opts : [])}
                isDisabled={!canEdit || !memberEnabled || isUpdating}
                placeholder="Select team members..."
                className="mb-2"
              />
              {/*
              // Native select fallback (commented out)
              <select
                id="team-member-select"
                multiple
                className="w-full border rounded p-2 mb-2"
                value={selectedMemberIds}
                onChange={handleSelectChange}
                disabled={!canEdit || !memberEnabled || isUpdating}
                size={Math.min(6, availableMembers.length)}
              >
                {availableMembers.map(u => (
                  <option key={u.id} value={u.id}>{u.firstName} {u.lastName}</option>
                ))}
              </select>
              */}
              <Button
                onClick={handleAddTeamMembers}
                disabled={!selectedOptions.length || isUpdating}
                className="mt-2"
              >
                Add Selected Members
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Appointment Response for Current User */}
      {myTeamMembership && myTeamMembership.status === "PENDING" && (
        <Card className="col-span-1 md:col-span-2 mt-4">
          <CardHeader>
            <CardTitle>Your Appointment Response</CardTitle>
            <CardDescription>
              Please accept or decline your appointment. If declining, a reason is required.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-2 mt-2">
              <Button
                size="sm"
                variant="default"
                onClick={() => handleRespond("ACCEPTED")}
                disabled={responding}
              >
                Accept
              </Button>
              <Button
                size="sm"
                variant="destructive"
                onClick={() => handleRespond("DECLINED")}
                disabled={responding || !declineReason}
              >
                Decline
              </Button>
              <input
                type="text"
                placeholder="Reason (required if declining)"
                className="ml-2 border rounded px-2 py-1 text-sm"
                value={declineReason}
                onChange={e => setDeclineReason(e.target.value)}
                disabled={responding}
              />
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
} 