"use client";

import { useState } from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { 
  Crown, 
  Users, 
  Clock, 
  CheckCircle, 
  Loader2,
  Plus,
  Trash2,
  UserPlus,
  UserX,
  RefreshCw
} from "lucide-react";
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

  const canAssignLeader = team.leaderEnabled;
  const canAssignMembers = team.memberEnabled;

  const handleBulkAddMembers = async () => {
    if (selectedMembers.length === 0) return;
    await team.handleAddTeamMembers(selectedMembers);
    setSelectedMembers([]);
    if (typeof onUpdate === 'function') await onUpdate();
  };



  const TeamMemberCard = ({ member, onRemove }: { member: any; onRemove?: (id: string) => void }) => (
    <div className="flex items-center gap-3 p-3 rounded-lg border bg-white hover:bg-gray-50 transition-colors">
      <Avatar className="w-10 h-10">
        <AvatarFallback className="bg-blue-100 text-blue-700">
          {member.user.firstName?.[0]}{member.user.lastName?.[0]}
        </AvatarFallback>
      </Avatar>
      <div className="flex-1 min-w-0">
        <div className="font-medium text-sm truncate">
          {member.user.firstName} {member.user.lastName}
        </div>
        <div className="text-xs text-gray-500 truncate">{member.user.email}</div>
        <div className="flex items-center gap-2 mt-1">
          <Badge 
            variant={member.role === "TEAM_LEADER" ? "default" : "secondary"} 
            className="text-xs"
          >
            {member.role === "TEAM_LEADER" ? (
              <>
                <Crown className="w-3 h-3 mr-1" />
                Team Leader
              </>
            ) : (
              <>
                <Users className="w-3 h-3 mr-1" />
                Team Member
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
                <CheckCircle className="w-3 h-3 mr-1" />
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
          className="text-red-500 hover:text-red-700 hover:bg-red-50"
        >
          <Trash2 className="w-4 h-4" />
        </Button>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Team Status Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-r from-blue-50 to-blue-100 border-blue-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-blue-700">Team Leader</p>
                <p className="text-2xl font-bold text-blue-900">
                  {audit.teamMembers?.find((tm: any) => tm.role === "TEAM_LEADER") ? "Assigned" : "Pending"}
                </p>
              </div>
              <Crown className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-r from-green-50 to-green-100 border-green-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-green-700">Team Members</p>
                <p className="text-2xl font-bold text-green-900">
                  {audit.teamMembers?.filter((tm: any) => tm.role === "TEAM_MEMBER").length || 0}
                </p>
              </div>
              <Users className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-r from-yellow-50 to-yellow-100 border-yellow-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-yellow-700">Accepted</p>
                <p className="text-2xl font-bold text-yellow-900">
                  {audit.teamMembers?.filter((tm: any) => tm.status === "ACCEPTED").length || 0}
                </p>
              </div>
              <CheckCircle className="h-8 w-8 text-yellow-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-r from-orange-50 to-orange-100 border-orange-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-orange-700">Pending</p>
                <p className="text-2xl font-bold text-orange-900">
                  {audit.teamMembers?.filter((tm: any) => tm.status === "PENDING").length || 0}
                </p>
              </div>
              <Clock className="h-8 w-8 text-orange-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Current Team Members */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Current Team
          </CardTitle>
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
            </div>
          )}
        </CardContent>
      </Card>

      {/* Team Assignment */}
      {canEdit && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserPlus className="h-5 w-5" />
              Assign Team
            </CardTitle>
            <CardDescription>
              {!canAssignLeader && !canAssignMembers 
                ? "Team assignment dates have not been reached yet"
                : "Select team leader and members from eligible auditors"
              }
            </CardDescription>
          </CardHeader>
          <CardContent>
            {/* Quick Actions */}
            <div className="flex items-center gap-2 mb-4">
              <Button 
                size="sm" 
                variant="outline" 
                onClick={team.refreshEligibleUsers} 
                disabled={team.isLoadingUsers}
              >
                {team.isLoadingUsers ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <RefreshCw className="h-4 w-4 mr-2" />}
                Refresh Users
              </Button>
              {selectedMembers.length > 0 && (
                <Button
                  size="sm"
                  onClick={handleBulkAddMembers}
                  disabled={team.isUpdating}
                  className="flex items-center gap-2"
                >
                  <Plus className="h-4 w-4" />
                  Add {selectedMembers.length} Member{selectedMembers.length > 1 ? 's' : ''}
                </Button>
              )}
            </div>

            {/* Team Leader Assignment */}
            <div className="space-y-3 mb-6">
              <div className="flex items-center gap-2">
                <Crown className="h-4 w-4 text-yellow-500" />
                <h4 className="font-medium">Team Leader</h4>
                {!canAssignLeader && (
                  <Badge variant="secondary" className="text-xs">
                    {team.leaderTooltip}
                  </Badge>
                )}
              </div>
              
              {team.eligibleUsers.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                  {team.eligibleUsers.map((user) => {
                    const isAssigned = audit.teamMembers?.some((tm: any) => tm.role === "TEAM_LEADER" && tm.userId === user.id);
                    const isHodAuditor = user.roles?.some((r: any) => r.name === 'HOD AUDITOR');
                    
                    return (
                      <Button
                        key={user.id}
                        variant={isAssigned ? "default" : "outline"}
                        size="sm"
                        disabled={!canAssignLeader || team.isUpdating}
                        onClick={async () => {
                          await team.handleAssignTeamLeader(user.id);
                          if (typeof onUpdate === 'function') await onUpdate();
                        }}
                        className={`justify-start h-auto p-3 ${
                          isHodAuditor ? 'border-2 border-yellow-400 bg-yellow-50' : ''
                        }`}
                      >
                        <div className="text-left w-full">
                          <div className="font-medium text-sm flex items-center gap-1">
                            {user.firstName} {user.lastName}
                            {isHodAuditor && <Crown className="h-3 w-3 text-yellow-600" />}
                          </div>
                          <div className="text-xs text-gray-500">{user.email}</div>
                          {isAssigned && <CheckCircle className="h-4 w-4 text-green-500 mt-1" />}
                        </div>
                      </Button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-gray-500">No eligible users available</p>
              )}
            </div>

            {/* Team Members Assignment */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4" />
                <h4 className="font-medium">Team Members</h4>
                {!canAssignMembers && (
                  <Badge variant="secondary" className="text-xs">
                    {team.memberTooltip}
                  </Badge>
                )}
              </div>
              
              {team.eligibleUsers.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                  {team.eligibleUsers.map((user) => {
                    const isHodAuditor = user.roles?.some((r: any) => r.name === 'HOD AUDITOR');
                    
                    return (
                      <Button
                        key={user.id}
                        variant={selectedMembers.includes(user.id) ? "default" : "outline"}
                        size="sm"
                        disabled={!canAssignMembers || team.isUpdating}
                        onClick={() => {
                          setSelectedMembers(prev => 
                            prev.includes(user.id) 
                              ? prev.filter(id => id !== user.id)
                              : [...prev, user.id]
                          );
                        }}
                        className={`justify-start h-auto p-3 ${
                          isHodAuditor ? 'border-2 border-yellow-400 bg-yellow-50' : ''
                        }`}
                      >
                        <div className="text-left w-full">
                          <div className="font-medium text-sm flex items-center gap-1">
                            {user.firstName} {user.lastName}
                            {isHodAuditor && <Crown className="h-3 w-3 text-yellow-600" />}
                          </div>
                          <div className="text-xs text-gray-500">{user.email}</div>
                        </div>
                      </Button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-gray-500">No eligible users available</p>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
} 