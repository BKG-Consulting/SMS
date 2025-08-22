"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Users, 
  Crown, 
  UserPlus, 
  Calendar,
  ArrowLeft,
  CheckCircle,
  Clock,
  AlertCircle,
  Eye
} from "lucide-react";
import { toast } from "sonner";
import { auditProgramService } from "@/api/auditProgramService";
import { useAuthStore } from "@/store/authStore";
import { usePermissionAction } from "@/hooks/usePermissionAction";
import Link from "next/link";

export default function TeamManagementPage() {
  const params = useParams();
  const router = useRouter();
  const auditId = params.auditId as string;
  const { user } = useAuthStore();
  const { executeWithPermission } = usePermissionAction();
  
  const [audit, setAudit] = useState<any>(null);
  const [program, setProgram] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  const isTeamMember = audit?.teamMembers?.some((tm: any) => tm.userId === user?.id);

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
      
      // Fetch program details if we have the program ID
      if (response.audit.auditProgramId) {
        const programResponse = await auditProgramService.getAuditProgramById(response.audit.auditProgramId);
        setProgram(programResponse.auditProgram);
      }
    } catch (error) {
      console.error('Error fetching audit details:', error);
      toast.error('Failed to fetch audit details');
      router.push('/audit-management/audits');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return 'Not set';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getTeamStats = () => {
    if (!audit?.teamMembers) return { leader: 0, members: 0, accepted: 0, pending: 0 };
    
    return {
      leader: audit.teamMembers.filter((tm: any) => tm.role === 'TEAM_LEADER').length,
      members: audit.teamMembers.filter((tm: any) => tm.role === 'TEAM_MEMBER').length,
      accepted: audit.teamMembers.filter((tm: any) => tm.status === 'ACCEPTED').length,
      pending: audit.teamMembers.filter((tm: any) => tm.status === 'PENDING').length,
    };
  };

  const canAppointLeader = () => {
    if (program?.status !== 'APPROVED') return false;
    if (!audit?.teamLeaderAppointmentDate) return false;
    return new Date() >= new Date(audit.teamLeaderAppointmentDate);
  };

  const canAppointMembers = () => {
    if (program?.status !== 'APPROVED') return false;
    if (!audit?.teamMemberAppointmentDate) return false;
    return new Date() >= new Date(audit.teamMemberAppointmentDate);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-6xl mx-auto">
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
        <div className="max-w-6xl mx-auto text-center py-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Audit Not Found</h2>
          <p className="text-gray-600 mb-6">The audit you're looking for doesn't exist.</p>
          <Link href="/audit-management/audits">
            <Button>Back to Audits</Button>
          </Link>
        </div>
      </div>
    );
  }

  const stats = getTeamStats();

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <Link 
            href={`/audit-management/audit-programs/${audit.auditProgramId}`}
            className="inline-flex items-center text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Program Details
          </Link>
          
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Team Management</h1>
              <p className="text-gray-600">
                Audit #{audit.auditNo} - {audit.type} | {program?.title}
              </p>
            </div>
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
                    {stats.leader > 0 ? "Assigned" : "Pending"}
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
                  <p className="text-sm font-medium text-yellow-700">Accepted</p>
                  <p className="text-2xl font-bold text-yellow-900">{stats.accepted}</p>
                </div>
                <CheckCircle className="h-8 w-8 text-yellow-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-r from-orange-50 to-orange-100 border-orange-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-orange-700">Pending</p>
                  <p className="text-2xl font-bold text-orange-900">{stats.pending}</p>
                </div>
                <Clock className="h-8 w-8 text-orange-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Appointment Dates */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Appointment Schedule
            </CardTitle>
            <CardDescription>
              Key dates for team appointments and management review
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div>
                <h4 className="font-medium text-gray-900 mb-2">Team Leader Appointment</h4>
                <p className="text-sm text-gray-600">
                  {formatDate(audit.teamLeaderAppointmentDate)}
                </p>
                {canAppointLeader() && (
                  <Badge className="mt-2 bg-green-100 text-green-800">Ready to Appoint</Badge>
                )}
              </div>
              
              <div>
                <h4 className="font-medium text-gray-900 mb-2">Team Member Appointment</h4>
                <p className="text-sm text-gray-600">
                  {formatDate(audit.teamMemberAppointmentDate)}
                </p>
                {canAppointMembers() && (
                  <Badge className="mt-2 bg-green-100 text-green-800">Ready to Appoint</Badge>
                )}
              </div>
              
              <div>
                <h4 className="font-medium text-gray-900 mb-2">Management Review</h4>
                <p className="text-sm text-gray-600">
                  {formatDate(audit.managementReviewDateFrom)} - {formatDate(audit.managementReviewDateTo)}
                </p>
              </div>
              
              <div>
                <h4 className="font-medium text-gray-900 mb-2">Follow-up</h4>
                <p className="text-sm text-gray-600">
                  {formatDate(audit.followUpDateFrom)} - {formatDate(audit.followUpDateTo)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Action Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* MR Actions - Always render, check permissions on click */}
          <Card className="border-2 border-dashed border-blue-200 hover:border-blue-300 transition-colors">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-blue-700">
                <Crown className="h-5 w-5" />
                Appoint Team Leader
              </CardTitle>
              <CardDescription>
                Select a team leader for this audit
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <p className="text-sm text-gray-600">
                  {canAppointLeader() 
                    ? "You can now appoint a team leader for this audit."
                    : `Appointment available from ${formatDate(audit.teamLeaderAppointmentDate)}`
                  }
                </p>
                <Button 
                  onClick={async () => {
                    await executeWithPermission(
                      'auditProgram:create',
                      async () => {
                        router.push(`/audit-management/audits/${auditId}/team/appoint-leader`);
                      },
                      {
                        permissionDeniedMessage: 'You don\'t have permission to appoint team leaders.'
                      }
                    );
                  }}
                  disabled={!canAppointLeader()}
                  className="w-full"
                >
                  <UserPlus className="h-4 w-4 mr-2" />
                  Appoint Leader
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="border-2 border-dashed border-green-200 hover:border-green-300 transition-colors">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-green-700">
                <Users className="h-5 w-5" />
                Appoint Team Members
              </CardTitle>
              <CardDescription>
                Select team members for this audit
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <p className="text-sm text-gray-600">
                  {canAppointMembers() 
                    ? "You can now appoint team members for this audit."
                    : `Appointment available from ${formatDate(audit.teamMemberAppointmentDate)}`
                  }
                </p>
                <Button 
                  onClick={async () => {
                    await executeWithPermission(
                      'auditProgram:create',
                      async () => {
                        router.push(`/audit-management/audits/${auditId}/team/appoint-members`);
                      },
                      {
                        permissionDeniedMessage: 'You don\'t have permission to appoint team members.'
                      }
                    );
                  }}
                  disabled={!canAppointMembers()}
                  className="w-full"
                >
                  <UserPlus className="h-4 w-4 mr-2" />
                  Appoint Members
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="border-2 border-dashed border-purple-200 hover:border-purple-300 transition-colors">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-purple-700">
                <Eye className="h-5 w-5" />
                Manage Current Team
              </CardTitle>
              <CardDescription>
                View and manage the current team
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <p className="text-sm text-gray-600">
                  View team details, responses, and manage team composition
                </p>
                <Button 
                  onClick={async () => {
                    await executeWithPermission(
                      'audit:read',
                      async () => {
                        router.push(`/audit-management/audits/${auditId}/team/manage`);
                      },
                      {
                        permissionDeniedMessage: 'You don\'t have permission to manage audit teams.'
                      }
                    );
                  }}
                  className="w-full"
                >
                  <Eye className="h-4 w-4 mr-2" />
                  Manage Team
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Team Member Actions */}
          {isTeamMember && (
            <Card className="border-2 border-dashed border-orange-200 hover:border-orange-300 transition-colors">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-orange-700">
                  <AlertCircle className="h-5 w-5" />
                  Respond to Appointment
                </CardTitle>
                <CardDescription>
                  Accept or decline your team appointment
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <p className="text-sm text-gray-600">
                    You have been appointed to this audit team. Please respond to confirm your participation.
                  </p>
                  <Button 
                    onClick={() => router.push(`/audit-management/audits/${auditId}/team/respond`)}
                    className="w-full"
                  >
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Respond to Appointment
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Current Team Overview */}
        {audit.teamMembers && audit.teamMembers.length > 0 && (
          <Card className="mt-8">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Current Team
              </CardTitle>
              <CardDescription>
                Overview of the current team composition and status
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {audit.teamMembers.map((member: any) => (
                  <div key={member.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                        <span className="text-sm font-medium">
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
                    <div className="flex items-center gap-2">
                      <Badge variant={member.role === 'TEAM_LEADER' ? 'default' : 'secondary'}>
                        {member.role === 'TEAM_LEADER' ? (
                          <>
                            <Crown className="h-3 w-3 mr-1" />
                            Team Leader
                          </>
                        ) : (
                          <>
                            <Users className="h-3 w-3 mr-1" />
                            Team Member
                          </>
                        )}
                      </Badge>
                      <Badge 
                        variant={
                          member.status === 'ACCEPTED' ? 'default' :
                          member.status === 'DECLINED' ? 'destructive' :
                          'secondary'
                        }
                      >
                        {member.status === 'ACCEPTED' ? (
                          <>
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Accepted
                          </>
                        ) : member.status === 'DECLINED' ? (
                          <>
                            <AlertCircle className="h-3 w-3 mr-1" />
                            Declined
                          </>
                        ) : (
                          <>
                            <Clock className="h-3 w-3 mr-1" />
                            Pending
                          </>
                        )}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
} 