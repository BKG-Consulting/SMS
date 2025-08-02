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
  FileText, 
  Download,
  CheckCircle,
  Clock,
  AlertCircle,
  BarChart3,
  Target,
  Eye,
  Plus,
  RefreshCw
} from 'lucide-react';
import { RequireNotSuperAdmin } from '@/components/RequireNotSuperAdmin';

interface Report {
  id: string;
  title: string;
  type: 'FULL' | 'PARTIAL' | 'EXECUTIVE_SUMMARY';
  status: 'GENERATING' | 'COMPLETED' | 'FAILED';
  findingsCount: number;
  complianceCount: number;
  improvementCount: number;
  nonConformityCount: number;
  createdAt: string;
  completedAt?: string;
  downloadUrl?: string;
  fileSize?: string;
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

export default function AuditReportsPage({ params }: { params: Promise<{ auditId: string }> }) {
  const router = useRouter();
  const { user } = useAuth();
  const [audit, setAudit] = useState<Audit | null>(null);
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [generatingReport, setGeneratingReport] = useState(false);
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
        
        // TODO: Fetch audit and reports data from API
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

          setReports([
            {
              id: '1',
              title: 'QMS Audit Report - Full',
              type: 'FULL',
              status: 'COMPLETED',
              findingsCount: 26,
              complianceCount: 12,
              improvementCount: 5,
              nonConformityCount: 3,
              createdAt: new Date().toISOString(),
              completedAt: new Date().toISOString(),
              downloadUrl: '/reports/audit-2024-001-full.pdf',
              fileSize: '2.4 MB'
            },
            {
              id: '2',
              title: 'QMS Audit Report - Executive Summary',
              type: 'EXECUTIVE_SUMMARY',
              status: 'COMPLETED',
              findingsCount: 26,
              complianceCount: 12,
              improvementCount: 5,
              nonConformityCount: 3,
              createdAt: new Date().toISOString(),
              completedAt: new Date().toISOString(),
              downloadUrl: '/reports/audit-2024-001-executive.pdf',
              fileSize: '856 KB'
            },
            {
              id: '3',
              title: 'QMS Audit Report - Partial (In Progress)',
              type: 'PARTIAL',
              status: 'GENERATING',
              findingsCount: 15,
              complianceCount: 8,
              improvementCount: 3,
              nonConformityCount: 2,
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
      'GENERATING': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400',
      'COMPLETED': 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400',
      'FAILED': 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
    };
    return variants[status as keyof typeof variants] || variants['GENERATING'];
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'GENERATING':
        return <RefreshCw className="h-4 w-4 text-yellow-600 animate-spin" />;
      case 'FAILED':
        return <AlertCircle className="h-4 w-4 text-red-600" />;
      default:
        return <Clock className="h-4 w-4 text-gray-600" />;
    }
  };

  const getTypeLabel = (type: string) => {
    const labels = {
      'FULL': 'Full Report',
      'PARTIAL': 'Partial Report',
      'EXECUTIVE_SUMMARY': 'Executive Summary'
    };
    return labels[type as keyof typeof labels] || type;
  };

  const getReportsStatus = () => {
    if (reports.length === 0) return 'PENDING';
    if (reports.some(r => r.status === 'GENERATING')) return 'IN_PROGRESS';
    if (reports.some(r => r.status === 'COMPLETED')) return 'COMPLETE';
    return 'PENDING';
  };

  const getReportsStats = () => {
    const total = reports.length;
    const completed = reports.filter(r => r.status === 'COMPLETED').length;
    const generating = reports.filter(r => r.status === 'GENERATING').length;
    const failed = reports.filter(r => r.status === 'FAILED').length;
    const totalFindings = reports.reduce((sum, r) => sum + r.findingsCount, 0);
    const totalCompliance = reports.reduce((sum, r) => sum + r.complianceCount, 0);
    const totalImprovements = reports.reduce((sum, r) => sum + r.improvementCount, 0);
    const totalNonConformities = reports.reduce((sum, r) => sum + r.nonConformityCount, 0);

    return {
      total,
      completed,
      generating,
      failed,
      totalFindings,
      totalCompliance,
      totalImprovements,
      totalNonConformities
    };
  };

  const handleGenerateReport = async (type: 'FULL' | 'PARTIAL' | 'EXECUTIVE_SUMMARY') => {
    setGeneratingReport(true);
    // TODO: Call API to generate report
    setTimeout(() => {
      setGeneratingReport(false);
      // Add new report to list
      const newReport: Report = {
        id: Date.now().toString(),
        title: `QMS Audit Report - ${getTypeLabel(type)}`,
        type,
        status: 'GENERATING',
        findingsCount: 26,
        complianceCount: 12,
        improvementCount: 5,
        nonConformityCount: 3,
        createdAt: new Date().toISOString()
      };
      setReports(prev => [newReport, ...prev]);
    }, 2000);
  };

  const handleDownloadReport = (report: Report) => {
    if (report.downloadUrl) {
      // TODO: Implement actual download
      console.log('Downloading report:', report.downloadUrl);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
        <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-500">Loading reports...</p>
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
              <h3 className="text-lg font-semibold mb-2">Error Loading Reports</h3>
              <p className="text-gray-500">{error || 'Reports not found'}</p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const stats = getReportsStats();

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
              title="Reports"
              description="Generate and manage audit reports"
              includeTenantName={false}
            />
          </div>

          {/* Phase Navigation */}
          <AuditPhaseNavigation 
            auditId={audit.id} 
            currentPhase="reports"
            auditStatus={audit.status}
            reportsStatus={getReportsStatus()}
          />

          {/* Reports Overview Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            {/* Total Reports */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <FileText className="h-5 w-5 text-blue-600" />
                  Total Reports
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-blue-600">{stats.total}</div>
                <p className="text-sm text-gray-500 mt-1">Reports generated</p>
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
                <p className="text-sm text-gray-500 mt-1">Ready for download</p>
              </CardContent>
            </Card>

            {/* Generating */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <RefreshCw className="h-5 w-5 text-yellow-600" />
                  Generating
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-yellow-600">{stats.generating}</div>
                <p className="text-sm text-gray-500 mt-1">In progress</p>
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
                <p className="text-sm text-gray-500 mt-1">Included in reports</p>
              </CardContent>
            </Card>
          </div>

          {/* Report Generation */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {/* Generate Reports */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Plus className="h-5 w-5 text-green-600" />
                  Generate Reports
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <Button 
                    size="sm" 
                    className="w-full justify-start"
                    onClick={() => handleGenerateReport('FULL')}
                    disabled={generatingReport}
                  >
                    <FileText className="h-4 w-4 mr-2" />
                    Full Report
                  </Button>
                  <Button 
                    size="sm" 
                    className="w-full justify-start"
                    onClick={() => handleGenerateReport('EXECUTIVE_SUMMARY')}
                    disabled={generatingReport}
                  >
                    <BarChart3 className="h-4 w-4 mr-2" />
                    Executive Summary
                  </Button>
                  <Button 
                    size="sm" 
                    className="w-full justify-start"
                    onClick={() => handleGenerateReport('PARTIAL')}
                    disabled={generatingReport}
                  >
                    <Target className="h-4 w-4 mr-2" />
                    Partial Report
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Reports Status */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <FileText className="h-5 w-5 text-purple-600" />
                  Reports Status
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Badge className={getStatusBadge(getReportsStatus())}>
                      {getStatusIcon(getReportsStatus())}
                      {getReportsStatus() === 'COMPLETE' ? 'Complete' : 
                       getReportsStatus() === 'IN_PROGRESS' ? 'In Progress' : 'Pending'}
                    </Badge>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2 dark:bg-gray-700">
                    <div 
                      className={`h-2 rounded-full transition-all duration-300 ${
                        getReportsStatus() === 'COMPLETE' ? 'bg-green-500' :
                        getReportsStatus() === 'IN_PROGRESS' ? 'bg-blue-500' : 'bg-yellow-500'
                      }`}
                      style={{ 
                        width: `${getReportsStatus() === 'COMPLETE' ? 100 : 
                                getReportsStatus() === 'IN_PROGRESS' ? 60 : 0}%` 
                      }}
                    ></div>
                  </div>
                  <p className="text-xs text-gray-500">
                    {getReportsStatus() === 'COMPLETE' ? 'All reports ready' :
                     getReportsStatus() === 'IN_PROGRESS' ? 'Reports being generated' :
                     'No reports generated yet'}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Download className="h-5 w-5 text-green-600" />
                  Quick Actions
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="w-full justify-start"
                    onClick={() => router.push(`/audits/${audit.id}/analysis`)}
                  >
                    <BarChart3 className="h-4 w-4 mr-2" />
                    View Analysis
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="w-full justify-start"
                    onClick={() => router.push(`/audits/${audit.id}/findings`)}
                  >
                    <Target className="h-4 w-4 mr-2" />
                    View Findings
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="w-full justify-start"
                    onClick={() => router.push(`/audits/${audit.id}/execution`)}
                  >
                    <Eye className="h-4 w-4 mr-2" />
                    View Execution
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Reports List */}
          <Card>
            <CardHeader>
              <CardTitle>Generated Reports</CardTitle>
              <CardDescription>
                View and download generated audit reports
              </CardDescription>
            </CardHeader>
            <CardContent>
              {reports.length === 0 ? (
                <div className="text-center py-8">
                  <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No Reports Generated</h3>
                  <p className="text-gray-500 mb-4">
                    Generate your first audit report to get started.
                  </p>
                  {(isMR || isAuditor || isHodAuditor) && (
                    <Button onClick={() => handleGenerateReport('FULL')}>
                      <Plus className="h-4 w-4 mr-2" />
                      Generate First Report
                    </Button>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {reports.map((report) => (
                    <div key={report.id} className="flex items-start gap-4 p-4 border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h4 className="font-semibold">{report.title}</h4>
                          <Badge className={getStatusBadge(report.status)}>
                            {getStatusIcon(report.status)}
                            {report.status}
                          </Badge>
                          <Badge variant="outline" className="text-xs">
                            {getTypeLabel(report.type)}
                          </Badge>
                        </div>
                        
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-3">
                          <div className="text-center">
                            <div className="text-lg font-bold text-blue-600">{report.findingsCount}</div>
                            <div className="text-xs text-gray-500">Findings</div>
                          </div>
                          <div className="text-center">
                            <div className="text-lg font-bold text-green-600">{report.complianceCount}</div>
                            <div className="text-xs text-gray-500">Compliance</div>
                          </div>
                          <div className="text-center">
                            <div className="text-lg font-bold text-blue-600">{report.improvementCount}</div>
                            <div className="text-xs text-gray-500">Improvements</div>
                          </div>
                          <div className="text-center">
                            <div className="text-lg font-bold text-red-600">{report.nonConformityCount}</div>
                            <div className="text-xs text-gray-500">Non-Conformities</div>
                          </div>
                        </div>

                        <div className="flex items-center gap-4 text-xs text-gray-500">
                          <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            Created: {new Date(report.createdAt).toLocaleDateString()}
                          </div>
                          {report.completedAt && (
                            <div className="flex items-center gap-1">
                              <CheckCircle className="h-3 w-3" />
                              Completed: {new Date(report.completedAt).toLocaleDateString()}
                            </div>
                          )}
                          {report.fileSize && (
                            <div className="flex items-center gap-1">
                              <FileText className="h-3 w-3" />
                              Size: {report.fileSize}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {report.status === 'COMPLETED' ? (
                          <>
                            <Button variant="outline" size="sm">
                              <Eye className="h-4 w-4 mr-1" />
                              Preview
                            </Button>
                            <Button 
                              size="sm"
                              onClick={() => handleDownloadReport(report)}
                            >
                              <Download className="h-4 w-4 mr-1" />
                              Download
                            </Button>
                          </>
                        ) : report.status === 'GENERATING' ? (
                          <Button variant="outline" size="sm" disabled>
                            <RefreshCw className="h-4 w-4 mr-1 animate-spin" />
                            Generating...
                          </Button>
                        ) : (
                          <Button variant="outline" size="sm">
                            <AlertCircle className="h-4 w-4 mr-1" />
                            Retry
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Enhanced Reports Management Component */}
          <Card className="mt-8">
            <CardHeader>
              <CardTitle>Detailed Reports Management</CardTitle>
              <CardDescription>
                Full reports management interface with advanced features
              </CardDescription>
            </CardHeader>
            <CardContent>
              {/* TODO: Integrate with existing reports components */}
              <div className="text-center py-8">
                <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">Enhanced Reports Management</h3>
                <p className="text-gray-500 mb-4">
                  This section will integrate with the existing reports management components
                </p>
                <Button onClick={() => router.push(`/audits/${audit.auditProgramId}/${audit.id}`)}>
                  View Full Reports Management
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </RequireNotSuperAdmin>
  );
} 