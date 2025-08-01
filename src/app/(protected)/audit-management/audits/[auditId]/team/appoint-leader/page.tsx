"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Crown, 
  ArrowLeft,
  UserPlus,
  Search,
  CheckCircle,
  Loader2,
  RefreshCw
} from "lucide-react";
import { toast } from "sonner";
import { auditProgramService } from "@/api/auditProgramService";
import { useAuthStore } from "@/store/authStore";
import { roleCheck } from "@/utils/roleUtils";
import Link from "next/link";

interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  roles?: Array<{
    name: string;
    type?: 'global' | 'department';
    department?: string;
  }>;
  isPreferredLeader?: boolean;
}

export default function AppointTeamLeaderPage() {
  const params = useParams();
  const router = useRouter();
  const auditId = params.auditId as string;
  const { user } = useAuthStore();
  
  const [audit, setAudit] = useState<any>(null);
  const [program, setProgram] = useState<any>(null);
  const [eligibleUsers, setEligibleUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  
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
      
      // Fetch eligible team leaders
      await fetchEligibleTeamLeaders();
    } catch (error) {
      console.error('Error fetching audit details:', error);
      toast.error('Failed to fetch audit details');
      router.push('/audit-management/audits/team-management');
    } finally {
      setLoading(false);
    }
  };

  const fetchEligibleTeamLeaders = async () => {
    try {
      setLoadingUsers(true);
      const response = await auditProgramService.getEligibleTeamLeaders(auditId);
      setEligibleUsers(response.users || []);
    } catch (error) {
      console.error('Error fetching eligible team leaders:', error);
      toast.error('Failed to fetch eligible team leaders');
    } finally {
      setLoadingUsers(false);
    }
  };

  const handleAssignTeamLeader = async (userId: string) => {
    try {
      setUpdating(true);
      await auditProgramService.assignTeamLeader(auditId, userId);
      toast.success("Team leader assigned successfully.");
      router.push('/audit-management/audits/team-management');
    } catch (error: any) {
      console.error('Error assigning team leader:', error);
      toast.error(error.message || 'Failed to assign team leader');
    } finally {
      setUpdating(false);
    }
  };

  const filteredUsers = eligibleUsers.filter(user => 
    user.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const canAppointLeader = () => {
    if (!audit?.teamLeaderAppointmentDate) return false;
    return new Date() >= new Date(audit.teamLeaderAppointmentDate);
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
          <p className="text-gray-600 mb-6">You don't have permission to appoint team leaders.</p>
          <Link href="/audit-management/audits/team-management">
            <Button>Back to Team Management</Button>
          </Link>
        </div>
      </div>
    );
  }

  if (!canAppointLeader()) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-4xl mx-auto">
          <Link 
            href={`/audit-management/audits/${auditId}/team/manage`}
            className="inline-flex items-center text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Manage Team
          </Link>
          
          <Card>
            <CardContent className="p-8 text-center">
              <Crown className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Appointment Not Available</h3>
              <p className="text-gray-600 mb-4">
                Team leader appointments can be made on or after {new Date(audit.teamLeaderAppointmentDate).toLocaleDateString()}.
              </p>
              <Link href={`/audit-management/audits/${auditId}/team/manage`}>
                <Button>Back to Manage Team</Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <Link 
            href={`/audit-management/audits/${auditId}/team/manage`}
            className="inline-flex items-center text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Manage Team
          </Link>
          
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Appoint Team Leader</h1>
              <p className="text-gray-600">
                Audit #{audit.auditNo} - {audit.type} | {program?.title}
              </p>
            </div>
            <Button 
              onClick={fetchEligibleTeamLeaders}
              disabled={loadingUsers}
              variant="outline"
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${loadingUsers ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>

        {/* Current Team Leader Status */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Crown className="h-5 w-5" />
              Current Team Leader Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            {audit.teamMembers?.find((tm: any) => tm.role === 'TEAM_LEADER') ? (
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
            ) : (
              <div className="p-4 border rounded-lg bg-yellow-50">
                <p className="text-yellow-800">No team leader has been assigned yet.</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Eligible Team Leaders */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserPlus className="h-5 w-5" />
              Eligible Team Leaders
            </CardTitle>
            <CardDescription>
              Select a team leader from the eligible users below
            </CardDescription>
          </CardHeader>
          <CardContent>
            {/* Search */}
            <div className="mb-6">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <input
                  type="text"
                  placeholder="Search users..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            {loadingUsers ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin mr-2" />
                <span>Loading eligible team leaders...</span>
              </div>
            ) : eligibleUsers.length === 0 ? (
              <div className="text-center py-8">
                <UserPlus className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No Eligible Team Leaders</h3>
                <p className="text-gray-600 mb-4">
                  There are no eligible users to appoint as team leader.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredUsers.map((user) => (
                  <div key={user.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center">
                        <span className="text-sm font-bold">
                          {user.firstName?.[0]}{user.lastName?.[0]}
                        </span>
                      </div>
                      <div>
                        <p className="font-medium text-lg">
                          {user.firstName} {user.lastName}
                        </p>
                        <p className="text-sm text-gray-600">{user.email}</p>
                        {user.isPreferredLeader && (
                          <Badge className="mt-1 bg-green-100 text-green-800">
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Preferred Leader
                          </Badge>
                        )}
                      </div>
                    </div>
                    <Button 
                      onClick={() => handleAssignTeamLeader(user.id)}
                      disabled={updating}
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      {updating ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      ) : (
                        <Crown className="h-4 w-4 mr-2" />
                      )}
                      Appoint as Leader
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
} 