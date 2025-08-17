'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { useAuth } from '@/context/auth-context';
import { auditProgramService } from '@/api/auditProgramService';
import { usePermissionCheck } from '@/hooks/usePermissionCheck';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { 
  ArrowLeft, 
  Calendar, 
  Users, 
  Target, 
  FileText, 
  CheckCircle, 
  Clock,
  MapPin,
  AlertCircle,
  Play,
  Send,
  ClipboardList,
  Search,
  Loader2
} from 'lucide-react';
import { toast } from 'sonner';
import { Audit } from '@/types/audit';
import { RichTextEditor } from '@/components/ui/RichTextEditor';
import ManagementReviewInvitationModal from '@/components/meetings/ManagementReviewInvitationModal';
import { managementReviewService, ManagementReviewInvitationStatus } from '@/api/managementReviewService';
import { getCategorizationStatus, generatePartialReport, generateAuditReport, CategorizationStatus } from '@/api/auditReportService';

export default function AuditDetailsPage() {
  const { auditId } = useParams();
  const router = useRouter();
  const { accessToken } = useAuthStore();
  const { user } = useAuth();
  const [audit, setAudit] = useState<Audit | null>(null);
  const [program, setProgram] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showManagementReviewModal, setShowManagementReviewModal] = useState(false);
  const [invitationStatus, setInvitationStatus] = useState<ManagementReviewInvitationStatus | null>(null);
  const [categorizationStatus, setCategorizationStatus] = useState<CategorizationStatus | null>(null);
  const [generatingReport, setGeneratingReport] = useState(false);

  const { hasPermission } = usePermissionCheck();
  const [permissionsLoading, setPermissionsLoading] = useState(true);
  const [canManageTeams, setCanManageTeams] = useState(false);
  const [canCreateMeetings, setCanCreateMeetings] = useState(false);
  const [canCreateAuditPlan, setCanCreateAuditPlan] = useState(false);
  const [canApproveAuditPlan, setCanApproveAuditPlan] = useState(false);
  const [canDeclineAuditPlan, setCanDeclineAuditPlan] = useState(false);
  const [canSendManagementReviewInvitation, setCanSendManagementReviewInvitation] = useState(false);

  // Check permissions on mount
  useEffect(() => {
    const checkPermissions = async () => {
      try {
        const [manageTeams, createMeetings, createAuditPlan, approveAuditPlan, declineAuditPlan, sendManagementReview] = await Promise.all([
          hasPermission('audit:assign'),
          hasPermission('meeting:create'),
          hasPermission('auditPlan:create'),
          hasPermission('auditPlan:approve'),
          hasPermission('auditPlan:decline'),
          hasPermission('managementReview:create')
        ]);
        
        setCanManageTeams(manageTeams);
        setCanCreateMeetings(createMeetings);
        setCanCreateAuditPlan(createAuditPlan);
        setCanApproveAuditPlan(approveAuditPlan);
        setCanDeclineAuditPlan(declineAuditPlan);
        setCanSendManagementReviewInvitation(sendManagementReview);
      } catch (error) {
        console.error('Error checking permissions:', error);
        setCanManageTeams(false);
        setCanCreateMeetings(false);
        setCanCreateAuditPlan(false);
        setCanApproveAuditPlan(false);
        setCanDeclineAuditPlan(false);
        setCanSendManagementReviewInvitation(false);
      } finally {
        setPermissionsLoading(false);
      }
    };

    checkPermissions();
  }, [hasPermission]);

  useEffect(() => {
    if (auditId && accessToken) {
      fetchAuditDetails();
      fetchInvitationStatus();
      fetchCategorizationStatus();
    }
  }, [auditId, accessToken]);

  // Debug effect to log user and audit data
  useEffect(() => {
    console.log('👤 Current user data:', user);
    console.log('📋 Current audit data:', audit);
    if (audit?.teamMembers) {
      console.log('👥 Audit team members:', audit.teamMembers);
    }
  }, [user, audit]);

  const fetchAuditDetails = async () => {
    try {
      setLoading(true);
      console.log('🔍 Fetching audit details for auditId:', auditId);
      
      // Use the direct audit endpoint instead of searching through all programs
      const auditResponse = await auditProgramService.getAuditById(auditId as string, accessToken || undefined);
      console.log('📋 Audit response:', auditResponse);
      
      const foundAudit = auditResponse.audit;
      console.log('🎯 Found audit:', foundAudit);
      
      if (!foundAudit) {
        console.log('❌ Audit not found');
        toast.error('Audit not found');
        router.push('/audit-management/audit-programs');
        return;
      }
      
      // Fetch the program details for context
      console.log('📚 Fetching program details for programId:', foundAudit.auditProgramId);
      const programResponse = await auditProgramService.getAuditProgramById(foundAudit.auditProgramId, accessToken || undefined);
      console.log('📖 Program response:', programResponse);
      
      const foundProgram = programResponse.auditProgram;
      console.log('📋 Found program:', foundProgram);
      
      setAudit(foundAudit);
      setProgram(foundProgram);
      
    } catch (error) {
      console.error('❌ Error fetching audit details:', error);
      toast.error('Failed to fetch audit details');
      router.push('/audit-management/audit-programs');
    } finally {
      setLoading(false);
    }
  };

  const fetchInvitationStatus = async () => {
    try {
      const response = await managementReviewService.checkInvitationStatus(auditId as string);
      setInvitationStatus(response.data);
    } catch (error) {
      console.error('Error fetching invitation status:', error);
      // Don't show error toast as this is not critical
    }
  };

  const fetchCategorizationStatus = async () => {
    try {
      const response = await getCategorizationStatus(auditId as string, accessToken || '');
      setCategorizationStatus(response);
    } catch (error) {
      console.error('Error fetching categorization status:', error);
      // Don't show error toast as this is not critical
    }
  };

  const handleGenerateFullReport = async () => {
    if (!accessToken) return;
    
    setGeneratingReport(true);
    try {
      const result = await generateAuditReport(auditId as string, accessToken);
      toast.success('Full audit report generated successfully!');
      // Navigate to the document
      router.push(`/documents/${result.document.id}`);
    } catch (error: any) {
      console.error('Error generating full report:', error);
      toast.error(error.message || 'Failed to generate full audit report');
    } finally {
      setGeneratingReport(false);
    }
  };

  const handleGeneratePartialReport = async () => {
    if (!accessToken || !categorizationStatus) return;
    
    setGeneratingReport(true);
    try {
      const result = await generatePartialReport(
        auditId as string, 
        categorizationStatus.categorizationStatus.categorized, 
        accessToken
      );
      toast.success('Partial audit report generated successfully!');
      // Navigate to the document
      router.push(`/documents/${result.document.id}`);
    } catch (error: any) {
      console.error('Error generating partial report:', error);
      toast.error(error.message || 'Failed to generate partial audit report');
    } finally {
      setGeneratingReport(false);
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return 'Not set';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) {
        return 'Invalid date';
      }
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch {
      return 'Invalid date';
    }
  };

  // Helper function to check if current user is team leader for this audit
  const isTeamLeaderForAudit = () => {
    if (!user?.id || !audit?.teamMembers) return false;
    
    const isLeader = audit.teamMembers.some((member: any) => 
      member.user?.id === user.id && member.role === 'TEAM_LEADER'
    );
    return isLeader;
  };

  // Helper function to check if current user is a team member for this audit
  const isTeamMemberForAudit = () => {
    console.log('🔍 Checking if user is team member for audit:');
    console.log('User ID:', user?.id);
    console.log('Audit team members:', audit?.teamMembers);
    
    if (!user?.id || !audit?.teamMembers) {
      console.log('❌ Missing user ID or team members');
      return false;
    }
    
    const isMember = audit.teamMembers.some((member: any) => {
      const userMatch = member.user?.id === user.id;
      const roleMatch = member.role === 'TEAM_LEADER' || member.role === 'TEAM_MEMBER';
      // Temporarily allow PENDING status for testing - change back to 'ACCEPTED' for production
      const statusMatch = member.status === 'ACCEPTED' || member.status === 'PENDING';
      
      console.log(`Member check:`, {
        memberUserId: member.user?.id,
        memberRole: member.role,
        memberStatus: member.status,
        userMatch,
        roleMatch,
        statusMatch
      });
      
      return userMatch && roleMatch && statusMatch;
    });
    
    console.log('✅ Is team member result:', isMember);
    return isMember;
  };

  // Meeting creation functions
  const createPlanningMeeting = async () => {
    try {
      const response = await fetch(`/api/meetings/create/PLANNING/${auditId}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          venue: '',
          notes: '',
          scheduledAt: new Date().toISOString(),
          attendance: [],
          customAgendas: []
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to create planning meeting');
      }

      const data = await response.json();
      toast.success('Planning meeting created successfully!');
      
      // Navigate to the meetings page
      router.push('/audit-management/meetings');
    } catch (error: any) {
      console.error('Error creating planning meeting:', error);
      toast.error(error.message || 'Failed to create planning meeting');
    }
  };

  const createOpeningMeeting = async () => {
    try {
      const response = await fetch(`/api/meetings/create/OPENING/${auditId}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          venue: '',
          notes: '',
          scheduledAt: new Date().toISOString(),
          attendance: [],
          customAgendas: []
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to create opening meeting');
      }

      const data = await response.json();
      toast.success('Opening meeting created successfully!');
      
      // Navigate to the meetings page
      router.push('/audit-management/meetings');
    } catch (error: any) {
      console.error('Error creating opening meeting:', error);
      toast.error(error.message || 'Failed to create opening meeting');
    }
  };

  const createClosingMeeting = async () => {
    try {
      const response = await fetch(`/api/meetings/create/CLOSING/${auditId}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          venue: '',
          notes: '',
          scheduledAt: new Date().toISOString(),
          attendance: [],
          customAgendas: []
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to create closing meeting');
      }

      const data = await response.json();
      toast.success('Closing meeting created successfully!');
      
      // Navigate to the meetings page
      router.push('/audit-management/meetings');
    } catch (error: any) {
      console.error('Error creating closing meeting:', error);
      toast.error(error.message || 'Failed to create closing meeting');
    }
  };

  const getAuditTypeColor = (type: string) => {
    const colors: { [key: string]: string } = {
      'FIRST_INTERNAL': 'bg-blue-100 text-blue-800',
      'FIRST_SURVEILLANCE': 'bg-green-100 text-green-800',
      'SECOND_INTERNAL': 'bg-purple-100 text-purple-800',
      'SECOND_SURVEILLANCE': 'bg-orange-100 text-orange-800',
      'THIRD_INTERNAL': 'bg-red-100 text-red-800',
      'RECERTIFICATION': 'bg-indigo-100 text-indigo-800'
    };
    return colors[type] || 'bg-gray-100 text-gray-800';
  };

  const getStatusColor = (status: string) => {
    const colors: { [key: string]: string } = {
      'OPEN': 'bg-yellow-100 text-yellow-800',
      'COMPLETED': 'bg-green-100 text-green-800',
      'CANCELLED': 'bg-red-100 text-red-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center py-12">
          <div className="flex items-center gap-3">
            <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
            <span className="text-gray-600">Loading audit details...</span>
          </div>
        </div>

      {/* Management Review Invitation Modal */}
      {audit && (
        <ManagementReviewInvitationModal
          isOpen={showManagementReviewModal}
          onClose={() => setShowManagementReviewModal(false)}
          audit={audit}
        />
      )}
      </div>
    );
  }

  if (!audit) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center py-12">
          <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Audit Not Found</h2>
          <p className="text-gray-600 mb-4">The audit you're looking for doesn't exist or has been removed.</p>
          <Button onClick={() => router.push('/audit-management/audit-programs')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Audit Programs
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        {/* Breadcrumbs */}
      

        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <Button 
              variant="outline" 
              onClick={() => router.push(`/audit-management/audit-programs/${program?.id}`)}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Program
            </Button>
            <div className="h-6 w-px bg-gray-300" />
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                {program?.title}
              </h1>
              <p className="text-gray-600">
                {audit.type.replace(/_/g, ' ')}
              </p>
            </div>
          </div>
          
          {/* Status and Action Badges */}
          <div className="flex items-center gap-3">
            <Badge className={getStatusColor(audit.status)}>
              {audit.status}
            </Badge>
            {isTeamLeaderForAudit() && (
              <Badge className="bg-blue-100 text-blue-800 border-blue-200">
                <Users className="h-3 w-3 mr-1" />
                Team Leader
              </Badge>
            )}
            
          </div>
        </div>
      </div>

      {/* Quick Actions Section */}
      {audit.status === 'OPEN' && (
        <div className="mb-6">
          <div className="flex items-center gap-3 flex-wrap">
            {/* Meeting Management Buttons */}
            <div className="flex items-center gap-2">
              {isTeamLeaderForAudit() && (
                <Button
                  variant="default"
                  onClick={() => router.push(`/audit-management/meetings/planning-meeting/${audit.id}`)}
                  className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white"
                >
                  <Calendar className="h-4 w-4" />
                  Planning Meeting
                </Button>
              )}
              {isTeamLeaderForAudit() && (
                <Button 
                  variant="default"
                  onClick={() => router.push(`/audit-management/audits/${audit.id}/opening-meeting`)}
                  className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white"
                >
                  <Play className="h-4 w-4" />
                  Opening Meeting
                </Button>
              )}
              {isTeamLeaderForAudit() && (
                <Button 
                  variant="default"
                  onClick={() => router.push(`/audit-management/audits/${audit.id}/closing-meeting`)}
                  className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white"
                >
                  <CheckCircle className="h-4 w-4" />
                  Closing Meeting
                </Button>
              )}
              {!permissionsLoading && canSendManagementReviewInvitation && (
                <>
                  {!invitationStatus?.invitationSent ? (
                    <Button 
                      variant="default"
                      onClick={() => setShowManagementReviewModal(true)}
                      className="flex items-center gap-2 bg-purple-600 hover:bg-purple-700 text-white"
                    >
                      <Send className="h-4 w-4" />
                      Send Invitation
                    </Button>
                  ) : (
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      Invitation Sent
                      {invitationStatus.invitationSentAt && (
                        <span className="text-xs">
                          ({new Date(invitationStatus.invitationSentAt).toLocaleDateString()})
                        </span>
                      )}
                    </div>
                  )}
                  <Button 
                    variant="outline"
                    onClick={() => router.push(`/audit-management/meetings/management-review/${audit.id}`)}
                    className="flex items-center gap-2 border-purple-600 text-purple-600 hover:bg-purple-50"
                  >
                    <Calendar className="h-4 w-4" />
                    Management Review Meeting
                  </Button>
                </>
              )}
              
              {/* Checklist Workflow Button */}
              {(() => {
                const isMember = isTeamMemberForAudit();
                console.log('🎯 Rendering checklist button - isTeamMemberForAudit():', isMember);
                return isMember ? (
                  <Button 
                    variant="outline"
                    onClick={() => router.push(`/auditors/checklists?auditId=${audit.id}`)}
                    className="flex items-center gap-2 border-orange-600 text-orange-600 hover:bg-orange-50"
                  >
                    <ClipboardList className="h-4 w-4" />
                    Manage Checklists
                  </Button>
                ) : null;
              })()}

              {/* Findings Workflow Button */}
              {(() => {
                const isMember = isTeamMemberForAudit();
                console.log('🎯 Rendering findings button - isTeamMemberForAudit():', isMember);
                return isMember ? (
                  <Button 
                    variant="outline"
                    onClick={() => router.push(`/audit-management/audits/findings?auditId=${audit.id}&programId=${program?.id}`)}
                    className="flex items-center gap-2 border-red-600 text-red-600 hover:bg-red-50"
                  >
                    <Search className="h-4 w-4" />
                    Manage Findings
                  </Button>
                ) : null;
              })()}

              {/* Audit Report Generation - Team Leader Only */}
              {isTeamLeaderForAudit() && categorizationStatus && (
                <div className="flex items-center gap-2">
                  {categorizationStatus.canGenerateFull ? (
                    <Button
                      variant="default"
                      onClick={handleGenerateFullReport}
                      disabled={generatingReport}
                      className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                      {generatingReport ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Generating...
                        </>
                      ) : (
                        <>
                          <FileText className="h-4 w-4" />
                          Generate Full Report
                        </>
                      )}
                    </Button>
                  ) : categorizationStatus.canGeneratePartial ? (
                    <Button
                      variant="outline"
                      onClick={handleGeneratePartialReport}
                      disabled={generatingReport}
                      className="flex items-center gap-2 border-amber-600 text-amber-600 hover:bg-amber-50"
                    >
                      {generatingReport ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Generating...
                        </>
                      ) : (
                        <>
                          <FileText className="h-4 w-4" />
                          Generate Partial Report
                        </>
                      )}
                    </Button>
                  ) : (
                    <div className="text-sm text-gray-500">
                      No categorized findings yet
                    </div>
                  )}
                </div>
              )}
            </div>
            
            <div className="h-6 w-px bg-gray-300" />
            
            {/* Other Actions */}
            
            {isTeamLeaderForAudit() && (
              <Button 
                variant="outline"
                onClick={() => router.push(`/audit-management/audits/${audit.id}/timetable/audit-plan-print`)}
                className="flex items-center gap-2"
              >
                <FileText className="h-4 w-4" />
                View Audit Plan
              </Button>
            )}
            {canManageTeams && (
              <Button 
                variant="outline"
                onClick={() => router.push(`/audit-management/audits/${audit.id}/team`)}
                className="flex items-center gap-2"
              >
                <Users className="h-4 w-4" />
                Manage Team
              </Button>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content - 2/3 width */}
        <div className="lg:col-span-2 space-y-6">
          {/* Objectives */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5 text-blue-600" />
                Objectives
              </CardTitle>
              <CardDescription>
                What this audit aims to achieve
              </CardDescription>
            </CardHeader>
            <div className="px-6 pb-6">
              {Array.isArray(audit.objectives) && audit.objectives.length > 0 ? (
                  <div className="space-y-4">
                    {audit.objectives.map((objective, index) => (
                    <RichTextEditor
                        key={index}
                      value={objective}
                      onChange={() => {}} // Read-only, no change handler
                      readOnly={true}
                      className="border-0 bg-transparent"
                      />
                    ))}
                  </div>
                ) : (
                <RichTextEditor
                  value={Array.isArray(audit.objectives) ? audit.objectives.join(' ') : (audit.objectives || 'No objectives defined')}
                  onChange={() => {}} // Read-only, no change handler
                  readOnly={true}
                  className="border-0 bg-transparent"
                  />
                )}
              </div>
          </Card>

          {/* Criteria */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-600" />
                Criteria
              </CardTitle>
              <CardDescription>
                Standards and requirements for this audit
              </CardDescription>
            </CardHeader>
            <div className="px-6 pb-6">
              {Array.isArray(audit.criteria) && audit.criteria.length > 0 ? (
                  <div className="space-y-4">
                    {audit.criteria.map((criterion, index) => (
                    <RichTextEditor
                        key={index}
                      value={criterion}
                      onChange={() => {}} // Read-only, no change handler
                      readOnly={true}
                      className="border-0 bg-transparent"
                      />
                    ))}
                  </div>
                ) : (
                <RichTextEditor
                  value={Array.isArray(audit.criteria) ? audit.criteria.join(' ') : (audit.criteria || 'No criteria defined')}
                  onChange={() => {}} // Read-only, no change handler
                  readOnly={true}
                  className="border-0 bg-transparent"
                  />
                )}
              </div>
          </Card>

          {/* Methods */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-purple-600" />
                Methods
              </CardTitle>
              <CardDescription>
                How this audit will be conducted
              </CardDescription>
            </CardHeader>
            <div className="px-6 pb-6">
              {Array.isArray(audit.methods) && audit.methods.length > 0 ? (
                  <div className="space-y-4">
                    {audit.methods.map((method, index) => (
                    <RichTextEditor
                        key={index}
                      value={method}
                      onChange={() => {}} // Read-only, no change handler
                      readOnly={true}
                      className="border-0 bg-transparent"
                      />
                    ))}
                  </div>
                ) : (
                <RichTextEditor
                  value={Array.isArray(audit.methods) ? audit.methods.join(' ') : (audit.methods || 'No methods defined')}
                  onChange={() => {}} // Read-only, no change handler
                  readOnly={true}
                  className="border-0 bg-transparent"
                  />
                )}
              </div>
          </Card>

          {/* Scope */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-orange-600" />
                Scope
              </CardTitle>
              <CardDescription>
                Departments and areas covered by this audit
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {audit.scope && audit.scope.length > 0 ? (
                  audit.scope.map((dept, index) => (
                    <Badge key={index} variant="secondary" className="text-sm">
                      {dept}
                    </Badge>
                  ))
                ) : (
                  <p className="text-gray-500 italic">No scope defined</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar - 1/3 width */}
        <div className="space-y-6">
          {/* Audit Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Audit Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700">Audit Number</label>
                <p className="text-lg font-semibold">{audit.auditNo}</p>
              </div>
              
              <div>
                <label className="text-sm font-medium text-gray-700">Type</label>
                <Badge className={`mt-1 ${getAuditTypeColor(audit.type)}`}>
                  {audit.type.replace(/_/g, ' ')}
                </Badge>
              </div>
              
              <div>
                <label className="text-sm font-medium text-gray-700">Status</label>
                <Badge className={`mt-1 ${getStatusColor(audit.status)}`}>
                  {audit.status}
                </Badge>
              </div>
            </CardContent>
          </Card>

          {/* Audit Dates */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Audit Dates
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700">Audit Period</label>
                <div className="mt-1 space-y-1">
                  <p className="text-sm">
                    <span className="font-medium">From:</span> {formatDate(audit.auditDateFrom || '')}
                  </p>
                  <p className="text-sm">
                    <span className="font-medium">To:</span> {formatDate(audit.auditDateTo || '')}
                  </p>
                </div>
              </div>
              
              <Separator />
              
              <div>
                <label className="text-sm font-medium text-gray-700">Follow-up Period</label>
                <div className="mt-1 space-y-1">
                  <p className="text-sm">
                    <span className="font-medium">From:</span> {formatDate(audit.followUpDateFrom || '')}
                  </p>
                  <p className="text-sm">
                    <span className="font-medium">To:</span> {formatDate(audit.followUpDateTo || '')}
                  </p>
                </div>
              </div>
              
              <Separator />
              
              <div>
                <label className="text-sm font-medium text-gray-700">Management Review</label>
                <div className="mt-1 space-y-1">
                  <p className="text-sm">
                    <span className="font-medium">From:</span> {formatDate(audit.managementReviewDateFrom || '')}
                  </p>
                  <p className="text-sm">
                    <span className="font-medium">To:</span> {formatDate(audit.managementReviewDateTo || '')}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Team Appointment Dates */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Team Appointments
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700">Team Leader</label>
                <p className="text-sm mt-1">
                  {formatDate(audit.teamLeaderAppointmentDate || '')}
                </p>
              </div>
              
              <div>
                <label className="text-sm font-medium text-gray-700">Team Members</label>
                <p className="text-sm mt-1">
                  {formatDate(audit.teamMemberAppointmentDate || '')}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Current Team Members */}
          {audit.teamMembers && audit.teamMembers.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Current Team
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {audit.teamMembers.map((member: any, index: number) => (
                  <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${
                        member.role === 'TEAM_LEADER' ? 'bg-blue-500' : 'bg-green-500'
                      }`} />
                      <span className="text-sm font-medium">
                        {member.user?.firstName} {member.user?.lastName}
                      </span>
                      <Badge variant="outline" className="text-xs">
                        {member.role === 'TEAM_LEADER' ? 'Team Leader' : 'Team Member'}
                      </Badge>
                    </div>
                    <Badge 
                      variant={member.status === 'ACCEPTED' ? 'default' : 'secondary'}
                      className="text-xs"
                    >
                      {member.status}
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Actions */}
          {audit.status === 'OPEN' && (
            <Card>
              <CardHeader>
                <CardTitle>Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {/* Team Management - Only for users with audit:assign permission */}
                {!permissionsLoading && canManageTeams && (
                  <Button 
                    className="w-full" 
                    variant="outline"
                    onClick={() => router.push(`/audit-management/audits/${audit.id}/team`)}
                  >
                    <Users className="h-4 w-4 mr-2" />
                    Manage Team
                  </Button>
                )}
                
                {/* Audit Plan Creation - Only for Team Leaders */}
                {isTeamLeaderForAudit() && !permissionsLoading && canCreateAuditPlan && (
                  <Button 
                    className="w-full" 
                    variant="outline"
                    onClick={() => router.push(`/audit-management/audit-plan/create?auditId=${audit.id}&programId=${program?.id}`)}
                  >
                    <FileText className="h-4 w-4 mr-2" />
                    Create Audit Plan
                  </Button>
                )}
                
                {/* Meeting Creation - Only for Team Leaders */}
                {isTeamLeaderForAudit() && !permissionsLoading && canCreateMeetings && (
                  <div className="space-y-2">
                    <div className="text-sm font-medium text-gray-700 mb-2">Create Meetings</div>
                    <div className="grid grid-cols-1 gap-2">
                      <Button 
                        size="sm"
                        className="bg-blue-600 hover:bg-blue-700"
                        onClick={createPlanningMeeting}
                      >
                        <Calendar className="h-4 w-4 mr-2" />
                        Planning Meeting
                      </Button>
                      <Button 
                        size="sm"
                        className="bg-green-600 hover:bg-green-700"
                        onClick={createOpeningMeeting}
                      >
                        <Play className="h-4 w-4 mr-2" />
                        Opening Meeting
                      </Button>
                      <Button 
                        size="sm"
                        className="bg-purple-600 hover:bg-purple-700"
                        onClick={createClosingMeeting}
                      >
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Closing Meeting
                      </Button>
                    </div>
                  </div>
                )}
                

              </CardContent>
            </Card>
          )}

          {/* Checklists Overview */}
          {(() => {
            const isMember = isTeamMemberForAudit();
            console.log('🎯 Rendering sidebar checklist section - isTeamMemberForAudit():', isMember);
            return isMember ? (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ClipboardList className="h-5 w-5 text-orange-600" />
                    Checklists
                  </CardTitle>
                  <CardDescription>
                    Manage audit checklists and track progress
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Button 
                    className="w-full" 
                    variant="outline"
                    onClick={() => router.push(`/auditors/checklists?auditId=${audit.id}`)}
                  >
                    <ClipboardList className="h-4 w-4 mr-2" />
                    View All Checklists
                  </Button>
                  <div className="text-sm text-gray-600">
                    Create and manage checklists for different departments and audit areas.
                  </div>
                </CardContent>
              </Card>
            ) : null;
          })()}
        </div>
      </div>

      {/* Management Review Invitation Modal */}
      {audit && (
        <ManagementReviewInvitationModal
          isOpen={showManagementReviewModal}
          onClose={() => setShowManagementReviewModal(false)}
          audit={audit}
        />
      )}
    </div>
  );
} 