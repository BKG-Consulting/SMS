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
  Calendar, 
  Users, 
  FileText, 
  CheckCircle, 
  Clock, 
  AlertCircle,
  BarChart3,
  TrendingUp
} from 'lucide-react';
import { RequireNotSuperAdmin } from '@/components/RequireNotSuperAdmin';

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
  teamLeader?: {
    firstName: string;
    lastName: string;
    email: string;
  };
  teamMembers?: Array<{
    firstName: string;
    lastName: string;
    email: string;
    role: string;
  }>;
  objectives?: string;
  scope?: string;
}

export default function AuditDetailsPage({ params }: { params: Promise<{ auditId: string }> }) {
  const router = useRouter();
  const { user } = useAuth();
  const [audit, setAudit] = useState<Audit | null>(null);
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
        
        // TODO: Fetch audit details from API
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
            teamLeader: { 
              firstName: 'John', 
              lastName: 'Doe',
              email: 'john.doe@example.com'
            },
            teamMembers: [
              { 
                firstName: 'Jane', 
                lastName: 'Smith',
                email: 'jane.smith@example.com',
                role: 'Auditor'
              },
              { 
                firstName: 'Bob', 
                lastName: 'Johnson',
                email: 'bob.johnson@example.com',
                role: 'Auditor'
              }
            ],
            objectives: 'To assess compliance with ISO 9001:2015 requirements and identify areas for improvement.',
            scope: 'Quality Management System, including all departments and processes.'
          });
          setLoading(false);
        }, 1000);
      } catch (error) {
        setError('Failed to load audit data');
        setLoading(false);
      }
    };

    loadData();
  }, [params]);

  const getStatusBadge = (status: string) => {
    const variants = {
      'PLANNING': 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400',
      'IN_PROGRESS': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400',
      'COMPLETED': 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400',
      'CANCELLED': 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
    };
    return variants[status as keyof typeof variants] || variants['PLANNING'];
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'IN_PROGRESS':
        return <Clock className="h-4 w-4 text-yellow-600" />;
      case 'CANCELLED':
        return <AlertCircle className="h-4 w-4 text-red-600" />;
      default:
        return <Clock className="h-4 w-4 text-blue-600" />;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
        <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-500">Loading audit details...</p>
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
              <h3 className="text-lg font-semibold mb-2">Error Loading Audit</h3>
              <p className="text-gray-500">{error || 'Audit not found'}</p>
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
              onClick={() => router.push('/audits')}
              className="mb-4"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Audits
            </Button>
            
            <PageHeader
              title={audit.auditNo}
              description={`${audit.auditProgram.title} - ${audit.type} Audit`}
              includeTenantName={false}
            />
          </div>

          {/* Phase Navigation */}
          <AuditPhaseNavigation 
            auditId={audit.id} 
            currentPhase="overview"
            auditStatus={audit.status}
          />

          {/* Audit Overview */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-6">
              {/* Audit Details */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Audit Details</CardTitle>
                    <Badge className={getStatusBadge(audit.status)}>
                      <div className="flex items-center gap-1">
                        {getStatusIcon(audit.status)}
                        {audit.status}
                      </div>
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-gray-500">Audit Number</label>
                      <p className="text-lg font-semibold">{audit.auditNo}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-500">Type</label>
                      <p className="text-lg">{audit.type}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-500">Program</label>
                      <p className="text-lg">{audit.auditProgram.title}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-500">Created</label>
                      <p className="text-lg">{new Date(audit.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                  
                  {audit.objectives && (
                    <div>
                      <label className="text-sm font-medium text-gray-500">Objectives</label>
                      <p className="text-gray-700 dark:text-gray-300">{audit.objectives}</p>
                    </div>
                  )}
                  
                  {audit.scope && (
                    <div>
                      <label className="text-sm font-medium text-gray-500">Scope</label>
                      <p className="text-gray-700 dark:text-gray-300">{audit.scope}</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Team Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    Team Information
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {audit.teamLeader && (
                    <div className="mb-4">
                      <label className="text-sm font-medium text-gray-500">Team Leader</label>
                      <div className="flex items-center gap-2 mt-1">
                        <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900/20 rounded-full flex items-center justify-center">
                          <span className="text-sm font-medium text-blue-600">
                            {audit.teamLeader.firstName[0]}{audit.teamLeader.lastName[0]}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium">{audit.teamLeader.firstName} {audit.teamLeader.lastName}</p>
                          <p className="text-sm text-gray-500">{audit.teamLeader.email}</p>
                        </div>
                      </div>
                    </div>
                  )}
                  
                  {audit.teamMembers && audit.teamMembers.length > 0 && (
                    <div>
                      <label className="text-sm font-medium text-gray-500">Team Members</label>
                      <div className="space-y-2 mt-2">
                        {audit.teamMembers.map((member, index) => (
                          <div key={index} className="flex items-center gap-2">
                            <div className="w-8 h-8 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center">
                              <span className="text-sm font-medium text-gray-600 dark:text-gray-300">
                                {member.firstName[0]}{member.lastName[0]}
                              </span>
                            </div>
                            <div>
                              <p className="font-medium">{member.firstName} {member.lastName}</p>
                              <p className="text-sm text-gray-500">{member.email} • {member.role}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Quick Actions */}
              <Card>
                <CardHeader>
                  <CardTitle>Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Button 
                    variant="outline" 
                    className="w-full justify-start"
                    onClick={() => router.push(`/audits/${audit.id}/team`)}
                  >
                    <Users className="mr-2 h-4 w-4" />
                    Manage Team
                  </Button>
                  <Button 
                    variant="outline" 
                    className="w-full justify-start"
                    onClick={() => router.push(`/meetings?auditId=${audit.id}`)}
                  >
                    <Calendar className="mr-2 h-4 w-4" />
                    View Meetings
                  </Button>
                  <Button 
                    variant="outline" 
                    className="w-full justify-start"
                    onClick={() => router.push(`/audits/${audit.id}/execution`)}
                  >
                    <FileText className="mr-2 h-4 w-4" />
                    Execution
                  </Button>
                  <Button 
                    variant="outline" 
                    className="w-full justify-start"
                    onClick={() => router.push(`/audits/${audit.id}/findings`)}
                  >
                    <BarChart3 className="mr-2 h-4 w-4" />
                    Findings
                  </Button>
                </CardContent>
              </Card>

              {/* Progress Summary */}
              <Card>
                <CardHeader>
                  <CardTitle>Progress Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Overall Progress</span>
                    <span className="text-sm font-medium">60%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2 dark:bg-gray-700">
                    <div className="bg-blue-600 h-2 rounded-full" style={{ width: '60%' }}></div>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Planning</span>
                      <span className="text-green-600">✓ Complete</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Execution</span>
                      <span className="text-yellow-600">In Progress</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Findings</span>
                      <span className="text-gray-500">Pending</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Reports</span>
                      <span className="text-gray-500">Pending</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </RequireNotSuperAdmin>
  );
} 