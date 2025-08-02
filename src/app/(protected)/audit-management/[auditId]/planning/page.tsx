'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/auth-context';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/ui/page-header';
import { AuditPhaseNavigation } from '@/components/AuditPhaseNavigation';
import { 
  ArrowLeft, 
  ClipboardList, 
  Plus, 
  Calendar,
  Users,
  CheckCircle,
  Clock,
  AlertCircle,
  FileText,
  MapPin,
  CheckSquare
} from 'lucide-react';
import { RequireNotSuperAdmin } from '@/components/RequireNotSuperAdmin';

interface PlanningMeeting {
  id: string;
  type: 'OPENING' | 'PLANNING' | 'CLOSING' | 'MANAGEMENT_REVIEW';
  status: 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  scheduledAt: string;
  venue?: string;
  attendees: number;
  totalInvited: number;
}

interface AuditPlan {
  id: string;
  title: string;
  status: 'DRAFT' | 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED';
  createdAt: string;
  objectives?: string;
  scope?: string;
}

interface Audit {
  id: string;
  auditNo: string;
  type: string;
  status: string;
  auditProgramId: string;
  auditProgram: {
    title: string;
  };
  createdAt: string;
  plannedStartDate?: string;
  plannedEndDate?: string;
}

export default function AuditPlanningPage({ params }: { params: Promise<{ auditId: string }> }) {
  const router = useRouter();
  const { user } = useAuth();
  const [audit, setAudit] = useState<Audit | null>(null);
  const [meetings, setMeetings] = useState<PlanningMeeting[]>([]);
  const [auditPlans, setAuditPlans] = useState<AuditPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [auditId, setAuditId] = useState<string>('');

  // Role checks
  const isMR = user?.roles?.some((r: any) => r.name === 'MR') || 
               user?.defaultRole?.name === 'MR';
  const isAuditor = user?.roles?.some((r: any) => r.name === 'AUDITOR') || 
                    user?.defaultRole?.name === 'AUDITOR';
  const isHodAuditor = user?.roles?.some((r: any) => r.name === 'HOD AUDITOR') || 
                       user?.defaultRole?.name === 'HOD AUDITOR';

  useEffect(() => {
    const loadData = async () => {
      try {
        const resolvedParams = await params;
        const currentAuditId = resolvedParams.auditId;
        setAuditId(currentAuditId);
        
        // TODO: Fetch audit, meetings, and plans data from API
        // For now, simulate loading with sample data
        setTimeout(() => {
          setAudit({
            id: currentAuditId,
            auditNo: 'AUD-2024-001',
            type: 'Internal',
            status: 'IN_PROGRESS',
            auditProgramId: '1',
            auditProgram: { title: 'QMS Audit Program 2024' },
            createdAt: new Date().toISOString(),
            plannedStartDate: '2024-03-01',
            plannedEndDate: '2024-03-15'
          });

          setMeetings([
            {
              id: '1',
              type: 'OPENING',
              status: 'COMPLETED',
              scheduledAt: '2024-02-28T10:00:00Z',
              venue: 'Conference Room A',
              attendees: 8,
              totalInvited: 10
            },
            {
              id: '2',
              type: 'PLANNING',
              status: 'SCHEDULED',
              scheduledAt: '2024-03-01T14:00:00Z',
              venue: 'Meeting Room B',
              attendees: 0,
              totalInvited: 6
            }
          ]);

          setAuditPlans([
            {
              id: '1',
              title: 'QMS Audit Plan 2024',
              status: 'DRAFT',
              createdAt: new Date().toISOString(),
              objectives: 'Assess compliance with ISO 9001:2015 requirements',
              scope: 'Quality Management System, including all departments'
            }
          ]);
          setLoading(false);
        }, 1000);
      } catch (error) {
        setError('Failed to load audit data');
        setLoading(false);
      }
    };

    loadData();
  }, [params]);

  const getMeetingStatusBadge = (status: string) => {
    const variants = {
      'SCHEDULED': 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400',
      'IN_PROGRESS': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400',
      'COMPLETED': 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400',
      'CANCELLED': 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
    };
    return variants[status as keyof typeof variants] || variants['SCHEDULED'];
  };

  const getPlanStatusBadge = (status: string) => {
    const variants = {
      'DRAFT': 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200',
      'PENDING_APPROVAL': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400',
      'APPROVED': 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400',
      'REJECTED': 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
    };
    return variants[status as keyof typeof variants] || variants['DRAFT'];
  };

  const getMeetingTypeLabel = (type: string) => {
    const labels = {
      'OPENING': 'Opening Meeting',
      'PLANNING': 'Planning Meeting',
      'CLOSING': 'Closing Meeting',
      'MANAGEMENT_REVIEW': 'Management Review'
    };
    return labels[type as keyof typeof labels] || type;
  };

  const getPlanningStatus = () => {
    if (meetings.length === 0 && auditPlans.length === 0) return 'PENDING';
    if (meetings.some(m => m.status === 'COMPLETED') && auditPlans.some(p => p.status === 'APPROVED')) return 'COMPLETE';
    if (meetings.some(m => m.status === 'IN_PROGRESS') || auditPlans.some(p => p.status === 'PENDING_APPROVAL')) return 'IN_PROGRESS';
    return 'PENDING';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
        <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-500">Loading planning information...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error || !audit) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
        <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
          <Card>
            <CardContent className="text-center py-12">
              <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Error Loading Planning</h3>
              <p className="text-gray-500">{error || 'Planning information not found'}</p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <RequireNotSuperAdmin>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
        <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="mb-8">
            <Button
              variant="ghost"
              onClick={() => router.push(`/audits/${audit.id}`)}
              className="mb-4"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Audit
            </Button>
            
            <PageHeader
              title="Planning"
              description="Manage planning meetings and audit plans"
              includeTenantName={false}
            />
          </div>

          {/* Phase Navigation */}
          <AuditPhaseNavigation 
            auditId={audit.id} 
            currentPhase="planning"
            auditStatus={audit.status}
            planningStatus={getPlanningStatus()}
          />

          {/* Planning Overview Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {/* Meetings Card */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Calendar className="h-5 w-5 text-blue-600" />
                  Planning Meetings
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Total Meetings</span>
                    <span className="font-semibold">{meetings.length}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Completed</span>
                    <span className="text-green-600 font-semibold">
                      {meetings.filter(m => m.status === 'COMPLETED').length}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Scheduled</span>
                    <span className="text-blue-600 font-semibold">
                      {meetings.filter(m => m.status === 'SCHEDULED').length}
                    </span>
                  </div>
                  {(isMR || isAuditor || isHodAuditor) && (
                    <Button size="sm" className="w-full mt-2">
                      <Plus className="h-4 w-4 mr-1" />
                      Schedule Meeting
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Audit Plans Card */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <FileText className="h-5 w-5 text-green-600" />
                  Audit Plans
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Total Plans</span>
                    <span className="font-semibold">{auditPlans.length}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Approved</span>
                    <span className="text-green-600 font-semibold">
                      {auditPlans.filter(p => p.status === 'APPROVED').length}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Draft</span>
                    <span className="text-gray-600 font-semibold">
                      {auditPlans.filter(p => p.status === 'DRAFT').length}
                    </span>
                  </div>
                  {(isMR || isAuditor || isHodAuditor) && (
                    <Button size="sm" className="w-full mt-2">
                      <Plus className="h-4 w-4 mr-1" />
                      Create Plan
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Planning Status Card */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <CheckSquare className="h-5 w-5 text-purple-600" />
                  Planning Status
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Badge className={getMeetingStatusBadge(getPlanningStatus())}>
                      {getPlanningStatus() === 'COMPLETE' ? 'Complete' : 
                       getPlanningStatus() === 'IN_PROGRESS' ? 'In Progress' : 'Pending'}
                    </Badge>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2 dark:bg-gray-700">
                    <div 
                      className={`h-2 rounded-full transition-all duration-300 ${
                        getPlanningStatus() === 'COMPLETE' ? 'bg-green-500' :
                        getPlanningStatus() === 'IN_PROGRESS' ? 'bg-blue-500' : 'bg-yellow-500'
                      }`}
                      style={{ 
                        width: `${getPlanningStatus() === 'COMPLETE' ? 100 : 
                                getPlanningStatus() === 'IN_PROGRESS' ? 60 : 0}%` 
                      }}
                    ></div>
                  </div>
                  <p className="text-xs text-gray-500">
                    {getPlanningStatus() === 'COMPLETE' ? 'Planning phase is complete' :
                     getPlanningStatus() === 'IN_PROGRESS' ? 'Planning is in progress' :
                     'Planning phase not started'}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Planning Meetings */}
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Planning Meetings</CardTitle>
              <CardDescription>
                Schedule and manage planning meetings for this audit
              </CardDescription>
            </CardHeader>
            <CardContent>
              {meetings.length === 0 ? (
                <div className="text-center py-8">
                  <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No Meetings Scheduled</h3>
                  <p className="text-gray-500 mb-4">
                    Schedule planning meetings to begin the audit planning process.
                  </p>
                  {(isMR || isAuditor || isHodAuditor) && (
                    <Button>
                      <Plus className="h-4 w-4 mr-2" />
                      Schedule First Meeting
                    </Button>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {meetings.map((meeting) => (
                    <div key={meeting.id} className="flex items-center gap-4 p-4 border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h4 className="font-semibold">{getMeetingTypeLabel(meeting.type)}</h4>
                          <Badge className={getMeetingStatusBadge(meeting.status)}>
                            {meeting.status}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
                          <div className="flex items-center gap-1">
                            <Calendar className="h-4 w-4" />
                            {new Date(meeting.scheduledAt).toLocaleDateString()}
                          </div>
                          {meeting.venue && (
                            <div className="flex items-center gap-1">
                              <MapPin className="h-4 w-4" />
                              {meeting.venue}
                            </div>
                          )}
                          <div className="flex items-center gap-1">
                            <Users className="h-4 w-4" />
                            {meeting.attendees}/{meeting.totalInvited} attendees
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm">
                          View Details
                        </Button>
                        {meeting.status === 'SCHEDULED' && (
                          <Button size="sm">
                            Join Meeting
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Audit Plans */}
          <Card>
            <CardHeader>
              <CardTitle>Audit Plans</CardTitle>
              <CardDescription>
                Create and manage audit plans for this audit
              </CardDescription>
            </CardHeader>
            <CardContent>
              {auditPlans.length === 0 ? (
                <div className="text-center py-8">
                  <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No Audit Plans</h3>
                  <p className="text-gray-500 mb-4">
                    Create an audit plan to define the scope, objectives, and methodology.
                  </p>
                  {(isMR || isAuditor || isHodAuditor) && (
                    <Button>
                      <Plus className="h-4 w-4 mr-2" />
                      Create First Plan
                    </Button>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {auditPlans.map((plan) => (
                    <div key={plan.id} className="flex items-start gap-4 p-4 border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h4 className="font-semibold">{plan.title}</h4>
                          <Badge className={getPlanStatusBadge(plan.status)}>
                            {plan.status}
                          </Badge>
                        </div>
                        {plan.objectives && (
                          <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                            {plan.objectives}
                          </p>
                        )}
                        <div className="flex items-center gap-4 text-xs text-gray-500">
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            Created: {new Date(plan.createdAt).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm">
                          View Details
                        </Button>
                        {plan.status === 'DRAFT' && (
                          <Button size="sm">
                            Edit Plan
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Enhanced Planning Management Component */}
          <Card className="mt-8">
            <CardHeader>
              <CardTitle>Detailed Planning Management</CardTitle>
              <CardDescription>
                Full planning management interface with meetings and plans
              </CardDescription>
            </CardHeader>
            <CardContent>
              {/* TODO: Integrate with existing planning components */}
              <div className="text-center py-8">
                <ClipboardList className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">Enhanced Planning Management</h3>
                <p className="text-gray-500 mb-4">
                  This section will integrate with the existing planning management components
                </p>
                <Button onClick={() => router.push(`/audits/${audit.auditProgramId}/${audit.id}`)}>
                  View Full Planning Management
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </RequireNotSuperAdmin>
  );
} 