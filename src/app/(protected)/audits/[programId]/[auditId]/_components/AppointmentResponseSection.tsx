import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import React from "react";

// Types
interface TeamMembership {
  role: "TEAM_LEADER" | "TEAM_MEMBER";
  status: string;
}

interface AppointmentResponseSectionProps {
  myTeamMembership: TeamMembership | null;
  declineReason: string;
  setDeclineReason: (reason: string) => void;
  responding: boolean;
  handleRespond: (status: "ACCEPTED" | "DECLINED") => void;
}

const AppointmentResponseSection: React.FC<AppointmentResponseSectionProps> = ({
  myTeamMembership,
  declineReason,
  setDeclineReason,
  responding,
  handleRespond,
}) => {
  if (!myTeamMembership || myTeamMembership.status !== "PENDING") return null;
  return (
    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-4">
      <div className="font-medium mb-2">You have been appointed as a {myTeamMembership.role === "TEAM_LEADER" ? "Team Leader" : "Team Member"} for this audit.</div>
      <div className="flex gap-2 mb-2">
        <Button onClick={() => handleRespond("ACCEPTED") } disabled={responding} variant="default">Accept</Button>
        <Button onClick={() => handleRespond("DECLINED") } disabled={responding} variant="destructive">Decline</Button>
        {responding && <Loader2 className="animate-spin h-5 w-5 ml-2" />}
      </div>
      {myTeamMembership.status === "PENDING" && (
        <textarea
          className="w-full border rounded p-2 text-sm"
          placeholder="If declining, please provide a reason..."
          value={declineReason}
          onChange={e => setDeclineReason(e.target.value)}
          rows={2}
        />
      )}
    </div>
  );
};

export default AppointmentResponseSection; 