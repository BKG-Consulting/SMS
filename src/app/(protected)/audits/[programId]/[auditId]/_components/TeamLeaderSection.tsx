import React from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Crown, Loader2 } from "lucide-react";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import Select from 'react-select';
import { User } from "@/types/institution";

type MinimalUser = Pick<User, "id" | "firstName" | "lastName" | "email">;

interface TeamLeaderSectionProps {
  teamLeader: User | null;
  eligibleLeaders: MinimalUser[];
  leaderEnabled: boolean;
  leaderTooltip: string;
  isLoadingUsers: boolean;
  isUpdating: boolean;
  canEdit: boolean;
  handleAssignTeamLeader: (leaderId: string) => void;
}

export default function TeamLeaderSection({
  teamLeader,
  eligibleLeaders,
  leaderEnabled,
  leaderTooltip,
  isLoadingUsers,
  isUpdating,
  canEdit,
  handleAssignTeamLeader,
}: TeamLeaderSectionProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Crown className="h-5 w-5 text-yellow-500" />Team Leader</CardTitle>
        <CardDescription>Assign a single team leader for this audit.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoadingUsers ? (
          <div className="flex items-center gap-2 text-gray-500"><Loader2 className="animate-spin h-5 w-5" />Loading eligible leaders...</div>
        ) : (
          <div>
            {teamLeader ? (
              <div className="mb-2">
                <div className="font-semibold text-indigo-800">{teamLeader.firstName} {teamLeader.lastName}</div>
                <div className="text-xs text-gray-500">{teamLeader.email}</div>
                <Badge className="mt-2 bg-indigo-50 text-indigo-700">Team Leader</Badge>
              </div>
            ) : (
              <div className="text-gray-400 italic mb-2">No team leader assigned</div>
            )}
            {canEdit && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <div>
                    <Select
                      isDisabled={!leaderEnabled || isUpdating}
                      options={eligibleLeaders.map(u => ({ value: u.id, label: `${u.firstName} ${u.lastName}` }))}
                      onChange={opt => { if (opt) handleAssignTeamLeader(opt.value); }}
                      placeholder="Assign Team Leader..."
                      isLoading={isUpdating}
                      className="w-full max-w-xs mt-2"
                    />
                  </div>
                </TooltipTrigger>
                {leaderTooltip && <TooltipContent>{leaderTooltip}</TooltipContent>}
              </Tooltip>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
} 