"use client";

import { useTeamManagement } from "./useTeamManagement";
import TeamLeaderSection from "./TeamLeaderSection";
import TeamMembersSection from "./TeamMembersSection";
import AppointmentResponseSection from "./AppointmentResponseSection";

interface TeamManagementProps {
  audit: any;
  program: any;
  currentUser: any;
  onUpdate: () => Promise<void>;
  canEdit: boolean;
}

export default function TeamManagement({ audit, program, currentUser, onUpdate, canEdit }: TeamManagementProps) {
  const team = useTeamManagement(audit, program, currentUser);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <TeamLeaderSection
        teamLeader={team.teamLeader}
        eligibleLeaders={team.eligibleUsers.leaders}
        leaderEnabled={team.leaderEnabled}
        leaderTooltip={team.leaderTooltip}
        isLoadingUsers={team.isLoadingUsers}
        isUpdating={team.isUpdating}
        canEdit={canEdit}
        handleAssignTeamLeader={team.handleAssignTeamLeader}
      />
      <TeamMembersSection
        teamMembers={team.teamMembers}
        eligibleMembers={team.eligibleUsers.members}
        memberEnabled={team.memberEnabled}
        memberTooltip={team.memberTooltip}
        isLoadingUsers={team.isLoadingUsers}
        isUpdating={team.isUpdating}
        canEdit={canEdit}
        selectedOptions={team.selectedOptions}
        setSelectedOptions={team.setSelectedOptions}
        handleAddTeamMembers={team.handleAddTeamMembers}
        handleRemoveTeamMember={team.handleRemoveTeamMember}
      />
      <div className="col-span-2">
        <AppointmentResponseSection
          myTeamMembership={team.myTeamMembership}
          declineReason={team.declineReason}
          setDeclineReason={team.setDeclineReason}
          responding={team.responding}
          handleRespond={team.handleRespond}
        />
      </div>
    </div>
  );
} 