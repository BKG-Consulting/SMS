"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { 
  BarChart3,
  FileText,
  Users,
  Calendar,
  Clock,
  CheckCircle,
  AlertTriangle,
  Plus,
  Eye,
  ChevronRight,
  TrendingUp,
  Loader2,
  RefreshCw,
  Search,
  Filter,
  Target,
  Building,
  Zap,
  Lightbulb,
  ArrowRight,
  Activity,
  Briefcase
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/auth-context";
import { useTenant } from "@/context/tenant-context";
import { usePermissions } from "@/context/permission-context";
import { PageHeader } from "@/components/ui/page-header";
import { BrandedHeading } from "@/components/ui/branded-heading";
import { auditProgramService } from "@/api/auditProgramService";
import { useDocumentsStore } from "@/store/documentsStore";

interface DashboardStats {
  auditPrograms: {
    total: number;
    draft: number;
    underReview: number;
    approved: number;
    rejected: number;
  };
  documents: {
    total: number;
    draft: number;
    underReview: number;
    approved: number;
    published: number;
    rejected: number;
  };
  audits: {
    total: number;
    active: number;
    completed: number;
    findings: number;
  };
}

export default function DashboardPage() {
  const router = useRouter();
  const { user, token: accessToken } = useAuth();
  const { branding, tenant } = useTenant();
  const { hasPermission } = usePermissions();
  const { documents, loading: documentsLoading, fetchDocuments } = useDocumentsStore();
  
  // State
  const [stats, setStats] = useState<DashboardStats>({
    auditPrograms: { total: 0, draft: 0, underReview: 0, approved: 0, rejected: 0 },
    documents: { total: 0, draft: 0, underReview: 0, approved: 0, published: 0, rejected: 0 },
    audits: { total: 0, active: 0, completed: 0, findings: 0 }
  });
  const [programs, setPrograms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Permission-based checks
  const canCreateProgram = hasPermission('auditProgram:create');
  const canManageDocuments = hasPermission('document:create');
  const canViewDocuments = hasPermission('document:view');
  const canManageChecklists = hasPermission('checklist:create');
  const canScheduleMeetings = hasPermission('meeting:create');

  // Load dashboard data
  useEffect(() => {
    loadDashboardData();
  }, [accessToken ]);

  const loadDashboardData = async () => {
    if (!accessToken) return;
    
    setLoading(true);
    try {
      // Load documents
      await fetchDocuments(accessToken, true);
      
      // Load audit programs
      const programsResponse = await auditProgramService.getAuditPrograms({
        includeAudits: true,
        includeCreator: true
      });
      setPrograms(programsResponse.data || []);
      
      // Calculate statistics
      calculateStats(programsResponse.data || [], documents);
      
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (programsData: any[], documentsData: any[]) => {
    // Audit Programs Stats
    const auditProgramStats = {
      total: programsData.length,
      draft: programsData.filter(p => p.status === 'DRAFT').length,
      underReview: programsData.filter(p => p.status === 'UNDER_REVIEW').length,
      approved: programsData.filter(p => p.status === 'APPROVED').length,
      rejected: programsData.filter(p => p.status === 'REJECTED').length,
    };

    // Documents Stats
    const documentStats = {
      total: documentsData.length,
      draft: documentsData.filter(d => d.status === 'DRAFT').length,
      underReview: documentsData.filter(d => d.status === 'UNDER_REVIEW').length,
      approved: documentsData.filter(d => d.status === 'APPROVED').length,
      published: documentsData.filter(d => d.status === 'PUBLISHED').length,
      rejected: documentsData.filter(d => d.status === 'REJECTED').length,
    };

    // Audits Stats (from programs)
    const allAudits = programsData.flatMap(p => p.audits || []);
    const auditStats = {
      total: allAudits.length,
      active: allAudits.filter(a => a.status === 'ACTIVE').length,
      completed: allAudits.filter(a => a.status === 'COMPLETED').length,
      findings: 0, // This would need to be fetched separately
    };

    setStats({
      auditPrograms: auditProgramStats,
      documents: documentStats,
      audits: auditStats
    });
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await loadDashboardData();
      toast.success('Dashboard refreshed');
    } catch (error) {
      toast.error('Failed to refresh dashboard');
    } finally {
      setRefreshing(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'DRAFT': return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200';
      case 'UNDER_REVIEW': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'APPROVED': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'PUBLISHED': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'REJECTED': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-200px)]">
        <Loader2 className="h-12 w-12 animate-spin text-gray-500" />
        <span className="ml-4 text-lg text-gray-600">Loading dashboard...</span>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <PageHeader
        title={`Welcome back, ${user?.firstName || "User"}!`}
        subtitle={`${tenant?.name || 'Dual Dimension Consulting'} Dashboard`}
        description="Overview of your quality management system activities and key metrics."
        useTagline={false}
      />

      {/* Quick Actions */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Quick Actions</h2>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={handleRefresh}
            disabled={refreshing}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {canCreateProgram && (
            <Button 
              variant="outline" 
              className="h-20 flex flex-col items-center justify-center gap-2 p-4"
              onClick={() => router.push('/audit-management/audit-programs')}
            >
              <BarChart3 className="h-6 w-6 text-blue-600" />
              <span className="text-sm font-medium">Create Audit Program</span>
            </Button>
          )}
          
          {canManageDocuments && (
            <Button 
              variant="outline" 
              className="h-20 flex flex-col items-center justify-center gap-2 p-4"
              onClick={() => router.push('/documents')}
            >
              <FileText className="h-6 w-6 text-green-600" />
              <span className="text-sm font-medium">Upload Document</span>
            </Button>
          )}
          
          {!canManageDocuments && canViewDocuments && (
            <Button 
              variant="outline" 
              className="h-20 flex flex-col items-center justify-center gap-2 p-4"
              onClick={() => router.push('/documents')}
            >
              <Eye className="h-6 w-6 text-blue-600" />
              <span className="text-sm font-medium">View Documents</span>
            </Button>
          )}
          
          {canManageChecklists && (
            <Button 
              variant="outline" 
              className="h-20 flex flex-col items-center justify-center gap-2 p-4"
              onClick={() => router.push('/auditors/checklists')}
            >
              <Users className="h-6 w-6 text-purple-600" />
              <span className="text-sm font-medium">Manage Checklists</span>
            </Button>
          )}
          
          {canScheduleMeetings && (
            <Button 
              variant="outline" 
              className="h-20 flex flex-col items-center justify-center gap-2 p-4"
              onClick={() => router.push('/auditors')}
            >
              <Calendar className="h-6 w-6 text-orange-600" />
              <span className="text-sm font-medium">Schedule Meeting</span>
            </Button>
          )}
        </div>
      </div>

      {/* Statistics Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {/* Audit Programs */}
        <Card className="border-blue-200/60 dark:border-blue-800/60">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-blue-100 dark:bg-blue-900/30 p-2 rounded-lg">
                  <BarChart3 className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <CardTitle className="text-lg font-semibold">Audit Programs</CardTitle>
                  <CardDescription className="text-sm">Program management</CardDescription>
                </div>
              </div>
              <Badge variant="secondary" className="text-xs">
                {stats.auditPrograms.total}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600 dark:text-gray-400">Draft</span>
              <Badge variant="outline" className="text-xs">{stats.auditPrograms.draft}</Badge>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600 dark:text-gray-400">Under Review</span>
              <Badge variant="outline" className="text-xs">{stats.auditPrograms.underReview}</Badge>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600 dark:text-gray-400">Approved</span>
              <Badge variant="outline" className="text-xs">{stats.auditPrograms.approved}</Badge>
            </div>
            <div className="pt-3 border-t">
              <Button variant="outline" size="sm" className="w-full" onClick={() => router.push('/audit-management/audit-programs')}>
                <Eye className="h-4 w-4 mr-2" />
                View Programs
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Documents */}
        <Card className="border-green-200/60 dark:border-green-800/60">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-green-100 dark:bg-green-900/30 p-2 rounded-lg">
                  <FileText className="h-5 w-5 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <CardTitle className="text-lg font-semibold">Documents</CardTitle>
                  <CardDescription className="text-sm">Document control</CardDescription>
                </div>
              </div>
              <Badge variant="secondary" className="text-xs">
                {stats.documents.total}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600 dark:text-gray-400">Published</span>
              <Badge variant="outline" className="text-xs">{stats.documents.published}</Badge>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600 dark:text-gray-400">Under Review</span>
              <Badge variant="outline" className="text-xs">{stats.documents.underReview}</Badge>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600 dark:text-gray-400">Draft</span>
              <Badge variant="outline" className="text-xs">{stats.documents.draft}</Badge>
            </div>
            <div className="pt-3 border-t">
              <Button variant="outline" size="sm" className="w-full" onClick={() => router.push('/documents')}>
                <Eye className="h-4 w-4 mr-2" />
                {canManageDocuments ? 'Manage Documents' : 'View Documents'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Audits */}
        <Card className="border-purple-200/60 dark:border-purple-800/60">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-purple-100 dark:bg-purple-900/30 p-2 rounded-lg">
                  <Target className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                </div>
                <div>
                  <CardTitle className="text-lg font-semibold">Audits</CardTitle>
                  <CardDescription className="text-sm">Audit activities</CardDescription>
                </div>
              </div>
              <Badge variant="secondary" className="text-xs">
                {stats.audits.total}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600 dark:text-gray-400">Active</span>
              <Badge variant="outline" className="text-xs">{stats.audits.active}</Badge>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600 dark:text-gray-400">Completed</span>
              <Badge variant="outline" className="text-xs">{stats.audits.completed}</Badge>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600 dark:text-gray-400">Findings</span>
              <Badge variant="outline" className="text-xs">{stats.audits.findings}</Badge>
            </div>
            <div className="pt-3 border-t">
              <Button variant="outline" size="sm" className="w-full" onClick={() => router.push('/audit-management/audits/findings')}>
                <Eye className="h-4 w-4 mr-2" />
                View Findings
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card className="border-orange-200/60 dark:border-orange-800/60">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-orange-100 dark:bg-orange-900/30 p-2 rounded-lg">
                  <Activity className="h-5 w-5 text-orange-600 dark:text-orange-400" />
                </div>
                <div>
                  <CardTitle className="text-lg font-semibold">Activity</CardTitle>
                  <CardDescription className="text-sm">Recent updates</CardDescription>
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="text-center py-4">
              <Activity className="h-8 w-8 text-gray-400 mx-auto mb-2" />
              <p className="text-sm text-gray-500">No recent activity</p>
              <p className="text-xs text-gray-400 mt-1">Activity feed coming soon</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Audit Programs */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Recent Audit Programs</h2>
          <Button variant="ghost" size="sm" onClick={() => router.push('/audit-management/audit-programs')}>
            View All <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {programs.slice(0, 3).map((program: any) => (
            <Card key={program.id} className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => router.push(`/audit-management/audit-programs/${program.id}`)}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <h3 className="font-medium text-gray-900 dark:text-gray-100 truncate">{program.title}</h3>
                  <Badge className={getStatusColor(program.status)}>
                    {program.status.replace('_', ' ')}
                  </Badge>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3 line-clamp-2">
                  {program.objectives}
                </p>
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                  <span>{program.audits?.length || 0} audits</span>
                  <span>{new Date(program.createdAt).toLocaleDateString()}</span>
                </div>
              </CardContent>
            </Card>
          ))}
          
          {programs.length === 0 && (
            <div className="col-span-full">
              <Card>
                <CardContent className="p-8 text-center">
                  <BarChart3 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">No Audit Programs</h3>
                  <p className="text-gray-600 dark:text-gray-400 mb-4">
                    Get started by creating your first audit program
                  </p>
                  {canCreateProgram && (
                    <Button onClick={() => router.push('/audit-management/audit-programs')}>
                      <Plus className="h-4 w-4 mr-2" />
                      Create Program
                    </Button>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>

      {/* Recent Documents */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Recent Documents</h2>
          <Button variant="ghost" size="sm" onClick={() => router.push('/documents')}>
            View All <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {documents.slice(0, 3).map((document: any) => (
            <Card key={document.id} className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => router.push(`/documents/${document.id}/view`)}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <h3 className="font-medium text-gray-900 dark:text-gray-100 truncate">{document.title}</h3>
                  <Badge className={getStatusColor(document.status)}>
                    {document.status.replace('_', ' ')}
                  </Badge>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3 line-clamp-2">
                  {document.description || 'No description available'}
                </p>
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                  <span>{document.type}</span>
                  <span>{new Date(document.createdAt).toLocaleDateString()}</span>
                </div>
              </CardContent>
            </Card>
          ))}
          
          {documents.length === 0 && (
            <div className="col-span-full">
              <Card>
                <CardContent className="p-8 text-center">
                  <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">No Documents</h3>
                  <p className="text-gray-600 dark:text-gray-400 mb-4">
                    No documents have been uploaded yet
                  </p>
                  {canManageDocuments && (
                    <Button onClick={() => router.push('/documents')}>
                      <Plus className="h-4 w-4 mr-2" />
                      Upload Document
                    </Button>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
