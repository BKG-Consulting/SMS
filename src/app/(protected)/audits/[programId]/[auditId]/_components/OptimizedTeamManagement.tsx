"use client";

import { useState, useEffect, useMemo } from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { 
  Crown, 
  Users, 
  Calendar, 
  Clock, 
  CheckCircle, 
  AlertCircle, 
  Loader2,
  Plus,
  Trash2,
  UserPlus,
  UserCheck,
  UserX
} from "lucide-react";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { format, isAfter, isBefore, addDays } from "date-fns";
import { useTeamManagement } from "./useTeamManagement";

interface OptimizedTeamManagementProps {
  audit: any;
  program: any;
  currentUser: any;
  onUpdate: () => Promise<void>;
  canEdit: boolean;
}

export default function OptimizedTeamManagement({ 
  audit, 
  program, 
  currentUser, 
  onUpdate, 
  canEdit 
}: OptimizedTeamManagementProps) {
  const team = useTeamManagement(audit, program, currentUser);
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);

  // Debug logs
  console.log('eligibleUsers.members', team.eligibleUsers.members);
  console.log('canAssignMembers', team.memberEnabled);
  console.log('canEdit', canEdit);
  console.log('audit.teamMembers', audit.teamMembers);

  // Timeline calculations
  const now = new Date();
  const leaderDate = audit.teamLeaderAppointmentDate ? new Date(audit.teamLeaderAppointmentDate) : null;
  const memberDate = audit.teamMemberAppointmentDate ? new Date(audit.teamMemberAppointmentDate) : null;
  
  const leaderDaysUntil = leaderDate ? Math.ceil((leaderDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)) : null;
  const memberDaysUntil = memberDate ? Math.ceil((memberDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)) : null;

  const canAssignLeader = team.leaderEnabled;
  const canAssignMembers = team.memberEnabled;

  // Team composition stats
  const teamStats = useMemo(() => {
    const leader = audit.teamMembers?.find((tm: any) => tm.role === "TEAM_LEADER");
    const members = audit.teamMembers?.filter((tm: any) => tm.role === "TEAM_MEMBER") || [];
    const pending = audit.teamMembers?.filter((tm: any) => tm.status === "PENDING") || [];
    const accepted = audit.teamMembers?.filter((tm: any) => tm.status === "ACCEPTED") || [];
    const declined = audit.teamMembers?.filter((tm: any) => tm.status === "DECLINED") || [];

    return {
      leader: leader ? 1 : 0,
      members: members.length,
      pending: pending.length,
      accepted: accepted.length,
      declined: declined.length,
      total: audit.teamMembers?.length || 0
    };
  }, [audit.teamMembers]);

  const handleBulkAddMembers = async () => {
    if (selectedMembers.length === 0) return;
    await team.handleAddTeamMembers(selectedMembers);
    setSelectedMembers([]);
    if (typeof onUpdate === 'function') await onUpdate();
  };

  const TimelineIndicator = ({ 
    title, 
    date, 
    daysUntil, 
    isEnabled, 
    isComplete 
  }: {
    title: string;
    date: Date | null;
    daysUntil: number | null;
    isEnabled: boolean;
    isComplete: boolean;
  }) => (
    <div className="flex items-center gap-3 p-3 rounded-lg border">
      <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${
        isComplete ? 'bg-green-100 text-green-600' :
        isEnabled ? 'bg-blue-100 text-blue-600' :
        'bg-gray-100 text-gray-400'
      }`}>
        {isComplete ? (
          <CheckCircle className="w-5 h-5" />
        ) : isEnabled ? (
          <Clock className="w-5 h-5" />
        ) : (
          <Calendar className="w-5 h-5" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-medium text-sm">{title}</div>
        <div className="text-xs text-gray-500">
          {date ? format(date, "PPP") : "Not scheduled"}
        </div>
        {daysUntil !== null && (
          <div className={`text-xs ${
            daysUntil <= 0 ? 'text-green-600' :
            daysUntil <= 3 ? 'text-orange-600' : 'text-gray-500'
          }`}>
            {daysUntil <= 0 ? "Available now" :
             daysUntil === 1 ? "Available tomorrow" :
             `${daysUntil} days until available`}
          </div>
        )}
      </div>
    </div>
  );

  const TeamMemberCard = ({ member, onRemove }: { member: any; onRemove?: (id: string) => void }) => (
    <div className="flex items-center gap-3 p-3 rounded-lg border bg-gray-50">
      <Avatar className="w-10 h-10">
        <AvatarFallback>
          {member.user.firstName?.[0]}{member.user.lastName?.[0]}
        </AvatarFallback>
      </Avatar>
      <div className="flex-1 min-w-0">
        <div className="font-medium text-sm truncate">
          {member.user.firstName} {member.user.lastName}
        </div>
        <div className="text-xs text-gray-500 truncate">{member.user.email}</div>
        <div className="flex items-center gap-2 mt-1">
          <Badge variant={member.role === "TEAM_LEADER" ? "default" : "secondary"} className="text-xs">
            {member.role === "TEAM_LEADER" ? (
              <>
                <Crown className="w-3 h-3 mr-1" />
                Leader
              </>
            ) : (
              <>
                <Users className="w-3 h-3 mr-1" />
                Member
              </>
            )}
          </Badge>
          <Badge 
            variant={
              member.status === "ACCEPTED" ? "default" :
              member.status === "DECLINED" ? "destructive" :
              "secondary"
            } 
            className="text-xs"
          >
            {member.status === "ACCEPTED" ? (
              <>
                <UserCheck className="w-3 h-3 mr-1" />
                Accepted
              </>
            ) : member.status === "DECLINED" ? (
              <>
                <UserX className="w-3 h-3 mr-1" />
                Declined
              </>
            ) : (
              <>
                <Clock className="w-3 h-3 mr-1" />
                Pending
              </>
            )}
          </Badge>
        </div>
      </div>
      {onRemove && canEdit && (
        <Button
          size="sm"
          variant="ghost"
          onClick={() => onRemove(member.user.id)}
          disabled={team.isUpdating}
          className="text-red-500 hover:text-red-700"
        >
          <Trash2 className="w-4 h-4" />
        </Button>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Manual refresh button for eligible users */}
      <div className="mb-4">
        <Button size="sm" variant="outline" onClick={team.refreshEligibleUsers} disabled={team.isLoadingUsers}>
          {team.isLoadingUsers ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
          Refresh Eligible Users
        </Button>
      </div>
      {/* Timeline Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Team Assignment Timeline
          </CardTitle>
          <CardDescription>
            Track when team assignments become available
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <TimelineIndicator
              title="Team Leader Assignment"
              date={leaderDate}
              daysUntil={leaderDaysUntil}
              isEnabled={canAssignLeader}
              isComplete={!!audit.teamMembers?.find((tm: any) => tm.role === "TEAM_LEADER")}
            />
            <TimelineIndicator
              title="Team Members Assignment"
              date={memberDate}
              daysUntil={memberDaysUntil}
              isEnabled={canAssignMembers}
              isComplete={audit.teamMembers?.some((tm: any) => tm.role === "TEAM_MEMBER")}
            />
          </div>
          
          {/* Progress Bar */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Team Completion</span>
              <span>{teamStats.total} / {teamStats.leader + teamStats.members} assigned</span>
            </div>
            <Progress 
              value={teamStats.total > 0 ? (teamStats.accepted / teamStats.total) * 100 : 0} 
              className="h-2"
            />
            <div className="flex justify-between text-xs text-gray-500">
              <span>{teamStats.accepted} accepted</span>
              <span>{teamStats.pending} pending</span>
              <span>{teamStats.declined} declined</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Team Composition */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Team Composition
          </CardTitle>
          <CardDescription>
            Current team members and their status
          </CardDescription>
        </CardHeader>
        <CardContent>
          {team.isLoadingUsers ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin mr-2" />
              <span>Loading team data...</span>
            </div>
          ) : audit.teamMembers?.length > 0 ? (
            <div className="space-y-3">
              {audit.teamMembers.map((member: any) => (
                <TeamMemberCard
                  key={member.user.id}
                  member={member}
                  onRemove={team.handleRemoveTeamMember}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <Users className="h-12 w-12 mx-auto mb-3 text-gray-300" />
              <p>No team members assigned yet</p>
              <p className="text-sm">Team assignments will be available according to the timeline above</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Team Assignment Actions */}
      {canEdit && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserPlus className="h-5 w-5" />
              Assign Team Members
            </CardTitle>
            <CardDescription>
              Add team leaders and members when available
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Team Leader Assignment */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-medium flex items-center gap-2">
                  <Crown className="h-4 w-4 text-yellow-500" />
                  Team Leader
                </h4>
                {!canAssignLeader && (
                  <Tooltip>
                    <TooltipTrigger>
                      <AlertCircle className="h-4 w-4 text-orange-500" />
                    </TooltipTrigger>
                    <TooltipContent>{team.leaderTooltip}</TooltipContent>
                  </Tooltip>
                )}
              </div>
              
              {team.eligibleUsers.leaders.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                  {team.eligibleUsers.leaders.map((leader) => {
                    const isAssigned = audit.teamMembers?.some((tm: any) => tm.role === "TEAM_LEADER" && tm.userId === leader.id);
                    return (
                      <Button
                        key={leader.id}
                        variant={isAssigned ? "default" : "outline"}
                        size="sm"
                        disabled={!canAssignLeader || team.isUpdating}
                        onClick={async () => {
                          await team.handleAssignTeamLeader(leader.id);
                          if (typeof onUpdate === 'function') await onUpdate();
                        }}
                        className="justify-start h-auto p-3 flex items-center gap-2"
                      >
                        <div className="text-left flex items-center gap-2">
                          <div>
                            <div className="font-medium text-sm">{leader.firstName} {leader.lastName}</div>
                            <div className="text-xs text-gray-500">{leader.email}</div>
                          </div>
                          {isAssigned && <CheckCircle className="h-4 w-4 text-green-500 ml-2" aria-label="Assigned" />}
                        </div>
                      </Button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-gray-500">No eligible team leaders available</p>
              )}
            </div>

            <Separator />

            {/* Team Members Assignment */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-medium flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  Team Members
                </h4>
                {!canAssignMembers && (
                  <Tooltip>
                    <TooltipTrigger>
                      <AlertCircle className="h-4 w-4 text-orange-500" />
                    </TooltipTrigger>
                    <TooltipContent>{team.memberTooltip}</TooltipContent>
                  </Tooltip>
                )}
              </div>

              {team.eligibleUsers.members.length > 0 ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                    {team.eligibleUsers.members.map((member) => (
                      <Button
                        key={member.id}
                        variant={selectedMembers.includes(member.id) ? "default" : "outline"}
                        size="sm"
                        disabled={!canAssignMembers || team.isUpdating}
                        onClick={() => {
                          setSelectedMembers(prev => 
                            prev.includes(member.id) 
                              ? prev.filter(id => id !== member.id)
                              : [...prev, member.id]
                          );
                        }}
                        className="justify-start h-auto p-3"
                      >
                        <div className="text-left">
                          <div className="font-medium text-sm">{member.firstName} {member.lastName}</div>
                          <div className="text-xs text-gray-500">{member.email}</div>
                        </div>
                      </Button>
                    ))}
                  </div>
                  
                  {selectedMembers.length > 0 && (
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        onClick={handleBulkAddMembers}
                        disabled={team.isUpdating}
                        className="flex items-center gap-2"
                      >
                        <Plus className="h-4 w-4" />
                        Add {selectedMembers.length} Member{selectedMembers.length > 1 ? 's' : ''}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setSelectedMembers([])}
                      >
                        Clear Selection
                      </Button>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-gray-500">No eligible team members available</p>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
} 