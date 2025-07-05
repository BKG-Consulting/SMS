"use client";

import { useTeamManagement } from "./useTeamManagement";
import OptimizedTeamManagement from "./OptimizedTeamManagement";
import TeamAppointmentScheduler from "./TeamAppointmentScheduler";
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
    <div className="space-y-6">
      {/* Team Appointment Scheduler - Only show if no dates are set or if can edit */}
      {(canEdit || !audit.teamLeaderAppointmentDate || !audit.teamMemberAppointmentDate) && (
        <TeamAppointmentScheduler audit={audit} canEdit={canEdit} />
      )}
      
      {/* Optimized Team Management */}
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
    </div>
  );
} 