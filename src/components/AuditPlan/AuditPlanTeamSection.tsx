import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { 
  Users, 
  Crown, 
  User,
  Mail,
  Calendar
} from 'lucide-react';
import { AuditPlanContext } from '@/store/auditPlanStore';

interface AuditPlanTeamSectionProps {
  context: AuditPlanContext;
}

export const AuditPlanTeamSection: React.FC<AuditPlanTeamSectionProps> = ({ context }) => {
  const { teamLeader, teamMembers } = context;

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase();
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'TEAM_LEADER': return 'bg-gradient-to-r from-blue-500 to-blue-600 text-white';
      case 'TEAM_MEMBER': return 'bg-gradient-to-r from-gray-500 to-gray-600 text-white';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACCEPTED': return 'bg-green-100 text-green-700';
      case 'PENDING': return 'bg-yellow-100 text-yellow-700';
      case 'DECLINED': return 'bg-red-100 text-red-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  return (
    <div className="bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <Card className="border-0 shadow-none">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <Users className="h-5 w-5 text-blue-600" />
              Audit Team
            </CardTitle>
            <p className="text-sm text-gray-600">
              Team members assigned to this audit and their current status
            </p>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Team Leader */}
              {teamLeader && (
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                    <Crown className="h-4 w-4 text-yellow-500" />
                    Team Leader
                  </h3>
                  <div className="bg-gradient-to-r from-blue-50 to-blue-100 rounded-xl p-6 border border-blue-200">
                    <div className="flex items-start gap-4">
                      <Avatar className="w-16 h-16 border-4 border-white shadow-lg">
                        <AvatarImage 
                          src={`https://ui-avatars.com/api/?name=${teamLeader.user?.firstName}+${teamLeader.user?.lastName}&background=3b82f6&color=fff&size=64`} 
                        />
                        <AvatarFallback className="text-lg font-semibold bg-blue-600 text-white">
                          {getInitials(teamLeader.user?.firstName || '', teamLeader.user?.lastName || '')}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <h4 className="text-lg font-semibold text-gray-900">
                            {teamLeader.user?.firstName} {teamLeader.user?.lastName}
                          </h4>
                          <Badge className={getRoleColor('TEAM_LEADER')}>
                            Team Leader
                          </Badge>
                        </div>
                        <div className="space-y-2 text-sm text-gray-600">
                          <div className="flex items-center gap-2">
                            <Mail className="h-4 w-4" />
                            <span>{teamLeader.user?.email}</span>
                          </div>
                          {teamLeader.appointedAt && (
                            <div className="flex items-center gap-2">
                              <Calendar className="h-4 w-4" />
                              <span>Appointed: {formatDate(teamLeader.appointedAt)}</span>
                            </div>
                          )}
                          {teamLeader.status && (
                            <div className="flex items-center gap-2">
                              <Badge className={getStatusColor(teamLeader.status)}>
                                {teamLeader.status}
                              </Badge>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Team Members */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                  <Users className="h-4 w-4 text-gray-500" />
                  Team Members ({teamMembers.length})
                </h3>
                {teamMembers.length > 0 ? (
                  <div className="space-y-3">
                    {teamMembers.map((member) => (
                      <div
                        key={member.user?.id}
                        className="bg-white rounded-lg p-4 border border-gray-200 hover:border-gray-300 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <Avatar className="w-12 h-12">
                            <AvatarImage 
                              src={`https://ui-avatars.com/api/?name=${member.user?.firstName}+${member.user?.lastName}&background=6b7280&color=fff&size=48`} 
                            />
                            <AvatarFallback className="text-sm font-medium bg-gray-600 text-white">
                              {getInitials(member.user?.firstName || '', member.user?.lastName || '')}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <h4 className="text-sm font-semibold text-gray-900 truncate">
                                {member.user?.firstName} {member.user?.lastName}
                              </h4>
                              <Badge className={getRoleColor('TEAM_MEMBER')}>
                                Member
                              </Badge>
                            </div>
                            <div className="space-y-1 text-xs text-gray-600">
                              <div className="flex items-center gap-1">
                                <Mail className="h-3 w-3" />
                                <span className="truncate">{member.user?.email}</span>
                              </div>
                              {member.appointedAt && (
                                <div className="flex items-center gap-1">
                                  <Calendar className="h-3 w-3" />
                                  <span>Appointed: {formatDate(member.appointedAt)}</span>
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="flex-shrink-0">
                            {member.status && (
                              <Badge className={getStatusColor(member.status)}>
                                {member.status}
                              </Badge>
                            )}
                          </div>
                        </div>
                        {member.declineReason && (
                          <div className="mt-2 p-2 bg-red-50 rounded text-xs text-red-700">
                            <strong>Decline Reason:</strong> {member.declineReason}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="bg-gray-50 rounded-lg p-6 text-center">
                    <User className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                    <p className="text-sm text-gray-500">No team members assigned yet</p>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}; 