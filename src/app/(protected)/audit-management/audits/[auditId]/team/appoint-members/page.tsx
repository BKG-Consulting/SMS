"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Users, 
  ArrowLeft,
  UserPlus,
  Search,
  CheckCircle,
  Loader2,
  RefreshCw,
  CheckSquare,
  Square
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
}

export default function AppointTeamMembersPage() {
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
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  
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
      
      // Fetch eligible team members
      await fetchEligibleTeamMembers();
    } catch (error) {
      console.error('Error fetching audit details:', error);
      toast.error('Failed to fetch audit details');
      router.push('/audit-management/audits/team-management');
    } finally {
      setLoading(false);
    }
  };

  const fetchEligibleTeamMembers = async () => {
    try {
      setLoadingUsers(true);
      const response = await auditProgramService.getEligibleTeamMembers(auditId);
      setEligibleUsers(response.users || []);
    } catch (error) {
      console.error('Error fetching eligible team members:', error);
      toast.error('Failed to fetch eligible team members');
    } finally {
      setLoadingUsers(false);
    }
  };

  const handleAddTeamMembers = async () => {
    if (selectedUserIds.length === 0) {
      toast.error('Please select at least one team member');
      return;
    }

    try {
      setUpdating(true);
      await auditProgramService.addTeamMembers(auditId, selectedUserIds);
      toast.success("Team members added successfully.");
      setSelectedUserIds([]);
      router.push('/audit-management/audits/team-management');
    } catch (error: any) {
      console.error('Error adding team members:', error);
      toast.error(error.message || 'Failed to add team members');
    } finally {
      setUpdating(false);
    }
  };

  const handleUserSelection = (userId: string) => {
    setSelectedUserIds(prev => 
      prev.includes(userId) 
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const handleSelectAll = () => {
    const filteredUserIds = filteredUsers.map(user => user.id);
    setSelectedUserIds(filteredUserIds);
  };

  const handleDeselectAll = () => {
    setSelectedUserIds([]);
  };

  const filteredUsers = eligibleUsers.filter(user => 
    user.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const canAppointMembers = () => {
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
          <p className="text-gray-600 mb-6">You don't have permission to appoint team members.</p>
          <Link href="/audit-management/audits/team-management">
            <Button>Back to Team Management</Button>
          </Link>
        </div>
      </div>
    );
  }

  if (!canAppointMembers()) {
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
              <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Appointment Not Available</h3>
              <p className="text-gray-600 mb-4">
                Team member appointments can be made on or after {new Date(audit.teamMemberAppointmentDate).toLocaleDateString()}.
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
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Appoint Team Members</h1>
              <p className="text-gray-600">
                Audit #{audit.auditNo} - {audit.type} | {program?.title}
              </p>
            </div>
            <Button 
              onClick={fetchEligibleTeamMembers}
              disabled={loadingUsers}
              variant="outline"
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${loadingUsers ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>

        {/* Current Team Members Status */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Current Team Members
            </CardTitle>
          </CardHeader>
          <CardContent>
            {audit.teamMembers?.filter((tm: any) => tm.role === 'TEAM_MEMBER').length > 0 ? (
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
            ) : (
              <div className="p-4 border rounded-lg bg-yellow-50">
                <p className="text-yellow-800">No team members have been assigned yet.</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Eligible Team Members */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserPlus className="h-5 w-5" />
              Eligible Team Members
            </CardTitle>
            <CardDescription>
              Select team members from the eligible users below
            </CardDescription>
          </CardHeader>
          <CardContent>
            {/* Search and Selection Controls */}
            <div className="mb-6 space-y-4">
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
              
              <div className="flex items-center gap-4">
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={handleSelectAll}
                >
                  <CheckSquare className="h-4 w-4 mr-2" />
                  Select All
                </Button>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={handleDeselectAll}
                >
                  <Square className="h-4 w-4 mr-2" />
                  Deselect All
                </Button>
                <span className="text-sm text-gray-600">
                  {selectedUserIds.length} of {filteredUsers.length} selected
                </span>
              </div>
            </div>

            {loadingUsers ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin mr-2" />
                <span>Loading eligible team members...</span>
              </div>
            ) : eligibleUsers.length === 0 ? (
              <div className="text-center py-8">
                <UserPlus className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No Eligible Team Members</h3>
                <p className="text-gray-600 mb-4">
                  There are no eligible users to appoint as team members.
                </p>
              </div>
            ) : (
              <>
                <div className="space-y-3 mb-6">
                  {filteredUsers.map((user) => (
                    <div 
                      key={user.id} 
                      className={`flex items-center justify-between p-4 border rounded-lg cursor-pointer transition-colors ${
                        selectedUserIds.includes(user.id) 
                          ? 'bg-blue-50 border-blue-200' 
                          : 'hover:bg-gray-50'
                      }`}
                      onClick={() => handleUserSelection(user.id)}
                    >
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-3">
                          {selectedUserIds.includes(user.id) ? (
                            <CheckSquare className="h-5 w-5 text-blue-600" />
                          ) : (
                            <Square className="h-5 w-5 text-gray-400" />
                          )}
                          <div className="w-12 h-12 bg-green-100 text-green-600 rounded-full flex items-center justify-center">
                            <span className="text-sm font-bold">
                              {user.firstName?.[0]}{user.lastName?.[0]}
                            </span>
                          </div>
                        </div>
                        <div>
                          <p className="font-medium text-lg">
                            {user.firstName} {user.lastName}
                          </p>
                          <p className="text-sm text-gray-600">{user.email}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Add Selected Members Button */}
                {selectedUserIds.length > 0 && (
                  <div className="flex justify-end">
                    <Button 
                      onClick={handleAddTeamMembers}
                      disabled={updating}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      {updating ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      ) : (
                        <UserPlus className="h-4 w-4 mr-2" />
                      )}
                      Add {selectedUserIds.length} Member{selectedUserIds.length > 1 ? 's' : ''}
                    </Button>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
} 