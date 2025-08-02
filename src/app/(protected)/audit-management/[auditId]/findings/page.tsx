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
  Target, 
  Plus, 
  CheckCircle,
  Clock,
  AlertCircle,
  BarChart3,
  TrendingUp,
  FileText,
  Building
} from 'lucide-react';
import { RequireNotSuperAdmin } from '@/components/RequireNotSuperAdmin';

// Import existing findings components
import FindingsPageComponent from '@/components/FindingsPageComponent';

interface Finding {
  id: string;
  title: string;
  description: string;
  criteria: string;
  status: string;
  category: string;
  department: string;
  reviewed: boolean;
  categorizationFinished: boolean;
  createdAt: string;
  updatedAt: string;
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

export default function AuditFindingsPage({ params }: { params: Promise<{ auditId: string }> }) {
  const router = useRouter();
  const { user } = useAuth();
  const [audit, setAudit] = useState<Audit | null>(null);
  const [findings, setFindings] = useState<Finding[]>([]);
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
  const isHOD = user?.roles?.some((r: any) => r.name === 'HOD') || 
                user?.defaultRole?.name === 'HOD';

  useEffect(() => {
    const loadData = async () => {
      try {
        const resolvedParams = await params;
        const currentAuditId = resolvedParams.auditId;
        setAuditId(currentAuditId);
        
        // TODO: Fetch audit and findings data from API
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

          setFindings([
            {
              id: '1',
              title: 'Document Control Process',
              description: 'Document control procedures are well established and followed consistently.',
              criteria: 'ISO 9001:2015 Clause 7.5',
              status: 'ACCEPTED',
              category: 'COMPLIANCE',
              department: 'Quality Assurance',
              reviewed: true,
              categorizationFinished: true,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            },
            {
              id: '2',
              title: 'Training Records Management',
              description: 'Training records need better organization and accessibility.',
              criteria: 'ISO 9001:2015 Clause 7.2',
              status: 'UNDER_REVIEW',
              category: 'IMPROVEMENT',
              department: 'Human Resources',
              reviewed: false,
              categorizationFinished: false,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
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
      'ACCEPTED': 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400',
      'UNDER_REVIEW': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400',
      'REJECTED': 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400',
      'PENDING': 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200'
    };
    return variants[status as keyof typeof variants] || variants['PENDING'];
  };

  const getCategoryBadge = (category: string) => {
    const variants = {
      'COMPLIANCE': 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400',
      'IMPROVEMENT': 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400',
      'NON_CONFORMITY': 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
    };
    return variants[category as keyof typeof variants] || variants['IMPROVEMENT'];
  };

  const getFindingsStatus = () => {
    if (findings.length === 0) return 'PENDING';
    if (findings.every(f => f.categorizationFinished)) return 'COMPLETE';
    if (findings.some(f => f.categorizationFinished)) return 'IN_PROGRESS';
    return 'PENDING';
  };

  const getFindingsStats = () => {
    const total = findings.length;
    const compliance = findings.filter(f => f.category === 'COMPLIANCE').length;
    const improvement = findings.filter(f => f.category === 'IMPROVEMENT').length;
    const nonConformity = findings.filter(f => f.category === 'NON_CONFORMITY').length;
    const accepted = findings.filter(f => f.status === 'ACCEPTED').length;
    const underReview = findings.filter(f => f.status === 'UNDER_REVIEW').length;
    const rejected = findings.filter(f => f.status === 'REJECTED').length;

    return {
      total,
      compliance,
      improvement,
      nonConformity,
      accepted,
      underReview,
      rejected
    };
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
        <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-500">Loading findings...</p>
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
              <h3 className="text-lg font-semibold mb-2">Error Loading Findings</h3>
              <p className="text-gray-500">{error || 'Findings not found'}</p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const stats = getFindingsStats();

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
              title="Findings Management"
              description="Record, categorize, and manage audit findings"
              includeTenantName={false}
            />
          </div>

          {/* Phase Navigation */}
          <AuditPhaseNavigation 
            auditId={audit.id} 
            currentPhase="findings"
            auditStatus={audit.status}
            findingsStatus={getFindingsStatus()}
          />

          {/* Findings Overview Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            {/* Total Findings */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Target className="h-5 w-5 text-blue-600" />
                  Total Findings
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-blue-600">{stats.total}</div>
                <p className="text-sm text-gray-500 mt-1">Total findings recorded</p>
              </CardContent>
            </Card>

            {/* Compliance */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                  Compliance
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-green-600">{stats.compliance}</div>
                <p className="text-sm text-gray-500 mt-1">Positive findings</p>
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
                <div className="text-3xl font-bold text-blue-600">{stats.improvement}</div>
                <p className="text-sm text-gray-500 mt-1">Observations</p>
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
                <div className="text-3xl font-bold text-red-600">{stats.nonConformity}</div>
                <p className="text-sm text-gray-500 mt-1">Issues identified</p>
              </CardContent>
            </Card>
          </div>

          {/* Status Overview */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {/* Review Status */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <FileText className="h-5 w-5 text-purple-600" />
                  Review Status
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Accepted</span>
                    <span className="text-green-600 font-semibold">{stats.accepted}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Under Review</span>
                    <span className="text-yellow-600 font-semibold">{stats.underReview}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Rejected</span>
                    <span className="text-red-600 font-semibold">{stats.rejected}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Categorization Progress */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <BarChart3 className="h-5 w-5 text-indigo-600" />
                  Categorization
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Badge className={getStatusBadge(getFindingsStatus())}>
                      {getFindingsStatus() === 'COMPLETE' ? 'Complete' : 
                       getFindingsStatus() === 'IN_PROGRESS' ? 'In Progress' : 'Pending'}
                    </Badge>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2 dark:bg-gray-700">
                    <div 
                      className={`h-2 rounded-full transition-all duration-300 ${
                        getFindingsStatus() === 'COMPLETE' ? 'bg-green-500' :
                        getFindingsStatus() === 'IN_PROGRESS' ? 'bg-blue-500' : 'bg-yellow-500'
                      }`}
                      style={{ 
                        width: `${getFindingsStatus() === 'COMPLETE' ? 100 : 
                                getFindingsStatus() === 'IN_PROGRESS' ? 60 : 0}%` 
                      }}
                    ></div>
                  </div>
                  <p className="text-xs text-gray-500">
                    {getFindingsStatus() === 'COMPLETE' ? 'All findings have been categorized' :
                     getFindingsStatus() === 'IN_PROGRESS' ? 'Some findings are being categorized' :
                     'Categorization not started'}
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
                  {(isAuditor || isHodAuditor) && (
                    <Button size="sm" className="w-full justify-start">
                      <Plus className="h-4 w-4 mr-2" />
                      Add Finding
                    </Button>
                  )}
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
                    onClick={() => router.push(`/audits/${audit.id}/reports`)}
                  >
                    <FileText className="h-4 w-4 mr-2" />
                    Generate Report
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Recent Findings */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Findings</CardTitle>
              <CardDescription>
                Latest findings recorded for this audit
              </CardDescription>
            </CardHeader>
            <CardContent>
              {findings.length === 0 ? (
                <div className="text-center py-8">
                  <Target className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No Findings Yet</h3>
                  <p className="text-gray-500 mb-4">
                    Start recording findings to begin the audit analysis process.
                  </p>
                  {(isAuditor || isHodAuditor) && (
                    <Button>
                      <Plus className="h-4 w-4 mr-2" />
                      Add First Finding
                    </Button>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {findings.slice(0, 5).map((finding) => (
                    <div key={finding.id} className="flex items-start gap-4 p-4 border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h4 className="font-semibold">{finding.title}</h4>
                          <Badge className={getStatusBadge(finding.status)}>
                            {finding.status}
                          </Badge>
                          <Badge className={getCategoryBadge(finding.category)}>
                            {finding.category === 'COMPLIANCE' ? 'POSITIVE' :
                             finding.category === 'IMPROVEMENT' ? 'OBSERVATION' : 'NON-CONFORMITY'}
                          </Badge>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                          {finding.description}
                        </p>
                        <div className="flex items-center gap-4 text-xs text-gray-500">
                          <div className="flex items-center gap-1">
                            <Building className="h-3 w-3" />
                            {finding.department}
                          </div>
                          <div className="flex items-center gap-1">
                            <FileText className="h-3 w-3" />
                            {finding.criteria}
                          </div>
                        </div>
                      </div>
                      <Button variant="outline" size="sm">
                        View Details
                      </Button>
                    </div>
                  ))}
                  {findings.length > 5 && (
                    <div className="text-center pt-4">
                      <Button variant="outline">
                        View All Findings ({findings.length})
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Enhanced Findings Management Component */}
          <Card className="mt-8">
            <CardHeader>
              <CardTitle>Detailed Findings Management</CardTitle>
              <CardDescription>
                Full findings management interface with categorization and analysis
              </CardDescription>
            </CardHeader>
            <CardContent>
              {/* TODO: Integrate with existing FindingsPageComponent */}
              <div className="text-center py-8">
                <Target className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">Enhanced Findings Management</h3>
                <p className="text-gray-500 mb-4">
                  This section will integrate with the existing FindingsPageComponent
                </p>
                <Button onClick={() => router.push(`/audits/${audit.auditProgramId}/${audit.id}/findings-manager`)}>
                  View Full Findings Management
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </RequireNotSuperAdmin>
  );
} 