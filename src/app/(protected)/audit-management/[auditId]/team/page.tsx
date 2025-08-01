"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  ArrowLeft, 
  Users, 
  UserPlus, 
  Crown,
  CheckCircle,
  Clock,
  AlertCircle,
  Eye,
  Loader2
} from "lucide-react";
import { toast } from "sonner";
import { auditProgramService } from "@/api/auditProgramService";
import { useAuthStore } from "@/store/authStore";
import { roleCheck } from "@/utils/roleUtils";
import Link from "next/link";

export default function AuditTeamPage() {
  const params = useParams();
  const router = useRouter();
  const auditId = params.auditId as string;
  const { user } = useAuthStore();
  
  const [audit, setAudit] = useState<any>(null);
  const [program, setProgram] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  const isMR = roleCheck(user, 'MR');

  useEffect(() => {
    if (auditId) {
      fetchAuditDetails();
    }
  }, [auditId]);

  const fetchAuditDetails = async () => {
    try {
      setLoading(true);
      const response = await auditProgramService.getAuditById(auditId);
      setAudit(response.audit);
      
      if (response.audit.auditProgramId) {
        const programResponse = await auditProgramService.getAuditProgramById(response.audit.auditProgramId);
        setProgram(programResponse.auditProgram);
      }
    } catch (error) {
      console.error('Error fetching audit details:', error);
      toast.error('Failed to fetch audit details');
      router.push('/audit-management/audits/team-management');
    } finally {
      setLoading(false);
    }
  };

  const getTeamStats = (audit: any) => {
    const teamMembers = audit.teamMembers || [];
    return {
      leader: teamMembers.filter((tm: any) => tm.role === 'TEAM_LEADER').length,
      members: teamMembers.filter((tm: any) => tm.role === 'TEAM_MEMBER').length,
      accepted: teamMembers.filter((tm: any) => tm.status === 'ACCEPTED').length,
      pending: teamMembers.filter((tm: any) => tm.status === 'PENDING').length,
    };
  };

  const canAppointLeader = (audit: any) => {
    if (!audit?.teamLeaderAppointmentDate) return false;
    return new Date() >= new Date(audit.teamLeaderAppointmentDate);
  };

  const canAppointMembers = (audit: any) => {
    if (!audit?.teamMemberAppointmentDate) return false;
    return new Date() >= new Date(audit.teamMemberAppointmentDate);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-4xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
            <div className="h-96 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!audit) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-4xl mx-auto text-center py-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Audit Not Found</h2>
          <p className="text-gray-600 mb-6">The audit you're looking for doesn't exist.</p>
          <Link href="/audit-management/audits/team-management">
            <Button>Back to Team Management</Button>
          </Link>
        </div>
      </div>
    );
  }

  if (!isMR) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-4xl mx-auto text-center py-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Access Denied</h2>
          <p className="text-gray-600 mb-6">You don't have permission to manage teams.</p>
          <Link href="/audit-management/audits/team-management">
            <Button>Back to Team Management</Button>
          </Link>
        </div>
      </div>
    );
  }

  const stats = getTeamStats(audit);
  const needsLeader = stats.leader === 0 && canAppointLeader(audit);
  const needsMembers = stats.members === 0 && canAppointMembers(audit);
  const hasCompleteTeam = stats.leader > 0 && stats.members > 0;

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="mb-8">
          <Link 
            href="/audit-management/audits/team-management"
            className="inline-flex items-center text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Team Management
          </Link>
          
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Team Management</h1>
            <p className="text-gray-600">
              Audit #{audit.auditNo} - {audit.type} | {program?.title}
            </p>
          </div>
        </div>

        {/* Team Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="bg-gradient-to-r from-blue-50 to-blue-100 border-blue-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-blue-700">Team Leader</p>
                  <p className="text-2xl font-bold text-blue-900">
                    {stats.leader > 0 ? "Assigned" : "Not Assigned"}
                  </p>
                </div>
                <Crown className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-r from-green-50 to-green-100 border-green-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-green-700">Team Members</p>
                  <p className="text-2xl font-bold text-green-900">{stats.members}</p>
                </div>
                <Users className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-r from-yellow-50 to-yellow-100 border-yellow-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-yellow-700">Pending Responses</p>
                  <p className="text-2xl font-bold text-yellow-900">{stats.pending}</p>
                </div>
                <Clock className="h-8 w-8 text-yellow-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-r from-purple-50 to-purple-100 border-purple-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-purple-700">Accepted</p>
                  <p className="text-2xl font-bold text-purple-900">{stats.accepted}</p>
                </div>
                <CheckCircle className="h-8 w-8 text-purple-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Action Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            {/* Team Leader Card */}
            <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Crown className="h-5 w-5" />
                  Team Leader
                </CardTitle>
              <CardDescription>
                {stats.leader > 0 
                  ? "Team leader has been assigned" 
                  : "Appoint a team leader for this audit"
                }
              </CardDescription>
              </CardHeader>
              <CardContent>
              {stats.leader > 0 ? (
                <div className="space-y-4">
                  <div className="p-4 border rounded-lg bg-blue-50">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center">
                        <span className="text-sm font-bold">
                          {audit.teamMembers.find((tm: any) => tm.role === 'TEAM_LEADER').user.firstName?.[0]}
                          {audit.teamMembers.find((tm: any) => tm.role === 'TEAM_LEADER').user.lastName?.[0]}
                      </span>
                    </div>
                    <div>
                        <p className="font-medium text-lg">
                          {audit.teamMembers.find((tm: any) => tm.role === 'TEAM_LEADER').user.firstName} 
                          {audit.teamMembers.find((tm: any) => tm.role === 'TEAM_LEADER').user.lastName}
                        </p>
                        <p className="text-sm text-gray-600">
                          {audit.teamMembers.find((tm: any) => tm.role === 'TEAM_LEADER').user.email}
                        </p>
                      </div>
                    </div>
                  </div>
                  <Link href={`/audit-management/audits/${auditId}/team/manage`}>
                    <Button variant="outline" className="w-full">
                      <Eye className="h-4 w-4 mr-2" />
                      View Details
                    </Button>
                  </Link>
                  </div>
                ) : (
                <div className="space-y-4">
                  <div className="text-center py-8">
                    <Crown className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No Team Leader Assigned</h3>
                    <p className="text-gray-600 mb-4">
                      {canAppointLeader(audit) 
                        ? "A team leader needs to be assigned for this audit."
                        : `Team leader appointments can be made on or after ${new Date(audit.teamLeaderAppointmentDate).toLocaleDateString()}.`
                      }
                    </p>
                  </div>
                  {canAppointLeader(audit) && (
                    <Link href={`/audit-management/audits/${auditId}/team/appoint-leader`}>
                      <Button className="w-full bg-blue-600 hover:bg-blue-700">
                        <UserPlus className="h-4 w-4 mr-2" />
                        Appoint Team Leader
                      </Button>
                    </Link>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Team Members Card */}
            <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                  Team Members
                </CardTitle>
              <CardDescription>
                {stats.members > 0 
                  ? `${stats.members} team member${stats.members > 1 ? 's' : ''} assigned` 
                  : "Appoint team members for this audit"
                }
              </CardDescription>
              </CardHeader>
              <CardContent>
              {stats.members > 0 ? (
                <div className="space-y-4">
                <div className="space-y-3">
                    {audit.teamMembers.filter((tm: any) => tm.role === 'TEAM_MEMBER').map((member: any) => (
                      <div key={member.id} className="flex items-center gap-4 p-3 border rounded-lg bg-green-50">
                        <div className="w-10 h-10 bg-green-100 text-green-600 rounded-full flex items-center justify-center">
                          <span className="text-sm font-bold">
                            {member.user.firstName?.[0]}{member.user.lastName?.[0]}
                    </span>
                  </div>
                        <div>
                          <p className="font-medium">
                            {member.user.firstName} {member.user.lastName}
                          </p>
                          <p className="text-sm text-gray-600">{member.user.email}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                  <Link href={`/audit-management/audits/${auditId}/team/manage`}>
                    <Button variant="outline" className="w-full">
                      <Eye className="h-4 w-4 mr-2" />
                      View Details
                    </Button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="text-center py-8">
                    <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No Team Members Assigned</h3>
                    <p className="text-gray-600 mb-4">
                      {canAppointMembers(audit) 
                        ? "Team members need to be assigned for this audit."
                        : `Team member appointments can be made on or after ${new Date(audit.teamMemberAppointmentDate).toLocaleDateString()}.`
                      }
                    </p>
                  </div>
                  {canAppointMembers(audit) && (
                    <Link href={`/audit-management/audits/${auditId}/team/appoint-members`}>
                      <Button className="w-full bg-green-600 hover:bg-green-700">
                        <UserPlus className="h-4 w-4 mr-2" />
                        Appoint Team Members
                      </Button>
                    </Link>
                  )}
                </div>
              )}
              </CardContent>
            </Card>
          </div>

        {/* Quick Actions */}
        {hasCompleteTeam && (
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>
                Manage the complete team for this audit
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link href={`/audit-management/audits/${auditId}/team/manage`}>
                <Button className="w-full bg-purple-600 hover:bg-purple-700">
                  <Users className="h-4 w-4 mr-2" />
                  Manage Current Team
                </Button>
              </Link>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
} 