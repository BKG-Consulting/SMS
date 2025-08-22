"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Users, 
  Crown, 
  Calendar,
  ArrowRight,
  CheckCircle,
  Clock,
  AlertCircle,
  Eye,
  UserPlus,
  Bell
} from "lucide-react";
import { toast } from "sonner";
import { auditProgramService } from "@/api/auditProgramService";
import { sendGeneralAuditNotification, checkNotificationEligibility, getNotificationStatus } from "@/api/auditService";
import { useAuth } from "@/context/auth-context";

import { usePermissionAction } from "@/hooks/usePermissionAction";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function TeamManagementDashboard() {
  const router = useRouter();
  const { user, token: accessToken } = useAuth();
  const { executeWithPermission } = usePermissionAction();
  const [programs, setPrograms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [sendingNotifications, setSendingNotifications] = useState<Set<string>>(new Set());
  const [notificationStatuses, setNotificationStatuses] = useState<Record<string, any>>({});
  const [navigatingAuditId, setNavigatingAuditId] = useState<string | null>(null);

  // Helper function to format notification time
  const formatNotificationTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
    return date.toLocaleDateString();
  };

  useEffect(() => {
    fetchApprovedPrograms();
  }, []);



  const fetchApprovedPrograms = async () => {
    try {
      setLoading(true);
      const response = await auditProgramService.getAuditPrograms({ 
        status: 'APPROVED',
        includeAudits: true 
      });
      setPrograms(response.data);
      
      // Load notification statuses for all audits
      await loadNotificationStatuses(response.data);
    } catch (error) {
      console.error('Error fetching approved programs:', error);
      toast.error('Failed to fetch audit programs');
    } finally {
      setLoading(false);
    }
  };

  // Load notification statuses for all audits
  const loadNotificationStatuses = async (programsData: any[]) => {
    if (!accessToken) return;
    
    try {
      const allAudits = programsData.flatMap(program => program.audits || []);
      const statusPromises = allAudits.map(async (audit: any) => {
        try {
          const statusResponse = await getNotificationStatus(audit.id, accessToken);
          return { auditId: audit.id, status: statusResponse.status };
        } catch (error) {
          console.error(`Error loading status for audit ${audit.id}:`, error);
          return { auditId: audit.id, status: null };
        }
      });
      
      const statusResults = await Promise.all(statusPromises);
      const statusMap = statusResults.reduce((acc, result) => {
        if (result.status) {
          acc[result.auditId] = result.status;
        }
        return acc;
      }, {} as Record<string, any>);
      
      setNotificationStatuses(statusMap);
    } catch (error) {
      console.error('Error loading notification statuses:', error);
    }
  };

  const handleSendNotification = async (auditId: string) => {
    const result = await executeWithPermission(
      'auditProgram:create',
      async () => {
        setSendingNotifications(prev => new Set(prev).add(auditId));
        
        if (!accessToken) {
          toast.error('Authentication required');
          return;
        }

        // First check eligibility using concrete business logic
        const eligibilityResponse = await checkNotificationEligibility(auditId, accessToken);
        const eligibility = eligibilityResponse.eligibility;

        if (!eligibility.canSend) {
          toast.error(eligibility.reason);
          return;
        }

        // Show warning if this is a resend
        if (eligibility.warning) {
          const confirmed = window.confirm(`${eligibility.reason}\n\nDo you want to proceed?`);
          if (!confirmed) {
            return;
          }
        }

        await sendGeneralAuditNotification(auditId, accessToken);
        toast.success('General audit notification sent successfully');
        
        // Refresh the programs data to get the latest notification status from the server
        await fetchApprovedPrograms();
        
        // Also refresh the notification status for this specific audit
        await refreshNotificationStatus(auditId);
      },
      {
        successMessage: "Notification sent successfully!",
        permissionDeniedMessage: "You don't have permission to send notifications."
      }
    );

    // Handle any errors that weren't caught by executeWithPermission
    if (!result.success && !result.error?.includes('permission')) {
      console.error('Error sending notification:', result.error);
      // Check if it's the idempotency error and show a more specific message
      if (result.error?.includes('already sent recently')) {
        toast.error('Notification already sent recently. Please wait before sending again.');
      } else {
        toast.error(result.error || 'Failed to send notification');
      }
    }

    // Always clean up the loading state
    setSendingNotifications(prev => {
      const newSet = new Set(prev);
      newSet.delete(auditId);
      return newSet;
    });
  };

  // Function to refresh notification status for a specific audit
  const refreshNotificationStatus = async (auditId: string) => {
    try {
      if (!accessToken) return;
      
      const statusResponse = await getNotificationStatus(auditId, accessToken);
      setNotificationStatuses(prev => ({
        ...prev,
        [auditId]: statusResponse.status
      }));
    } catch (error) {
      console.error('Error refreshing notification status:', error);
    }
  };

  const getTeamStats = (audit: any) => {
    const teamMembers = audit.teamMembers || [];
    const stats = {
      leader: teamMembers.filter((tm: any) => tm.role === 'TEAM_LEADER').length,
      members: teamMembers.filter((tm: any) => tm.role === 'TEAM_MEMBER').length,
      accepted: teamMembers.filter((tm: any) => tm.status === 'ACCEPTED').length,
      pending: teamMembers.filter((tm: any) => tm.status === 'PENDING').length,
    };
    

    
    return stats;
  };

  const canAppointLeader = (audit: any) => {
    if (!audit.teamLeaderAppointmentDate) return false;
    return new Date() >= new Date(audit.teamLeaderAppointmentDate);
  };

  const canAppointMembers = (audit: any) => {
    if (!audit.teamMemberAppointmentDate) return false;
    return new Date() >= new Date(audit.teamMemberAppointmentDate);
  };

  const getOverallStats = () => {
    let totalAudits = 0;
    let auditsNeedingLeader = 0;
    let auditsNeedingMembers = 0;
    let auditsComplete = 0;

    programs.forEach(program => {
      program.audits?.forEach((audit: any) => {
        totalAudits++;
        const stats = getTeamStats(audit);
        
        if (stats.leader === 0 && canAppointLeader(audit)) {
          auditsNeedingLeader++;
        }
        if (stats.members === 0 && canAppointMembers(audit)) {
          auditsNeedingMembers++;
        }
        if (stats.leader > 0 && stats.members > 0) {
          auditsComplete++;
        }
      });
    });

    return { totalAudits, auditsNeedingLeader, auditsNeedingMembers, auditsComplete };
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

  const stats = getOverallStats() as { totalAudits: number; auditsNeedingLeader: number; auditsNeedingMembers: number; auditsComplete: number };

  // Helper function to check if current user is team leader for a specific audit
  const isTeamLeaderForAudit = (auditId: string) => {
    if (!user?.id || !auditId) return false;
    
    // Find the audit in all programs
    for (const program of programs) {
      const audit = program.audits?.find((a: any) => a.id === auditId);
      if (audit && audit.teamMembers) {
        const isLeader = audit.teamMembers.some((member: any) => 
          member.user?.id === user.id && member.role === 'TEAM_LEADER'
        );
        return isLeader;
      }
    }
    return false;
  };



  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Team Management Dashboard</h1>
          <p className="text-gray-600">
            Manage team appointments for approved audit programs
          </p>
        </div>

        {/* Overview Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="bg-gradient-to-r from-blue-50 to-blue-100 border-blue-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-blue-700">Total Audits</p>
                  <p className="text-2xl font-bold text-blue-900">{stats.totalAudits}</p>
                </div>
                <Users className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-r from-orange-50 to-orange-100 border-orange-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-orange-700">Need Team Leaders</p>
                  <p className="text-2xl font-bold text-orange-900">{stats.auditsNeedingLeader}</p>
                </div>
                <Crown className="h-8 w-8 text-orange-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-r from-yellow-50 to-yellow-100 border-yellow-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-yellow-700">Need Team Members</p>
                  <p className="text-2xl font-bold text-yellow-900">{stats.auditsNeedingMembers}</p>
                </div>
                <UserPlus className="h-8 w-8 text-yellow-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-r from-green-50 to-green-100 border-green-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-green-700">Teams Complete</p>
                  <p className="text-2xl font-bold text-green-900">{stats.auditsComplete}</p>
                </div>
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Programs List */}
        <div className="space-y-6">
          {programs.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center">
                <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No Approved Programs</h3>
                <p className="text-gray-600 mb-4">
                  There are no approved audit programs that need team management.
                </p>
                <Link href="/audit-management/audit-programs">
                  <Button>View Audit Programs</Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            programs.map((program) => (
              <Card key={program.id} className="border-2 border-gray-200">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <Calendar className="h-5 w-5" />
                        {program.title}
                      </CardTitle>
                      <CardDescription>
                        Status: {program.status} | Audits: {program.audits?.length || 0}
                      </CardDescription>
                    </div>
                    <Link href={`/audit-management/audit-programs/${program.id}`}>
                      <Button variant="outline" size="sm">
                        <Eye className="h-4 w-4 mr-2" />
                        View Program
                      </Button>
                    </Link>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {program.audits && program.audits.length > 0 ? (
                      program.audits.map((audit: any) => {
                        const auditStats = getTeamStats(audit);
                        const needsLeader = auditStats.leader === 0 && canAppointLeader(audit);
                        const needsMembers = auditStats.members === 0 && canAppointMembers(audit);
                        

                        
                        return (
                          <div key={audit.id} className="flex items-center justify-between p-4 border rounded-lg bg-gray-50">
                            <div className="flex items-center gap-4">
                              <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center">
                                <span className="text-sm font-bold">{audit.auditNo}</span>
                              </div>
                              <div>
                                <p className="font-medium">{audit.type}</p>
                                <div className="flex items-center gap-4 text-sm text-gray-600">
                                  <span>Team Leader: {auditStats.leader > 0 ? '✅ Assigned' : '❌ Pending'}</span>
                                  <span>Team Members: {auditStats.members > 0 ? '✅ Assigned' : '❌ Pending'}</span>
                                  {auditStats.leader === 0 && auditStats.members === 0 && (
                                    <Badge variant="outline" className="text-orange-600 border-orange-200">
                                      Needs Team Setup
                                    </Badge>
                                  )}
                                  {auditStats.leader > 0 && auditStats.members === 0 && (
                                    <Badge variant="outline" className="text-blue-600 border-blue-200">
                                      Needs Members
                                    </Badge>
                                  )}
                                  {auditStats.leader === 0 && auditStats.members > 0 && (
                                    <Badge variant="outline" className="text-purple-600 border-purple-200">
                                      Needs Leader
                                    </Badge>
                                  )}
                                  {auditStats.leader > 0 && auditStats.members > 0 && (
                                    <Badge variant="outline" className="text-green-600 border-green-200">
                                      Team Complete
                                    </Badge>
                                  )}
                                  {/* Use concrete notification status */}
                                  {notificationStatuses[audit.id]?.notificationSent && (
                                    <TooltipProvider>
                                      <Tooltip>
                                        <TooltipTrigger asChild>
                                    <Badge variant="outline" className="text-purple-600 border-purple-200">
                                            <Bell className="h-3 w-3 mr-1" />
                                            Sent {formatNotificationTime(notificationStatuses[audit.id].notificationSentAt)}
                                    </Badge>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                          <p>Sent on: {new Date(notificationStatuses[audit.id].notificationSentAt).toLocaleString()}</p>
                                          {notificationStatuses[audit.id].notificationSentBy && (
                                            <p>Sent by: {notificationStatuses[audit.id].notificationSentBy.firstName} {notificationStatuses[audit.id].notificationSentBy.lastName}</p>
                                          )}
                                        </TooltipContent>
                                      </Tooltip>
                                    </TooltipProvider>
                                  )}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              {/* Show specific actions based on current team status - Always render, check permissions on click */}
                              {auditStats.leader === 0 && auditStats.members === 0 && (
                                <Button
                                  size="sm"
                                  className="bg-blue-600 hover:bg-blue-700"
                                  onClick={async () => {
                                    await executeWithPermission(
                                      'auditProgram:create',
                                      async () => {
                                        setNavigatingAuditId(audit.id);
                                        router.push(`/audit-management/audits/${audit.id}/team`);
                                      },
                                      {
                                        permissionDeniedMessage: 'You don\'t have permission to appoint team leaders.'
                                      }
                                    );
                                  }}
                                  disabled={navigatingAuditId === audit.id}
                                >
                                  <Crown className="h-4 w-4 mr-2" />
                                  {navigatingAuditId === audit.id ? 'Opening…' : 'Appoint Leader'}
                                </Button>
                              )}
                              {auditStats.leader === 0 && auditStats.members > 0 && (
                                <Button
                                  size="sm"
                                  className="bg-blue-600 hover:bg-blue-700"
                                  onClick={async () => {
                                    await executeWithPermission(
                                      'auditProgram:create',
                                      async () => {
                                        setNavigatingAuditId(audit.id);
                                        router.push(`/audit-management/audits/${audit.id}/team`);
                                      },
                                      {
                                        permissionDeniedMessage: 'You don\'t have permission to appoint team leaders.'
                                      }
                                    );
                                  }}
                                  disabled={navigatingAuditId === audit.id}
                                >
                                  <Crown className="h-4 w-4 mr-2" />
                                  {navigatingAuditId === audit.id ? 'Opening…' : 'Appoint Leader'}
                                </Button>
                              )}
                              {/* Show Appoint Members for audits with team leader but no members */}
                              {auditStats.leader > 0 && auditStats.members === 0 && (
                                <Button
                                  size="sm"
                                  className="bg-green-600 hover:bg-green-700"
                                  onClick={async () => {
                                    await executeWithPermission(
                                      'auditProgram:create',
                                      async () => {
                                        setNavigatingAuditId(audit.id);
                                        router.push(`/audit-management/audits/${audit.id}/team`);
                                      },
                                      {
                                        permissionDeniedMessage: 'You don\'t have permission to appoint team members.'
                                      }
                                    );
                                  }}
                                  disabled={navigatingAuditId === audit.id}
                                >
                                  <Users className="h-4 w-4 mr-2" />
                                  {navigatingAuditId === audit.id ? 'Opening…' : 'Appoint Members'}
                                </Button>
                              )}
                              {/* Show View Team and Meeting Creation for audits with complete teams - Always render, check permissions on click */}
                              {auditStats.leader > 0 && auditStats.members > 0 && !needsLeader && !needsMembers && (
                                <div className="flex items-center gap-2">
                                  <Button 
                                    variant="outline" 
                                    size="sm"
                                    onClick={async () => {
                                      await executeWithPermission(
                                        'audit:read',
                                        async () => router.push(`/audit-management/audits/${audit.id}/team`),
                                        {
                                          permissionDeniedMessage: 'You don\'t have permission to view audit teams.'
                                        }
                                      );
                                    }}
                                  >
                                    <Eye className="h-4 w-4 mr-2" />
                                    View Team
                                  </Button>
                                  
                                  {/* Meeting Creation - Only for Team Leaders, check permission on click */}
                                  {isTeamLeaderForAudit(audit.id) && (
                                    <Button 
                                      size="sm" 
                                      variant="outline"
                                      className="border-blue-200 text-blue-700 hover:bg-blue-50"
                                      onClick={async () => {
                                        await executeWithPermission(
                                          'auditPlan:create',
                                          async () => router.push(`/audit-management/audits/${audit.id}`),
                                          {
                                            permissionDeniedMessage: 'You don\'t have permission to create audit plans.'
                                          }
                                        );
                                      }}
                                    >
                                      <Calendar className="h-4 w-4 mr-1" />
                                      Create Meetings
                                    </Button>
                                  )}
                                </div>
                              )}
                              {/* Show Send General Notification button - always show, permission checked on click */}
                              {notificationStatuses[audit.id]?.notificationSent ? (
                                <Button 
                                  size="sm" 
                                  variant="outline"
                                  className="text-purple-600 border-purple-200"
                                  disabled
                                >
                                  <Bell className="h-4 w-4 mr-2" />
                                  Notified
                                </Button>
                              ) : (
                                <Button 
                                  size="sm" 
                                  className="bg-purple-600 hover:bg-purple-700"
                                  onClick={() => handleSendNotification(audit.id)}
                                  disabled={sendingNotifications.has(audit.id)}
                                >
                                  <Bell className="h-4 w-4 mr-2" />
                                  {sendingNotifications.has(audit.id) ? 'Sending...' : 'Send General Notification'}
                                </Button>
                              )}
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div className="text-center py-4 text-gray-500">
                        No audits in this program
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
} 