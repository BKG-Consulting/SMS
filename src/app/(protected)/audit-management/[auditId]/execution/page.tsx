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
  CheckSquare, 
  Plus, 
  Play,
  CheckCircle,
  Clock,
  AlertCircle,
  FileText,
  Users,
  Building,
  Target
} from 'lucide-react';
import { RequireNotSuperAdmin } from '@/components/RequireNotSuperAdmin';

interface Checklist {
  id: string;
  title: string;
  description?: string;
  type: string;
  department: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';
  progress: number;
  totalItems: number;
  completedItems: number;
  assignees?: Array<{
    firstName: string;
    lastName: string;
    email: string;
  }>;
  createdAt: string;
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
  scope?: string[];
}

export default function AuditExecutionPage({ params }: { params: Promise<{ auditId: string }> }) {
  const router = useRouter();
  const { user } = useAuth();
  const [audit, setAudit] = useState<Audit | null>(null);
  const [checklists, setChecklists] = useState<Checklist[]>([]);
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
        
        // TODO: Fetch audit and checklists data from API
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
            scope: ['Quality Assurance', 'Operations', 'Human Resources', 'Finance']
          });

          setChecklists([
            {
              id: '1',
              title: 'Document Control Checklist',
              description: 'Checklist for document control procedures',
              type: 'DEPARTMENT',
              department: 'Quality Assurance',
              status: 'IN_PROGRESS',
              progress: 60,
              totalItems: 15,
              completedItems: 9,
              assignees: [
                { firstName: 'John', lastName: 'Doe', email: 'john.doe@example.com' }
              ],
              createdAt: new Date().toISOString()
            },
            {
              id: '2',
              title: 'Training Records Checklist',
              description: 'Checklist for training records management',
              type: 'DEPARTMENT',
              department: 'Human Resources',
              status: 'PENDING',
              progress: 0,
              totalItems: 12,
              completedItems: 0,
              assignees: [
                { firstName: 'Jane', lastName: 'Smith', email: 'jane.smith@example.com' }
              ],
              createdAt: new Date().toISOString()
            },
            {
              id: '3',
              title: 'Process Control Checklist',
              description: 'Checklist for process control procedures',
              type: 'DEPARTMENT',
              department: 'Operations',
              status: 'COMPLETED',
              progress: 100,
              totalItems: 20,
              completedItems: 20,
              assignees: [
                { firstName: 'Bob', lastName: 'Johnson', email: 'bob.johnson@example.com' }
              ],
              createdAt: new Date().toISOString()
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

  const getStatusBadge = (status: string) => {
    const variants = {
      'PENDING': 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200',
      'IN_PROGRESS': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400',
      'COMPLETED': 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
    };
    return variants[status as keyof typeof variants] || variants['PENDING'];
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'IN_PROGRESS':
        return <Play className="h-4 w-4 text-yellow-600" />;
      case 'PENDING':
        return <Clock className="h-4 w-4 text-gray-600" />;
      default:
        return <Clock className="h-4 w-4 text-gray-600" />;
    }
  };

  const getExecutionStatus = () => {
    if (checklists.length === 0) return 'PENDING';
    if (checklists.every(c => c.status === 'COMPLETED')) return 'COMPLETE';
    if (checklists.some(c => c.status === 'IN_PROGRESS')) return 'IN_PROGRESS';
    return 'PENDING';
  };

  const getExecutionStats = () => {
    const total = checklists.length;
    const completed = checklists.filter(c => c.status === 'COMPLETED').length;
    const inProgress = checklists.filter(c => c.status === 'IN_PROGRESS').length;
    const pending = checklists.filter(c => c.status === 'PENDING').length;
    const totalItems = checklists.reduce((sum, c) => sum + c.totalItems, 0);
    const completedItems = checklists.reduce((sum, c) => sum + c.completedItems, 0);
    const overallProgress = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;

    return {
      total,
      completed,
      inProgress,
      pending,
      totalItems,
      completedItems,
      overallProgress
    };
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
        <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-500">Loading execution information...</p>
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
              <h3 className="text-lg font-semibold mb-2">Error Loading Execution</h3>
              <p className="text-gray-500">{error || 'Execution information not found'}</p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const stats = getExecutionStats();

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
              title="Execution"
              description="Manage checklists and conduct fieldwork"
              includeTenantName={false}
            />
          </div>

          {/* Phase Navigation */}
          <AuditPhaseNavigation 
            auditId={audit.id} 
            currentPhase="execution"
            auditStatus={audit.status}
            executionStatus={getExecutionStatus()}
          />

          {/* Execution Overview Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            {/* Total Checklists */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <CheckSquare className="h-5 w-5 text-blue-600" />
                  Total Checklists
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-blue-600">{stats.total}</div>
                <p className="text-sm text-gray-500 mt-1">Checklists created</p>
              </CardContent>
            </Card>

            {/* Completed */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                  Completed
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-green-600">{stats.completed}</div>
                <p className="text-sm text-gray-500 mt-1">Checklists finished</p>
              </CardContent>
            </Card>

            {/* In Progress */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Play className="h-5 w-5 text-yellow-600" />
                  In Progress
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-yellow-600">{stats.inProgress}</div>
                <p className="text-sm text-gray-500 mt-1">Currently working</p>
              </CardContent>
            </Card>

            {/* Overall Progress */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Target className="h-5 w-5 text-purple-600" />
                  Overall Progress
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-purple-600">{stats.overallProgress}%</div>
                <p className="text-sm text-gray-500 mt-1">
                  {stats.completedItems}/{stats.totalItems} items
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Execution Status */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {/* Progress Overview */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Target className="h-5 w-5 text-indigo-600" />
                  Progress Overview
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Completed</span>
                    <span className="text-green-600 font-semibold">{stats.completed}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">In Progress</span>
                    <span className="text-yellow-600 font-semibold">{stats.inProgress}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Pending</span>
                    <span className="text-gray-600 font-semibold">{stats.pending}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Execution Status */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Play className="h-5 w-5 text-purple-600" />
                  Execution Status
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Badge className={getStatusBadge(getExecutionStatus())}>
                      {getStatusIcon(getExecutionStatus())}
                      {getExecutionStatus() === 'COMPLETE' ? 'Complete' : 
                       getExecutionStatus() === 'IN_PROGRESS' ? 'In Progress' : 'Pending'}
                    </Badge>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2 dark:bg-gray-700">
                    <div 
                      className={`h-2 rounded-full transition-all duration-300 ${
                        getExecutionStatus() === 'COMPLETE' ? 'bg-green-500' :
                        getExecutionStatus() === 'IN_PROGRESS' ? 'bg-blue-500' : 'bg-yellow-500'
                      }`}
                      style={{ 
                        width: `${getExecutionStatus() === 'COMPLETE' ? 100 : 
                                getExecutionStatus() === 'IN_PROGRESS' ? 60 : 0}%` 
                      }}
                    ></div>
                  </div>
                  <p className="text-xs text-gray-500">
                    {getExecutionStatus() === 'COMPLETE' ? 'All checklists completed' :
                     getExecutionStatus() === 'IN_PROGRESS' ? 'Fieldwork in progress' :
                     'Execution not started'}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Plus className="h-5 w-5 text-green-600" />
                  Quick Actions
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {(isMR || isAuditor || isHodAuditor) && (
                    <Button size="sm" className="w-full justify-start">
                      <Plus className="h-4 w-4 mr-2" />
                      Create Checklist
                    </Button>
                  )}
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="w-full justify-start"
                    onClick={() => router.push(`/audits/${audit.id}/findings`)}
                  >
                    <Target className="h-4 w-4 mr-2" />
                    Record Findings
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="w-full justify-start"
                    onClick={() => router.push(`/audits/${audit.id}/analysis`)}
                  >
                    <FileText className="h-4 w-4 mr-2" />
                    View Analysis
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Checklists */}
          <Card>
            <CardHeader>
              <CardTitle>Checklists</CardTitle>
              <CardDescription>
                Manage and track checklist progress for fieldwork
              </CardDescription>
            </CardHeader>
            <CardContent>
              {checklists.length === 0 ? (
                <div className="text-center py-8">
                  <CheckSquare className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No Checklists Created</h3>
                  <p className="text-gray-500 mb-4">
                    Create checklists to begin the audit execution process.
                  </p>
                  {(isMR || isAuditor || isHodAuditor) && (
                    <Button>
                      <Plus className="h-4 w-4 mr-2" />
                      Create First Checklist
                    </Button>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {checklists.map((checklist) => (
                    <div key={checklist.id} className="flex items-start gap-4 p-4 border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h4 className="font-semibold">{checklist.title}</h4>
                          <Badge className={getStatusBadge(checklist.status)}>
                            {getStatusIcon(checklist.status)}
                            {checklist.status}
                          </Badge>
                          <Badge variant="outline" className="text-xs">
                            {checklist.type}
                          </Badge>
                        </div>
                        {checklist.description && (
                          <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                            {checklist.description}
                          </p>
                        )}
                        <div className="flex items-center gap-4 text-xs text-gray-500 mb-3">
                          <div className="flex items-center gap-1">
                            <Building className="h-3 w-3" />
                            {checklist.department}
                          </div>
                          <div className="flex items-center gap-1">
                            <CheckSquare className="h-3 w-3" />
                            {checklist.completedItems}/{checklist.totalItems} items
                          </div>
                          <div className="flex items-center gap-1">
                            <Users className="h-3 w-3" />
                            {checklist.assignees?.length || 0} assignee(s)
                          </div>
                        </div>
                        {/* Progress Bar */}
                        <div className="w-full bg-gray-200 rounded-full h-2 dark:bg-gray-700">
                          <div 
                            className={`h-2 rounded-full transition-all duration-300 ${
                              checklist.status === 'COMPLETED' ? 'bg-green-500' :
                              checklist.status === 'IN_PROGRESS' ? 'bg-blue-500' : 'bg-gray-300'
                            }`}
                            style={{ width: `${checklist.progress}%` }}
                          ></div>
                        </div>
                        <div className="flex justify-between text-xs text-gray-500 mt-1">
                          <span>Progress</span>
                          <span>{checklist.progress}%</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm">
                          View Details
                        </Button>
                        {checklist.status !== 'COMPLETED' && (
                          <Button size="sm">
                            {checklist.status === 'PENDING' ? 'Start' : 'Continue'}
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Enhanced Execution Management Component */}
          <Card className="mt-8">
            <CardHeader>
              <CardTitle>Detailed Execution Management</CardTitle>
              <CardDescription>
                Full execution management interface with checklists and fieldwork
              </CardDescription>
            </CardHeader>
            <CardContent>
              {/* TODO: Integrate with existing execution components */}
              <div className="text-center py-8">
                <CheckSquare className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">Enhanced Execution Management</h3>
                <p className="text-gray-500 mb-4">
                  This section will integrate with the existing execution management components
                </p>
                <Button onClick={() => router.push(`/audits/${audit.auditProgramId}/${audit.id}`)}>
                  View Full Execution Management
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </RequireNotSuperAdmin>
  );
} 