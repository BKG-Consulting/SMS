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
  Trash2,
  ArrowLeft,
  CheckCircle,
  Clock,
  AlertCircle,
  RefreshCw
} from "lucide-react";
import { toast } from "sonner";
import { auditProgramService } from "@/api/auditProgramService";
import { useAuthStore } from "@/store/authStore";
import { roleCheck } from "@/utils/roleUtils";
import Link from "next/link";

export default function ManageTeamPage() {
  const params = useParams();
  const router = useRouter();
  const auditId = params.auditId as string;
  const { user } = useAuthStore();
  
  const [audit, setAudit] = useState<any>(null);
  const [program, setProgram] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  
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

  const handleRemoveTeamMember = async (userId: string) => {
    if (!confirm('Are you sure you want to remove this team member?')) return;
    
    try {
      setUpdating(true);
      await auditProgramService.removeTeamMember(auditId, userId);
      toast.success('Team member removed successfully');
      fetchAuditDetails(); // Refresh data
    } catch (error) {
      console.error('Error removing team member:', error);
      toast.error('Failed to remove team member');
    } finally {
      setUpdating(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ACCEPTED':
        return <Badge className="bg-green-100 text-green-800"><CheckCircle className="h-3 w-3 mr-1" />Accepted</Badge>;
      case 'DECLINED':
        return <Badge className="bg-red-100 text-red-800"><AlertCircle className="h-3 w-3 mr-1" />Declined</Badge>;
      case 'PENDING':
      default:
        return <Badge className="bg-yellow-100 text-yellow-800"><Clock className="h-3 w-3 mr-1" />Pending</Badge>;
    }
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

  const teamMembers = audit.teamMembers || [];
  const teamLeader = teamMembers.find((tm: any) => tm.role === 'TEAM_LEADER');
  const teamMembersList = teamMembers.filter((tm: any) => tm.role === 'TEAM_MEMBER');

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
          
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Manage Team</h1>
              <p className="text-gray-600">
                Audit #{audit.auditNo} - {audit.type} | {program?.title}
              </p>
            </div>
            <Button 
              onClick={fetchAuditDetails}
              disabled={updating}
              variant="outline"
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${updating ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>

        {/* Team Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="bg-gradient-to-r from-blue-50 to-blue-100 border-blue-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-blue-700">Team Leader</p>
                  <p className="text-2xl font-bold text-blue-900">
                    {teamLeader ? "Assigned" : "Not Assigned"}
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
                  <p className="text-2xl font-bold text-green-900">{teamMembersList.length}</p>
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
                  <p className="text-2xl font-bold text-yellow-900">
                    {teamMembers.filter((tm: any) => tm.status === 'PENDING').length}
                  </p>
                </div>
                <Clock className="h-8 w-8 text-yellow-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Team Leader Section */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Crown className="h-5 w-5" />
              Team Leader
            </CardTitle>
            <CardDescription>
              The team leader is responsible for coordinating the audit activities
            </CardDescription>
          </CardHeader>
          <CardContent>
            {teamLeader ? (
              <div className="flex items-center justify-between p-4 border rounded-lg bg-blue-50">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center">
                    <span className="text-sm font-bold">
                      {teamLeader.user.firstName?.[0]}{teamLeader.user.lastName?.[0]}
                    </span>
                  </div>
                  <div>
                    <p className="font-medium text-lg">
                      {teamLeader.user.firstName} {teamLeader.user.lastName}
                    </p>
                    <p className="text-sm text-gray-600">{teamLeader.user.email}</p>
                    <div className="flex items-center gap-2 mt-2">
                      {getStatusBadge(teamLeader.status)}
                      <span className="text-xs text-gray-500">
                        Appointed: {new Date(teamLeader.appointedAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => handleRemoveTeamMember(teamLeader.userId)}
                  disabled={updating}
                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Remove
                </Button>
              </div>
            ) : (
              <div className="text-center py-8">
                <Crown className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No Team Leader Assigned</h3>
                <p className="text-gray-600 mb-4">
                  A team leader needs to be assigned for this audit.
                </p>
                <Link href={`/audit-management/audits/${auditId}/team/appoint-leader`}>
                  <Button>
                    <UserPlus className="h-4 w-4 mr-2" />
                    Appoint Team Leader
                  </Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Team Members Section */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Team Members
                </CardTitle>
                <CardDescription>
                  Team members who will participate in the audit
                </CardDescription>
              </div>
              <Link href={`/audit-management/audits/${auditId}/team/appoint-members`}>
                <Button>
                  <UserPlus className="h-4 w-4 mr-2" />
                  Add Members
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {teamMembersList.length > 0 ? (
              <div className="space-y-4">
                {teamMembersList.map((member: any) => (
                  <div key={member.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-green-100 text-green-600 rounded-full flex items-center justify-center">
                        <span className="text-sm font-bold">
                          {member.user.firstName?.[0]}{member.user.lastName?.[0]}
                        </span>
                      </div>
                      <div>
                        <p className="font-medium text-lg">
                          {member.user.firstName} {member.user.lastName}
                        </p>
                        <p className="text-sm text-gray-600">{member.user.email}</p>
                        <div className="flex items-center gap-2 mt-2">
                          {getStatusBadge(member.status)}
                          <span className="text-xs text-gray-500">
                            Appointed: {new Date(member.appointedAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    </div>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => handleRemoveTeamMember(member.userId)}
                      disabled={updating}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Remove
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No Team Members Assigned</h3>
                <p className="text-gray-600 mb-4">
                  Team members need to be assigned for this audit.
                </p>
                <Link href={`/audit-management/audits/${auditId}/team/appoint-members`}>
                  <Button>
                    <UserPlus className="h-4 w-4 mr-2" />
                    Appoint Team Members
                  </Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
} 