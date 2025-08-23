"use client";

import { useState, useEffect } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { 
  FileText, 
  Download, 
  Eye, 
  Plus, 
  Search, 
  BarChart3, 
  CheckCircle,
  Clock,
  RefreshCw,
  Loader2,
  AlertTriangle,
  ArrowRight
} from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { useAuditPrograms } from "@/hooks/useAuditPrograms";
import { useAuditReports } from "@/hooks/useAuditReports";
import { toast } from "sonner";
import { AuditReportStats, AuditReportDocument, AuditReport } from "@/api/auditReportService";
import { usePermissionCheck } from "@/hooks/usePermissionCheck";
import { useRouter, useSearchParams } from "next/navigation";

export default function AuditReportsPage() {
  const { user } = useAuthStore();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { programs, loading: programsLoading } = useAuditPrograms();
  const { reports, loading, error, generateReport, refresh } = useAuditReports();
  
  // State management
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedProgram, setSelectedProgram] = useState<string>("all");
  const [selectedAudit, setSelectedAudit] = useState<string>("");
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);
  const [generatingReport, setGeneratingReport] = useState(false);

  const { hasPermission } = usePermissionCheck();
  const [permissionsLoading, setPermissionsLoading] = useState(true);
  const [canGenerateReports, setCanGenerateReports] = useState(false);
  const [canDeleteReports, setCanDeleteReports] = useState(false);

  // Check permissions on mount
  useEffect(() => {
    const checkPermissions = async () => {
      try {
        const [generatePermission, deletePermission] = await Promise.all([
          hasPermission('audit:read'),
          hasPermission('audit:delete')
        ]);
        
        setCanGenerateReports(generatePermission);
        setCanDeleteReports(deletePermission);
      } catch (error) {
        console.error('Error checking permissions:', error);
        setCanGenerateReports(false);
        setCanDeleteReports(false);
      } finally {
        setPermissionsLoading(false);
      }
    };

    checkPermissions();
  }, [hasPermission]);

  // Get all audits from programs
  const allAudits = programs.flatMap((program: any) => 
    program.audits?.map((audit: any) => ({
      ...audit,
      programTitle: program.title,
      programId: program.id
    })) || []
  );

  // Handle auditId from URL query parameter
  useEffect(() => {
    const auditIdFromUrl = searchParams.get('auditId');
    if (auditIdFromUrl && allAudits.length > 0) {
      const audit = allAudits.find((a: any) => a.id === auditIdFromUrl);
      if (audit) {
        setSelectedAudit(auditIdFromUrl);
        // Auto-open the generate modal if audit is found
        setIsGenerateModalOpen(true);
      }
    }
  }, [searchParams, allAudits]);

  // Filter audits by selected program
  const filteredAudits = selectedProgram === "all" 
    ? allAudits 
    : allAudits.filter((audit: any) => audit.programId === selectedProgram);

  const handleGenerateReport = async () => {
    if (!selectedAudit) return;
    
    const audit = allAudits.find((a: any) => a.id === selectedAudit);
    if (!audit) {
      toast.error('Audit not found');
      return;
    }
    
    console.log('🔍 Selected audit data:', audit);
    
    // Close the generate modal
    setIsGenerateModalOpen(false);
    setSelectedAudit("");

    // Redirect to the full-page PDF viewer
    router.push(`/audit-management/audits/reports/pdf-viewer?auditId=${audit.id}`);
  };



  const handleViewReport = (report: AuditReport) => {
    if (report.document?.id) {
      // Navigate to document details page for proper workflow management
      router.push(`/documents/${report.document.id}`);
    }
  };

  const handleDownloadReport = async (report: AuditReport) => {
    if (!report.document?.currentVersion?.fileUrl) {
      toast.error('Report file not available');
      return;
    }
    
    try {
      const response = await fetch(report.document.currentVersion.fileUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${report.auditTitle} - Audit Report.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Error downloading report:', error);
      toast.error('Failed to download report');
    }
  };

  // Filter reports based on search and filters
  const filteredReports = reports.filter(report => {
    const matchesSearch = report.auditTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         report.auditNo.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || report.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (status: string) => {
    const config: Record<string, { variant: any; text: string; icon: any }> = {
      'DRAFT': { variant: 'secondary', text: 'Draft', icon: FileText },
      'UNDER_REVIEW': { variant: 'outline', text: 'Under Review', icon: Clock },
      'PUBLISHED': { variant: 'default', text: 'Published', icon: CheckCircle },
      'REJECTED': { variant: 'destructive', text: 'Rejected', icon: AlertTriangle }
    };
    
    const config_ = config[status] || { variant: 'secondary', text: status, icon: FileText };
    const Icon = config_.icon;
    return (
      <Badge variant={config_.variant} className="flex items-center gap-1">
        <Icon className="h-3 w-3" />
        {config_.text}
      </Badge>
    );
  };

  const getStatsSummary = (stats: AuditReportStats) => {
    const total = stats.totalFindings;
    const positives = stats.byCategory.positives;
    const improvements = stats.byCategory.improvements;
    const nonConformities = stats.byCategory.nonConformities;
    
    return {
      total,
      positives,
      improvements,
      nonConformities,
      positivePercentage: total > 0 ? Math.round((positives / total) * 100) : 0,
      improvementPercentage: total > 0 ? Math.round((improvements / total) * 100) : 0,
      nonConformityPercentage: total > 0 ? Math.round((nonConformities / total) * 100) : 0
    };
  };

  const getStatusDescription = (status: string) => {
    switch (status) {
      case 'DRAFT':
        return 'Report is in draft mode. Team leader can submit for approval.';
      case 'UNDER_REVIEW':
        return 'Report is under review by MR. Awaiting approval or rejection.';
      case 'PUBLISHED':
        return 'Report has been approved and is available to all users.';
      case 'REJECTED':
        return 'Report was rejected by MR. Team leader can make changes and resubmit.';
      default:
        return 'Report status is unknown.';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <PageHeader
          title="Audit Reports"
          description="Generate, manage, and track audit reports through the approval workflow"
          includeTenantName={false}
        >
          <div className="flex gap-3">
            {!permissionsLoading && canGenerateReports && (
              <Button 
                onClick={() => setIsGenerateModalOpen(true)}
                className="bg-[#00A79D] hover:bg-[#00A79D]/90 text-white"
              >
                <Plus className="mr-2 h-4 w-4" />
                Generate Report
              </Button>
            )}
            <Button 
              variant="outline" 
              onClick={refresh}
              disabled={loading}
            >
              <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </PageHeader>

        {/* Filters */}
        <div className="mb-6 grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search reports..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger>
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="DRAFT">Draft</SelectItem>
              <SelectItem value="UNDER_REVIEW">Under Review</SelectItem>
              <SelectItem value="PUBLISHED">Published</SelectItem>
              <SelectItem value="REJECTED">Rejected</SelectItem>
            </SelectContent>
          </Select>
          <Select value={selectedProgram} onValueChange={setSelectedProgram}>
            <SelectTrigger>
              <SelectValue placeholder="Filter by program" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Programs</SelectItem>
              {programs.map((program: any) => (
                <SelectItem key={program.id} value={program.id}>
                  {program.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Content */}
        <Tabs defaultValue="reports" className="space-y-6">
          <TabsList>
            <TabsTrigger value="reports">Reports ({filteredReports.length})</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
          </TabsList>

          <TabsContent value="reports" className="space-y-6">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-[#00A79D]" />
                <span className="ml-2">Loading reports...</span>
              </div>
            ) : filteredReports.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <FileText className="h-12 w-12 text-gray-400 mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
                    No reports found
                  </h3>
                  <p className="text-gray-500 dark:text-gray-400 text-center mb-4">
                    {searchTerm || statusFilter !== "all" || selectedProgram !== "all"
                      ? "Try adjusting your filters to see more results."
                      : "No audit reports have been generated yet. Generate your first report to get started."}
                  </p>
                  {!permissionsLoading && canGenerateReports && (
                    <Button 
                      onClick={() => setIsGenerateModalOpen(true)}
                      className="bg-[#00A79D] hover:bg-[#00A79D]/90 text-white"
                    >
                      <Plus className="mr-2 h-4 w-4" />
                      Generate First Report
                    </Button>
                  )}
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                {filteredReports.map((report) => {
                  const stats = getStatsSummary(report.stats);
                  return (
                    <Card key={report.id} className="hover:shadow-lg transition-shadow">
                      <CardHeader>
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <CardTitle className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                              {report.auditTitle}
                            </CardTitle>
                            <CardDescription className="text-sm text-gray-500 dark:text-gray-400">
                              {report.auditNo} • {report.generatedBy}
                              {report.document?.title?.includes('Version') && (
                                <span className="ml-2 inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                                  {report.document.title.match(/Version (\d+)/)?.[1] || 'Updated'}
                                </span>
                              )}
                            </CardDescription>
                          </div>
                          {getStatusBadge(report.status)}
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        {/* Status Description */}
                        <div className="text-xs text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800 p-2 rounded">
                          {getStatusDescription(report.status)}
                        </div>

                        {/* Stats Summary */}
                        <div className="grid grid-cols-3 gap-2 text-center">
                          <div className="bg-green-50 dark:bg-green-900/20 p-2 rounded">
                            <div className="text-green-600 dark:text-green-400 font-semibold">
                              {stats.positives}
                            </div>
                            <div className="text-xs text-green-500 dark:text-green-300">
                              Positive ({stats.positivePercentage}%)
                            </div>
                          </div>
                          <div className="bg-blue-50 dark:bg-blue-900/20 p-2 rounded">
                            <div className="text-blue-600 dark:text-blue-400 font-semibold">
                              {stats.improvements}
                            </div>
                            <div className="text-xs text-blue-500 dark:text-blue-300">
                              Improvement ({stats.improvementPercentage}%)
                            </div>
                          </div>
                          <div className="bg-red-50 dark:bg-red-900/20 p-2 rounded">
                            <div className="text-red-600 dark:text-red-400 font-semibold">
                              {stats.nonConformities}
                            </div>
                            <div className="text-xs text-red-500 dark:text-red-300">
                              Non-Conformity ({stats.nonConformityPercentage}%)
                            </div>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleViewReport(report)}
                            className="flex-1"
                          >
                            <Eye className="mr-2 h-4 w-4" />
                            Manage
                          </Button>
                          {report.document?.currentVersion?.fileUrl && report.status === 'PUBLISHED' && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleDownloadReport(report)}
                            >
                              <Download className="h-4 w-4" />
                            </Button>
                          )}
                        </div>

                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          Generated: {new Date(report.generatedAt).toLocaleDateString()}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>

          <TabsContent value="analytics" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Reports</CardTitle>
                  <FileText className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{reports.length}</div>
                  <p className="text-xs text-muted-foreground">
                    Generated reports
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Published Reports</CardTitle>
                  <CheckCircle className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {reports.filter(r => r.status === 'PUBLISHED').length}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Available to all users
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Under Review</CardTitle>
                  <Clock className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {reports.filter(r => r.status === 'UNDER_REVIEW').length}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Awaiting MR approval
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Findings</CardTitle>
                  <BarChart3 className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {reports.reduce((sum, r) => sum + r.stats.totalFindings, 0)}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Across all reports
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Workflow Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ArrowRight className="h-5 w-5" />
                  Approval Workflow
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                  <div className="space-y-2">
                    <h4 className="font-semibold text-gray-900 dark:text-white">1. Generate Report</h4>
                    <p className="text-gray-600 dark:text-gray-400">
                      Team leaders generate comprehensive audit reports from existing audits.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <h4 className="font-semibold text-gray-900 dark:text-white">2. Submit for Approval</h4>
                    <p className="text-gray-600 dark:text-gray-400">
                      Team leaders submit reports to MR for review and approval.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <h4 className="font-semibold text-gray-900 dark:text-white">3. MR Review</h4>
                    <p className="text-gray-600 dark:text-gray-400">
                      MR reviews and either approves (publishes) or rejects the report.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Generate Report Modal */}
        <Dialog open={isGenerateModalOpen} onOpenChange={setIsGenerateModalOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Generate Audit Report</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">Select Audit Program</label>
                <Select value={selectedProgram} onValueChange={setSelectedProgram}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose audit program" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Programs</SelectItem>
                    {programs.map((program: any) => (
                      <SelectItem key={program.id} value={program.id}>
                        {program.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <label className="text-sm font-medium">Select Audit</label>
                <Select value={selectedAudit} onValueChange={setSelectedAudit}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose audit" />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredAudits.map((audit: any) => (
                      <SelectItem key={audit.id} value={audit.id}>
                        {audit.type.replace(/_/g, ' ')} - {audit.title} ({audit.auditNo})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg">
                <p className="text-sm text-blue-800 dark:text-blue-200">
                  <strong>Progressive Generation:</strong> You can generate multiple reports for the same audit as findings come in. Each new report will be versioned and show all scopes with pending findings clearly marked.
                </p>
              </div>
              <div className="bg-green-50 dark:bg-green-900/20 p-3 rounded-lg">
                <p className="text-sm text-green-800 dark:text-green-200">
                  <strong>Note:</strong> After generating the report, you'll be redirected to a full-page PDF viewer where you can preview and download the generated PDF.
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setIsGenerateModalOpen(false)}
                disabled={generatingReport}
              >
                Cancel
              </Button>
              <Button
                onClick={handleGenerateReport}
                disabled={!selectedAudit || generatingReport}
                className="bg-[#00A79D] hover:bg-[#00A79D]/90 text-white"
              >
                {generatingReport ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <FileText className="mr-2 h-4 w-4" />
                    Generate PDF Report
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>


    </div>
  );
} 