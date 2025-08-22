"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { 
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
  ArrowRight,
  Activity,
  Briefcase,
  Upload,
  Edit,
  Archive,
  Send,
  Settings
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/auth-context";
import { useTenant } from "@/context/tenant-context";
import { usePermissionAction } from "@/hooks/usePermissionAction";
import { PageHeader } from "@/components/ui/page-header";
import { auditProgramService } from "@/api/auditProgramService";
import { useDocumentsStore } from "@/store/documentsStore";
import { permissionAwareAuditProgramService } from "@/api/auditProgramService";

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

interface AuditProgram {
  id: string;
  title: string;
  objectives: string;
  status: 'DRAFT' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED';
  createdAt: string;
  updatedAt: string;
  createdBy?: {
    firstName: string;
    lastName: string;
    email: string;
  };
  audits?: Array<{
    id: string;
    auditNo: number;
    type: string;
    status: string;
  }>;
}

interface Document {
  id: string;
  title: string;
  description?: string;
  type: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  owner?: {
    firstName: string;
    lastName: string;
    email: string;
  };
}

export default function DashboardPage() {
  const router = useRouter();
  const { user, token: accessToken } = useAuth();
  const { branding, tenant } = useTenant();
  const { executeWithPermission } = usePermissionAction();
  const { documents, loading: documentsLoading, fetchDocuments } = useDocumentsStore();
  
  // State
  const [stats, setStats] = useState<DashboardStats>({
    auditPrograms: { total: 0, draft: 0, underReview: 0, approved: 0, rejected: 0 },
    documents: { total: 0, draft: 0, underReview: 0, approved: 0, published: 0, rejected: 0 },
    audits: { total: 0, active: 0, completed: 0, findings: 0 }
  });
  const [programs, setPrograms] = useState<AuditProgram[]>([]);
  const [recentDocuments, setRecentDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  // Load dashboard data
  useEffect(() => {
    loadDashboardData();
  }, [accessToken]);

  // Recalculate stats when documents change
  useEffect(() => {
    console.log('Dashboard - useEffect triggered with:', {
      documentsLength: documents.length,
      programsLength: programs.length,
      documents: documents.map(d => ({ id: d.id, title: d.title, status: d.status })),
      programs: programs.map(p => ({ id: p.id, title: p.title, status: p.status }))
    });
    
    // Calculate stats even if only documents are available
    if (documents.length > 0) {
      calculateStats(programs, documents);
      setRecentDocuments(documents.slice(0, 5));
    }
  }, [documents, programs]);

  const loadDashboardData = async () => {
    if (!accessToken) return;
    
    setLoading(true);
    try {
      // Load documents first
      await fetchDocuments(accessToken, true);
      
      // Load audit programs
      const programsResponse = await permissionAwareAuditProgramService.getAuditPrograms({
        includeAudits: true,
        includeCreator: true
      });
      setPrograms(programsResponse.data);
      
      // Stats will be calculated in the useEffect when documents and programs are available
      
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (programsData: AuditProgram[], documentsData: Document[]) => {
    console.log('Dashboard - Calculating stats with:', {
      programsCount: programsData.length,
      documentsCount: documentsData.length,
      documents: documentsData.map(d => ({ id: d.id, title: d.title, status: d.status, type: d.type }))
    });

    const programStats = {
      total: programsData.length,
      draft: programsData.filter(p => p.status === 'DRAFT').length,
      underReview: programsData.filter(p => p.status === 'UNDER_REVIEW').length,
      approved: programsData.filter(p => p.status === 'APPROVED').length,
      rejected: programsData.filter(p => p.status === 'REJECTED').length
    };

    const documentStats = {
      total: documentsData.length,
      draft: documentsData.filter(d => d.status === 'DRAFT').length,
      underReview: documentsData.filter(d => d.status === 'UNDER_REVIEW').length,
      approved: documentsData.filter(d => d.status === 'APPROVED').length,
      published: documentsData.filter(d => d.status === 'PUBLISHED').length,
      rejected: documentsData.filter(d => d.status === 'REJECTED').length
    };

    // Calculate audit stats from programs
    const allAudits = programsData.flatMap(p => p.audits || []);
    const auditStats = {
      total: allAudits.length,
      active: allAudits.filter(a => a.status === 'OPEN').length,
      completed: allAudits.filter(a => a.status === 'COMPLETED').length,
      findings: 0 // This would need a separate endpoint
    };

    console.log('Dashboard - Calculated stats:', {
      programStats,
      documentStats,
      auditStats
    });

    setStats({
      auditPrograms: programStats,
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

  // Permission-aware handlers
  const handleCreateProgram = async () => {
    await executeWithPermission(
      'auditProgram:create',
      async () => {
        router.push('/audit-management/audit-programs/create');
      },
      {
        permissionDeniedMessage: 'You don\'t have permission to create audit programs.'
      }
    );
  };

  const handleCreateDocument = async () => {
    await executeWithPermission(
      'document:create',
      async () => {
        router.push('/documents/upload');
      },
      {
        permissionDeniedMessage: 'You don\'t have permission to create documents.'
      }
    );
  };

  const handleViewProgram = (programId: string) => {
    router.push(`/audit-management/audit-programs/${programId}`);
  };

  const handleViewDocument = (documentId: string) => {
    router.push(`/documents/${documentId}/view`);
  };

  const handleViewAllPrograms = () => {
    router.push('/audit-management/audit-programs');
  };

  const handleViewAllDocuments = () => {
    router.push('/documents');
  };

  const handleManageAudits = async () => {
    await executeWithPermission(
      'auditProgram:create',
      async () => {
        router.push('/audit-management/audits/team-management');
      },
      {
        permissionDeniedMessage: 'You don\'t have permission to manage audits.'
      }
    );
  };

  const getStatusBadge = (status: string, type: 'program' | 'document') => {
    if (type === 'program') {
      const variants = {
        DRAFT: { variant: "secondary" as const, icon: Clock, text: "Draft" },
        UNDER_REVIEW: { variant: "default" as const, icon: AlertTriangle, text: "Under Review" },
        APPROVED: { variant: "default" as const, icon: CheckCircle, text: "Approved" },
        REJECTED: { variant: "destructive" as const, icon: AlertTriangle, text: "Rejected" }
      };
      
      const config = variants[status as keyof typeof variants] || variants.DRAFT;
      return (
        <Badge variant={config.variant} className="flex items-center gap-1">
          <config.icon className="h-3 w-3" />
          {config.text}
        </Badge>
      );
    } else {
      const config: Record<string, { variant: any; text: string; icon: any }> = {
        'DRAFT': { variant: 'secondary', text: 'Draft', icon: FileText },
        'UNDER_REVIEW': { variant: 'outline', text: 'Under Review', icon: Clock },
        'APPROVED': { variant: 'default', text: 'Approved', icon: CheckCircle },
        'PUBLISHED': { variant: 'default', text: 'Published', icon: CheckCircle },
        'REJECTED': { variant: 'destructive', text: 'Rejected', icon: AlertTriangle },
        'OBSOLETE': { variant: 'secondary', text: 'Obsolete', icon: Archive }
      };
      
      const config_ = config[status] || { variant: 'secondary', text: status, icon: FileText };
      const Icon = config_.icon;
      return (
        <Badge variant={config_.variant} className="flex items-center gap-1">
          <Icon className="h-3 w-3" />
          {config_.text}
        </Badge>
      );
    }
  };

  if (loading && documents.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-24 bg-gray-200 rounded"></div>
              ))}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="h-96 bg-gray-200 rounded"></div>
              <div className="h-96 bg-gray-200 rounded"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Dashboard
            </h1>
            <p className="text-gray-600">
              Welcome back, {user?.firstName}. Here's an overview of your institution's activities.
            </p>
          </div>
          <Button 
            onClick={handleRefresh}
            variant="outline"
            disabled={refreshing}
            className="flex items-center gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
          <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={handleCreateProgram}>
            <CardContent className="p-6">
              <div className="flex items-center space-x-3">
                <div className="p-3 bg-blue-100 rounded-lg">
                  <Target className="h-6 w-6 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">Create Audit Program</p>
                  <p className="text-xs text-gray-600">Start a new audit program</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={handleCreateDocument}>
            <CardContent className="p-6">
              <div className="flex items-center space-x-3">
                <div className="p-3 bg-green-100 rounded-lg">
                  <Upload className="h-6 w-6 text-green-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">Upload Document</p>
                  <p className="text-xs text-gray-600">Add new document</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={handleManageAudits}>
            <CardContent className="p-6">
              <div className="flex items-center space-x-3">
                <div className="p-3 bg-indigo-100 rounded-lg">
                  <Settings className="h-6 w-6 text-indigo-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">Manage Audits</p>
                  <p className="text-xs text-gray-600">Team management & notifications</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={handleViewAllPrograms}>
            <CardContent className="p-6">
              <div className="flex items-center space-x-3">
                <div className="p-3 bg-purple-100 rounded-lg">
                  <Activity className="h-6 w-6 text-purple-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">View Programs</p>
                  <p className="text-xs text-gray-600">Manage audit programs</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={handleViewAllDocuments}>
            <CardContent className="p-6">
              <div className="flex items-center space-x-3">
                <div className="p-3 bg-orange-100 rounded-lg">
                  <FileText className="h-6 w-6 text-orange-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">View Documents</p>
                  <p className="text-xs text-gray-600">Access document library</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Target className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Audit Programs</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.auditPrograms.total}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-green-100 rounded-lg">
                  <FileText className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Documents</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.documents.total}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <Activity className="h-5 w-5 text-purple-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Active Audits</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.audits.active}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-orange-100 rounded-lg">
                  <CheckCircle className="h-5 w-5 text-orange-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Published Docs</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.documents.published}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Recent Audit Programs */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="h-5 w-5" />
                    Recent Audit Programs
                  </CardTitle>
                  <CardDescription>
                    Latest audit programs in your institution
                  </CardDescription>
                </div>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={handleViewAllPrograms}
                  className="flex items-center gap-2"
                >
                  View All
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {loading && programs.length === 0 ? (
                <div className="text-center py-8">
                  <Loader2 className="h-12 w-12 text-gray-400 mx-auto mb-4 animate-spin" />
                  <p className="text-gray-600 mb-4">Loading audit programs...</p>
                </div>
              ) : programs.length === 0 ? (
                <div className="text-center py-8">
                  <Target className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600 mb-4">No audit programs found</p>
                  <Button onClick={handleCreateProgram} size="sm">
                    <Plus className="mr-2 h-4 w-4" />
                    Create First Program
                  </Button>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Program</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {programs.slice(0, 5).map((program) => (
                      <TableRow key={program.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium text-sm">{program.title}</p>
                            <p className="text-xs text-gray-600 truncate max-w-xs">
                              {program.objectives}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>
                          {getStatusBadge(program.status, 'program')}
                        </TableCell>
                        <TableCell>
                          <span className="text-sm text-gray-600">
                            {new Date(program.createdAt).toLocaleDateString()}
                          </span>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleViewProgram(program.id)}
                            className="flex items-center gap-1"
                          >
                            <Eye className="h-4 w-4" />
                            View
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          {/* Recent Documents */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    Recent Documents
                  </CardTitle>
                  <CardDescription>
                    Latest documents in your library
                  </CardDescription>
                </div>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={handleViewAllDocuments}
                  className="flex items-center gap-2"
                >
                  View All
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {documentsLoading && recentDocuments.length === 0 ? (
                <div className="text-center py-8">
                  <Loader2 className="h-12 w-12 text-gray-400 mx-auto mb-4 animate-spin" />
                  <p className="text-gray-600 mb-4">Loading documents...</p>
                </div>
              ) : recentDocuments.length === 0 ? (
                <div className="text-center py-8">
                  <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600 mb-4">No documents found</p>
                  <Button onClick={handleCreateDocument} size="sm">
                    <Plus className="mr-2 h-4 w-4" />
                    Upload First Document
                  </Button>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Document</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {recentDocuments.map((document) => (
                      <TableRow key={document.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium text-sm">{document.title}</p>
                            <p className="text-xs text-gray-600 truncate max-w-xs">
                              {document.description || 'No description'}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-xs">
                            {document.type}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {getStatusBadge(document.status, 'document')}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleViewDocument(document.id)}
                            className="flex items-center gap-1"
                          >
                            <Eye className="h-4 w-4" />
                            View
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Status Breakdown */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-8">
          {/* Audit Program Status */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                Audit Program Status
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Draft</span>
                  <div className="flex items-center gap-2">
                    <div className="w-16 bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-gray-600 h-2 rounded-full" 
                        style={{ width: `${stats.auditPrograms.total > 0 ? (stats.auditPrograms.draft / stats.auditPrograms.total) * 100 : 0}%` }}
                      ></div>
                    </div>
                    <span className="text-sm font-medium">{stats.auditPrograms.draft}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Under Review</span>
                  <div className="flex items-center gap-2">
                    <div className="w-16 bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-blue-600 h-2 rounded-full" 
                        style={{ width: `${stats.auditPrograms.total > 0 ? (stats.auditPrograms.underReview / stats.auditPrograms.total) * 100 : 0}%` }}
                      ></div>
                    </div>
                    <span className="text-sm font-medium">{stats.auditPrograms.underReview}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Approved</span>
                  <div className="flex items-center gap-2">
                    <div className="w-16 bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-green-600 h-2 rounded-full" 
                        style={{ width: `${stats.auditPrograms.total > 0 ? (stats.auditPrograms.approved / stats.auditPrograms.total) * 100 : 0}%` }}
                      ></div>
                    </div>
                    <span className="text-sm font-medium">{stats.auditPrograms.approved}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Document Status */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Document Status
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Draft</span>
                  <div className="flex items-center gap-2">
                    <div className="w-16 bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-gray-600 h-2 rounded-full" 
                        style={{ width: `${stats.documents.total > 0 ? (stats.documents.draft / stats.documents.total) * 100 : 0}%` }}
                      ></div>
                    </div>
                    <span className="text-sm font-medium">{stats.documents.draft}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Published</span>
                  <div className="flex items-center gap-2">
                    <div className="w-16 bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-green-600 h-2 rounded-full" 
                        style={{ width: `${stats.documents.total > 0 ? (stats.documents.published / stats.documents.total) * 100 : 0}%` }}
                      ></div>
                    </div>
                    <span className="text-sm font-medium">{stats.documents.published}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Under Review</span>
                  <div className="flex items-center gap-2">
                    <div className="w-16 bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-blue-600 h-2 rounded-full" 
                        style={{ width: `${stats.documents.total > 0 ? (stats.documents.underReview / stats.documents.total) * 100 : 0}%` }}
                      ></div>
                    </div>
                    <span className="text-sm font-medium">{stats.documents.underReview}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
