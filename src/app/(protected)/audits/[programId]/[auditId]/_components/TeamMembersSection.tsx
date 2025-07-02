import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Trash2, Loader2 } from "lucide-react";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import Select, { MultiValue } from 'react-select';
import React from "react";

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
interface Option {
  value: string;
  label: string;
}

interface TeamMembersSectionProps {
  teamMembers: TeamMember[];
  eligibleMembers: User[];
  memberEnabled: boolean;
  memberTooltip?: string;
  isLoadingUsers: boolean;
  isUpdating: boolean;
  canEdit: boolean;
  selectedOptions: Option[];
  setSelectedOptions: (opts: Option[]) => void;
  handleAddTeamMembers: () => void;
  handleRemoveTeamMember: (userId: string) => void;
}

const TeamMembersSection: React.FC<TeamMembersSectionProps> = ({
  teamMembers,
  eligibleMembers,
  memberEnabled,
  memberTooltip,
  isLoadingUsers,
  isUpdating,
  canEdit,
  selectedOptions,
  setSelectedOptions,
  handleAddTeamMembers,
  handleRemoveTeamMember,
}) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Team Members</CardTitle>
        <CardDescription>Add or remove team members for this audit.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoadingUsers ? (
          <div className="flex items-center gap-2 text-gray-500"><Loader2 className="animate-spin h-5 w-5" />Loading eligible members...</div>
        ) : (
          <div>
            {teamMembers.length > 0 ? (
              <ul className="mb-2 space-y-2">
                {teamMembers.map(tm => (
                  <li key={tm.user?.id} className="flex items-center gap-2">
                    <span className="font-medium text-gray-800">{tm.user?.firstName} {tm.user?.lastName}</span>
                    <span className="text-xs text-gray-500">{tm.user?.email}</span>
                    <Badge className="bg-gray-50 text-gray-600 ml-2">Team Member</Badge>
                    {canEdit && (
                      <Button size="icon" variant="ghost" className="text-red-500 ml-2" onClick={() => handleRemoveTeamMember(tm.user.id)} disabled={isUpdating}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <div className="text-gray-400 italic mb-2">No team members assigned</div>
            )}
            {canEdit && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <div>
                    <Select
                      isMulti
                      isDisabled={!memberEnabled || isUpdating}
                      options={eligibleMembers.map(u => ({ value: u.id, label: `${u.firstName} ${u.lastName}` }))}
                      value={selectedOptions}
                      onChange={(opts) => setSelectedOptions(opts as Option[])}
                      placeholder="Add Team Members..."
                      isLoading={isUpdating}
                      className="w-full max-w-xs mt-2"
                    />
                    <Button className="mt-2" onClick={handleAddTeamMembers} disabled={!selectedOptions.length || isUpdating || !memberEnabled}>
                      Add Selected
                    </Button>
                  </div>
                </TooltipTrigger>
                {memberTooltip && <TooltipContent>{memberTooltip}</TooltipContent>}
              </Tooltip>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default TeamMembersSection; 