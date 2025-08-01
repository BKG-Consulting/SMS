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
  BarChart3, 
  TrendingUp,
  CheckCircle,
  Clock,
  AlertCircle,
  FileText,
  Building,
  Target,
  PieChart,
  Activity
} from 'lucide-react';
import { RequireNotSuperAdmin } from '@/components/RequireNotSuperAdmin';

interface Analysis {
  id: string;
  type: 'DEPARTMENT' | 'AUDIT_LEVEL';
  department?: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';
  findingsCount: number;
  complianceCount: number;
  improvementCount: number;
  nonConformityCount: number;
  createdAt: string;
  completedAt?: string;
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

export default function AuditAnalysisPage({ params }: { params: { auditId: string } }) {
  const router = useRouter();
  const { user } = useAuth();
  const [audit, setAudit] = useState<Audit | null>(null);
  const [analyses, setAnalyses] = useState<Analysis[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Role checks
  const isMR = user?.roles?.some((r: any) => r.name === 'MR') || 
               user?.defaultRole?.name === 'MR';
  const isAuditor = user?.roles?.some((r: any) => r.name === 'AUDITOR') || 
                    user?.defaultRole?.name === 'AUDITOR';
  const isHodAuditor = user?.roles?.some((r: any) => r.name === 'HOD AUDITOR') || 
                       user?.defaultRole?.name === 'HOD AUDITOR';

  useEffect(() => {
    // TODO: Fetch audit and analysis data from API
    // For now, simulate loading with sample data
    setTimeout(() => {
      setAudit({
        id: params.auditId,
        auditNo: 'AUD-2024-001',
        type: 'Internal',
        status: 'IN_PROGRESS',
        auditProgramId: '1',
        auditProgram: { title: 'QMS Audit Program 2024' },
        createdAt: new Date().toISOString(),
        scope: ['Quality Assurance', 'Operations', 'Human Resources', 'Finance']
      });

      setAnalyses([
        {
          id: '1',
          type: 'DEPARTMENT',
          department: 'Quality Assurance',
          status: 'COMPLETED',
          findingsCount: 8,
          complianceCount: 5,
          improvementCount: 2,
          nonConformityCount: 1,
          createdAt: new Date().toISOString(),
          completedAt: new Date().toISOString()
        },
        {
          id: '2',
          type: 'DEPARTMENT',
          department: 'Operations',
          status: 'IN_PROGRESS',
          findingsCount: 12,
          complianceCount: 7,
          improvementCount: 3,
          nonConformityCount: 2,
          createdAt: new Date().toISOString()
        },
        {
          id: '3',
          type: 'DEPARTMENT',
          department: 'Human Resources',
          status: 'PENDING',
          findingsCount: 6,
          complianceCount: 0,
          improvementCount: 0,
          nonConformityCount: 0,
          createdAt: new Date().toISOString()
        },
        {
          id: '4',
          type: 'AUDIT_LEVEL',
          status: 'PENDING',
          findingsCount: 26,
          complianceCount: 12,
          improvementCount: 5,
          nonConformityCount: 3,
          createdAt: new Date().toISOString()
        }
      ]);
      setLoading(false);
    }, 1000);
  }, [params.auditId]);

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
        return <Activity className="h-4 w-4 text-yellow-600" />;
      case 'PENDING':
        return <Clock className="h-4 w-4 text-gray-600" />;
      default:
        return <Clock className="h-4 w-4 text-gray-600" />;
    }
  };

  const getAnalysisStatus = () => {
    if (analyses.length === 0) return 'PENDING';
    if (analyses.every(a => a.status === 'COMPLETED')) return 'COMPLETE';
    if (analyses.some(a => a.status === 'IN_PROGRESS')) return 'IN_PROGRESS';
    return 'PENDING';
  };

  const getAnalysisStats = () => {
    const total = analyses.length;
    const completed = analyses.filter(a => a.status === 'COMPLETED').length;
    const inProgress = analyses.filter(a => a.status === 'IN_PROGRESS').length;
    const pending = analyses.filter(a => a.status === 'PENDING').length;
    const totalFindings = analyses.reduce((sum, a) => sum + a.findingsCount, 0);
    const totalCompliance = analyses.reduce((sum, a) => sum + a.complianceCount, 0);
    const totalImprovements = analyses.reduce((sum, a) => sum + a.improvementCount, 0);
    const totalNonConformities = analyses.reduce((sum, a) => sum + a.nonConformityCount, 0);

    return {
      total,
      completed,
      inProgress,
      pending,
      totalFindings,
      totalCompliance,
      totalImprovements,
      totalNonConformities
    };
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
        <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-500">Loading analysis information...</p>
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
              <h3 className="text-lg font-semibold mb-2">Error Loading Analysis</h3>
              <p className="text-gray-500">{error || 'Analysis information not found'}</p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const stats = getAnalysisStats();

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
              title="Analysis"
              description="Conduct department and audit-level analysis"
              includeTenantName={false}
            />
          </div>

          {/* Phase Navigation */}
          <AuditPhaseNavigation 
            auditId={audit.id} 
            currentPhase="analysis"
            auditStatus={audit.status}
            analysisStatus={getAnalysisStatus()}
          />

          {/* Analysis Overview Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            {/* Total Analyses */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <BarChart3 className="h-5 w-5 text-blue-600" />
                  Total Analyses
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-blue-600">{stats.total}</div>
                <p className="text-sm text-gray-500 mt-1">Analyses created</p>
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
                <p className="text-sm text-gray-500 mt-1">Analyses finished</p>
              </CardContent>
            </Card>

            {/* In Progress */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Activity className="h-5 w-5 text-yellow-600" />
                  In Progress
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-yellow-600">{stats.inProgress}</div>
                <p className="text-sm text-gray-500 mt-1">Currently analyzing</p>
              </CardContent>
            </Card>

            {/* Total Findings */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Target className="h-5 w-5 text-purple-600" />
                  Total Findings
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-purple-600">{stats.totalFindings}</div>
                <p className="text-sm text-gray-500 mt-1">Findings analyzed</p>
              </CardContent>
            </Card>
          </div>

          {/* Findings Breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {/* Compliance */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                  Compliance
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-green-600">{stats.totalCompliance}</div>
                <p className="text-sm text-gray-500 mt-1">Positive findings</p>
                <div className="mt-2">
                  <div className="w-full bg-gray-200 rounded-full h-2 dark:bg-gray-700">
                    <div 
                      className="bg-green-500 h-2 rounded-full"
                      style={{ width: `${stats.totalFindings > 0 ? (stats.totalCompliance / stats.totalFindings * 100) : 0}%` }}
                    ></div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Improvements */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <TrendingUp className="h-5 w-5 text-blue-600" />
                  Improvements
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-blue-600">{stats.totalImprovements}</div>
                <p className="text-sm text-gray-500 mt-1">Observations</p>
                <div className="mt-2">
                  <div className="w-full bg-gray-200 rounded-full h-2 dark:bg-gray-700">
                    <div 
                      className="bg-blue-500 h-2 rounded-full"
                      style={{ width: `${stats.totalFindings > 0 ? (stats.totalImprovements / stats.totalFindings * 100) : 0}%` }}
                    ></div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Non-Conformities */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <AlertCircle className="h-5 w-5 text-red-600" />
                  Non-Conformities
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-red-600">{stats.totalNonConformities}</div>
                <p className="text-sm text-gray-500 mt-1">Issues identified</p>
                <div className="mt-2">
                  <div className="w-full bg-gray-200 rounded-full h-2 dark:bg-gray-700">
                    <div 
                      className="bg-red-500 h-2 rounded-full"
                      style={{ width: `${stats.totalFindings > 0 ? (stats.totalNonConformities / stats.totalFindings * 100) : 0}%` }}
                    ></div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Analysis Status */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {/* Analysis Progress */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <PieChart className="h-5 w-5 text-indigo-600" />
                  Analysis Progress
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

            {/* Analysis Status */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <BarChart3 className="h-5 w-5 text-purple-600" />
                  Analysis Status
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Badge className={getStatusBadge(getAnalysisStatus())}>
                      {getStatusIcon(getAnalysisStatus())}
                      {getAnalysisStatus() === 'COMPLETE' ? 'Complete' : 
                       getAnalysisStatus() === 'IN_PROGRESS' ? 'In Progress' : 'Pending'}
                    </Badge>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2 dark:bg-gray-700">
                    <div 
                      className={`h-2 rounded-full transition-all duration-300 ${
                        getAnalysisStatus() === 'COMPLETE' ? 'bg-green-500' :
                        getAnalysisStatus() === 'IN_PROGRESS' ? 'bg-blue-500' : 'bg-yellow-500'
                      }`}
                      style={{ 
                        width: `${getAnalysisStatus() === 'COMPLETE' ? 100 : 
                                getAnalysisStatus() === 'IN_PROGRESS' ? 60 : 0}%` 
                      }}
                    ></div>
                  </div>
                  <p className="text-xs text-gray-500">
                    {getAnalysisStatus() === 'COMPLETE' ? 'All analyses completed' :
                     getAnalysisStatus() === 'IN_PROGRESS' ? 'Analysis in progress' :
                     'Analysis not started'}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <TrendingUp className="h-5 w-5 text-green-600" />
                  Quick Actions
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {(isAuditor || isHodAuditor) && (
                    <Button size="sm" className="w-full justify-start">
                      <BarChart3 className="h-4 w-4 mr-2" />
                      Start Department Analysis
                    </Button>
                  )}
                  {(isMR || isAuditor || isHodAuditor) && (
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="w-full justify-start"
                      onClick={() => router.push(`/audits/${audit.id}/reports`)}
                    >
                      <FileText className="h-4 w-4 mr-2" />
                      Generate Report
                    </Button>
                  )}
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="w-full justify-start"
                    onClick={() => router.push(`/audits/${audit.id}/findings`)}
                  >
                    <Target className="h-4 w-4 mr-2" />
                    View Findings
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Analyses */}
          <Card>
            <CardHeader>
              <CardTitle>Analyses</CardTitle>
              <CardDescription>
                Department and audit-level analyses
              </CardDescription>
            </CardHeader>
            <CardContent>
              {analyses.length === 0 ? (
                <div className="text-center py-8">
                  <BarChart3 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No Analyses Created</h3>
                  <p className="text-gray-500 mb-4">
                    Start analyzing findings to generate insights and reports.
                  </p>
                  {(isAuditor || isHodAuditor) && (
                    <Button>
                      <BarChart3 className="h-4 w-4 mr-2" />
                      Start First Analysis
                    </Button>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {analyses.map((analysis) => (
                    <div key={analysis.id} className="flex items-start gap-4 p-4 border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h4 className="font-semibold">
                            {analysis.type === 'DEPARTMENT' ? `${analysis.department} Analysis` : 'Audit-Level Analysis'}
                          </h4>
                          <Badge className={getStatusBadge(analysis.status)}>
                            {getStatusIcon(analysis.status)}
                            {analysis.status}
                          </Badge>
                          <Badge variant="outline" className="text-xs">
                            {analysis.type === 'DEPARTMENT' ? 'Department' : 'Audit-Level'}
                          </Badge>
                        </div>
                        
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-3">
                          <div className="text-center">
                            <div className="text-lg font-bold text-blue-600">{analysis.findingsCount}</div>
                            <div className="text-xs text-gray-500">Total Findings</div>
                          </div>
                          <div className="text-center">
                            <div className="text-lg font-bold text-green-600">{analysis.complianceCount}</div>
                            <div className="text-xs text-gray-500">Compliance</div>
                          </div>
                          <div className="text-center">
                            <div className="text-lg font-bold text-blue-600">{analysis.improvementCount}</div>
                            <div className="text-xs text-gray-500">Improvements</div>
                          </div>
                          <div className="text-center">
                            <div className="text-lg font-bold text-red-600">{analysis.nonConformityCount}</div>
                            <div className="text-xs text-gray-500">Non-Conformities</div>
                          </div>
                        </div>

                        <div className="flex items-center gap-4 text-xs text-gray-500">
                          <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            Created: {new Date(analysis.createdAt).toLocaleDateString()}
                          </div>
                          {analysis.completedAt && (
                            <div className="flex items-center gap-1">
                              <CheckCircle className="h-3 w-3" />
                              Completed: {new Date(analysis.completedAt).toLocaleDateString()}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm">
                          View Details
                        </Button>
                        {analysis.status !== 'COMPLETED' && (
                          <Button size="sm">
                            {analysis.status === 'PENDING' ? 'Start Analysis' : 'Continue Analysis'}
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Enhanced Analysis Management Component */}
          <Card className="mt-8">
            <CardHeader>
              <CardTitle>Detailed Analysis Management</CardTitle>
              <CardDescription>
                Full analysis management interface with advanced analytics
              </CardDescription>
            </CardHeader>
            <CardContent>
              {/* TODO: Integrate with existing analysis components */}
              <div className="text-center py-8">
                <BarChart3 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">Enhanced Analysis Management</h3>
                <p className="text-gray-500 mb-4">
                  This section will integrate with the existing analysis management components
                </p>
                <Button onClick={() => router.push(`/audits/${audit.auditProgramId}/${audit.id}`)}>
                  View Full Analysis Management
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </RequireNotSuperAdmin>
  );
} 