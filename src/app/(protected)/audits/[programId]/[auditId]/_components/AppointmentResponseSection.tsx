import { Button } from "@/components/ui/button";
import { Loader2, UserCheck, UserX, AlertTriangle } from "lucide-react";
import React, { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";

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
  const [showReason, setShowReason] = useState(false);
  if (!myTeamMembership || myTeamMembership.status !== "PENDING") return null;
  return (
    <Card id="appointment-response-section" className="max-w-xl mx-auto mt-6 border-blue-200 bg-blue-50">
      <CardContent className="py-6">
        <div className="flex items-center gap-3 mb-2">
          <AlertTriangle className="h-6 w-6 text-blue-600" />
          <div>
            <div className="font-semibold text-blue-900 text-lg">
              Team Invitation Pending
            </div>
            <div className="text-blue-800 text-sm">
              You have been appointed as a <b>{myTeamMembership.role === "TEAM_LEADER" ? "Team Leader" : "Team Member"}</b> for this audit.
            </div>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 mt-4">
          <Button
            onClick={() => handleRespond("ACCEPTED")}
            disabled={responding}
            className="bg-green-600 hover:bg-green-700 flex-1 flex items-center gap-2"
          >
            <UserCheck className="h-4 w-4" /> Accept
            {responding && !showReason && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
          </Button>
          <Button
            variant="destructive"
            onClick={() => setShowReason(true)}
            disabled={responding}
            className="flex-1 flex items-center gap-2"
          >
            <UserX className="h-4 w-4" /> Decline
          </Button>
        </div>
        {showReason && (
          <div className="mt-4">
            <textarea
              className="w-full border rounded p-2 text-sm"
              placeholder="Please provide a reason for declining..."
              value={declineReason}
              onChange={e => setDeclineReason(e.target.value)}
              rows={2}
              disabled={responding}
              autoFocus
            />
            <div className="flex gap-2 mt-2">
              <Button
                variant="destructive"
                onClick={() => handleRespond("DECLINED")}
                disabled={responding || !declineReason.trim()}
                className="flex-1"
              >
                {responding ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Declining...
                  </>
                ) : (
                  "Submit Decline"
                )}
              </Button>
              <Button
                variant="outline"
                onClick={() => setShowReason(false)}
                disabled={responding}
                className="flex-1"
              >
                Cancel
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default AppointmentResponseSection; 