"use client";

import { useState, useEffect } from "react";
import { createTimeFrameExtractor } from "@/utils/timeframe-extractor";
import { Suspense } from "react";
import { MrOverviewCardsClient } from "./_components/MrOverviewCardsClient";
import { OverviewCardsSkeleton } from "./_components/overview-cards/skeleton";
import { Button } from "@/components/ui/button";
import { BrandedButton } from "@/components/ui/branded-button";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ClipboardList, Plus, Calendar, BarChart3, RefreshCw, AlertCircle, ArrowLeft, FileText, Download, Eye } from "lucide-react";
import { AuditProgramTable } from "./_components/AuditProgramTable";
import { useAuthStore } from "@/store/authStore";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Loader2 } from "lucide-react";
import { useAuditPrograms } from "@/hooks/useAuditPrograms";
import AuditAnalytics from "./_components/AuditAnalytics";
import { RequireNotSuperAdmin } from '@/components/RequireNotSuperAdmin';
import { hasDefaultRole, roleCheck } from "@/utils/roleUtils";
import { generateAuditReport, getAuditReportStats } from "@/api/auditReportService";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type PropsType = {
  searchParams: Promise<{
    selected_time_frame?: string;
  }>;
};

export default function AuditsPage({ searchParams }: PropsType) {
  const [selected_time_frame, setSelectedTimeFrame] = useState<string | undefined>();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isPlanModalOpen, setIsPlanModalOpen] = useState(false);
  const [selectedProgramId, setSelectedProgramId] = useState<string>("");
  const [selectedAuditId, setSelectedAuditId] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportStats, setReportStats] = useState<any>(null);
  const [existingReport, setExistingReport] = useState<any>(null);
  const [title, setTitle] = useState("");
  const [objectives, setObjectives] = useState("");
  
  const { user } = useAuthStore();
  const router = useRouter();
  const { 
    programs, 
    loading: programsLoading, 
    error: programsError, 
    createProgram, 
    refresh 
  } = useAuditPrograms();

  // Extract time frame from search params
  useEffect(() => {
    searchParams.then(params => {
      setSelectedTimeFrame(params.selected_time_frame);
    });
  }, [searchParams]);

  const extractTimeFrame = createTimeFrameExtractor(selected_time_frame);

  const handleCreateAuditProgram = async (data: { title: string; objectives: string }) => {
    try {
      // Show loading toast
      const loadingToastId = toast.loading('Creating audit program...', {
        description: 'Please wait while we set up your program'
      });

      const newProgram = await createProgram(data);
      
      // Dismiss loading toast and show success
      toast.dismiss(loadingToastId);
      toast.success('Audit Program Created Successfully!', {
        description: 'Redirecting to program details to add audits...',
        duration: 4000
      });

      setIsCreateModalOpen(false);
      
      // Navigate to the new audit program for audit creation
      setTimeout(() => {
        router.push(`/audits/${newProgram.id}`);
      }, 1000);
    } catch (error: any) {
      console.error('Error creating audit program:', error);
      
      // Show specific error message based on backend response
      let errorMessage = 'Failed to create audit program';
      let errorDescription = 'Please check your input and try again';
      
      if (error.message) {
        if (error.message.includes('title')) {
          errorMessage = 'Invalid program title';
          errorDescription = 'Please provide a valid title (5-100 characters)';
        } else if (error.message.includes('objectives')) {
          errorMessage = 'Invalid program objectives';
          errorDescription = 'Please provide detailed objectives (20-1000 characters)';
        } else if (error.message.includes('tenant')) {
          errorMessage = 'Organization context error';
          errorDescription = 'Please refresh the page and try again';
        } else {
          errorMessage = error.message;
        }
      }
      
      toast.error(errorMessage, {
        description: errorDescription,
        duration: 6000
      });
    }
  };

  // Defensive: ensure programs is always an array
  const safePrograms = Array.isArray(programs) ? programs : [];
  // Get audits for selected program
  const selectedProgram = safePrograms.find((p: any) => p.id === selectedProgramId);
  const audits = selectedProgram?.audits || [];
  const auditsLoading = programsLoading || (selectedProgramId && !selectedProgram);

  // Only show to auditors, HOD auditors, and MR
  const isAuditor = user ? hasDefaultRole(user, 'AUDITOR') : false;
  const isHodAuditor = user ? hasDefaultRole(user, 'HOD AUDITOR') : false;
  const isMR = user ? hasDefaultRole(user, 'MR') : false;
  
  // Alternative role check using roleCheck function
  const isHodAuditorAlt = user ? roleCheck(user, 'HOD AUDITOR') : false;
  const canGenerateReports = isAuditor || isHodAuditor || isMR;

  // More robust MR check that handles different user object structures
  const isMRRobust = user ? (
    // Check defaultRole first
    (user.defaultRole?.name?.trim().toUpperCase() === 'MR') ||
    // Check userRoles array
    (Array.isArray(user.userRoles) && user.userRoles.some((r: any) => 
      (r.name || r.role?.name)?.trim().toUpperCase() === 'MR'
    )) ||
    // Check roles array
    (Array.isArray(user.roles) && user.roles.some((r: any) => 
      (typeof r === 'string' ? r : r.name)?.trim().toUpperCase() === 'MR'
    )) ||
    // Check primaryRole
    (user.primaryRole?.name?.trim().toUpperCase() === 'MR')
  ) : false;

  // Debug logging for role checks
  console.log('[AuditsPage] Debug - user:', user);
  console.log('[AuditsPage] Debug - user.defaultRole:', user?.defaultRole);
  console.log('[AuditsPage] Debug - isAuditor:', isAuditor);
  console.log('[AuditsPage] Debug - isHodAuditor:', isHodAuditor);
  console.log('[AuditsPage] Debug - isHodAuditorAlt:', isHodAuditorAlt);
  console.log('[AuditsPage] Debug - isMR:', isMR);
  console.log('[AuditsPage] Debug - isMRRobust:', isMRRobust);
  console.log('[AuditsPage] Debug - canGenerateReports:', canGenerateReports);

  // Helper function to check if current user is team leader for a specific audit
  const isTeamLeaderForAudit = (auditId: string) => {
    if (!user?.id || !auditId) return false;
    const selectedAudit = audits.find((a: any) => a.id === auditId);
    if (!selectedAudit) {
      console.warn('[isTeamLeaderForAudit] Audit not found for auditId:', auditId, 'in audits:', audits.map((a: any) => a.id));
      return false;
    }
    if (!selectedAudit?.teamMembers) {
      console.warn('[isTeamLeaderForAudit] No teamMembers for audit:', selectedAudit);
      return false;
    }
    const isLeader = selectedAudit.teamMembers.some((member: any) => 
      member.user?.id === user.id && member.role === 'TEAM_LEADER'
    );
    console.log('[isTeamLeaderForAudit] user:', user.id, 'audit:', auditId, 'isLeader:', isLeader);
    return isLeader;
  };

  // Check if current user can generate report for selected audit
  const canGenerateReportForSelectedAudit = selectedAuditId ? isTeamLeaderForAudit(selectedAuditId) : false;

  const handleSchedule = () => {
    if (selectedProgramId && selectedAuditId) {
      // Navigate to the meetings page with context for creating a planning meeting
      router.push(`/audit-management/meetings?create=PLANNING&programId=${selectedProgramId}&auditId=${selectedAuditId}`);
      setIsScheduleModalOpen(false);
    }
  };

  const handleRefresh = () => {
    setError(null);
    refresh();
  };

  const handleReportModalOpen = () => {
    setIsReportModalOpen(true);
    setSelectedProgramId("");
    setSelectedAuditId("");
    setReportStats(null);
    setExistingReport(null);
  };

  const handleAuditSelection = async (auditId: string) => {
    if (!auditId) {
      setReportStats(null);
      setExistingReport(null);
      return;
    }
    
    // Check if user is team leader for this audit
    if (!isTeamLeaderForAudit(auditId)) {
      toast.error("Only team leaders can generate reports for this audit.");
      setReportStats(null);
      setExistingReport(null);
      return;
    }
    
    const { accessToken } = useAuthStore.getState();
    if (!accessToken) {
      toast.error("You are not authenticated. Please log in again.");
      setReportStats(null);
      setExistingReport(null);
      return;
    }
    try {
      setReportLoading(true);
      // Get audit report stats
      const statsResponse = await getAuditReportStats(auditId, accessToken);
      setReportStats(statsResponse.stats);
      // Try to generate report (this will return existing report if it exists)
      try {
        const reportResponse = await generateAuditReport(auditId, accessToken);
        if (reportResponse.document) {
          setExistingReport(reportResponse.document);
          if (reportResponse.message && reportResponse.message.toLowerCase().includes('already exists')) {
            toast.info('A report for this audit already exists and is ready for viewing.');
          } else {
            toast.success('Audit report generated successfully!');
          }
        }
      } catch (error: any) {
        console.log('No existing report found, will generate new one');
        setExistingReport(null);
      }
    } catch (error: any) {
      console.error('Error fetching audit data:', error);
      toast.error('Failed to load audit data');
      setReportStats(null);
      setExistingReport(null);
    } finally {
      setReportLoading(false);
    }
  };

  const handleGenerateReport = async () => {
    if (!selectedAuditId) return;
    
    // Check if user is team leader for this audit
    if (!isTeamLeaderForAudit(selectedAuditId)) {
      toast.error("Only team leaders can generate reports for this audit.");
      return;
    }
    
    const { accessToken } = useAuthStore.getState();
    if (!accessToken) {
      toast.error("You are not authenticated. Please log in again.");
      return;
    }
    try {
      setReportLoading(true);
      const response = await generateAuditReport(selectedAuditId, accessToken);
      if (response.document) {
        setExistingReport(response.document);
        toast.success(response.message || 'Audit report generated successfully');
      }
    } catch (error: any) {
      console.error('Error generating audit report:', error);
      toast.error(error.message || 'Failed to generate audit report');
    } finally {
      setReportLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      'DRAFT': { variant: 'secondary', text: 'Draft' },
      'UNDER_REVIEW': { variant: 'default', text: 'Under Review' },
      'APPROVED': { variant: 'default', text: 'Approved' },
      'REJECTED': { variant: 'destructive', text: 'Rejected' },
      'OBSOLETE': { variant: 'secondary', text: 'Obsolete' },
      'PUBLISHED': { variant: 'default', text: 'Published' }
    };
    
    const config = statusConfig[status as keyof typeof statusConfig] || { variant: 'secondary', text: status };
    return <Badge variant={config.variant as any}>{config.text}</Badge>;
  };

  return (
    <RequireNotSuperAdmin>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
        <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <PageHeader
            title="Audit Programs"
            description="Manage your audit programs, schedule planning meetings, and track audit progress"
            includeTenantName={false}
          >
            <div className="flex gap-3">
              {(isAuditor || isHodAuditor || isHodAuditorAlt) && (
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setIsScheduleModalOpen(true)}
                  className="border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-[#EF8201]/30 hover:text-[#EF8201] dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:border-[#EF8201]/30 dark:hover:text-[#EF8201] transition-colors"
                >
                  <Calendar className="mr-2 h-4 w-4" />
                  Audit Plan Meeting
                </Button>
              )}
              {(canGenerateReports || isHodAuditorAlt) && (
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={handleReportModalOpen}
                  className="border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-[#00A79D]/30 hover:text-[#00A79D] dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:border-[#00A79D]/30 dark:hover:text-[#00A79D] transition-colors"
                >
                  <BarChart3 className="mr-2 h-4 w-4" />
                  Audit Reports
                </Button>
              )}
              {(canGenerateReports || isHodAuditorAlt) && (
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setIsPlanModalOpen(true)}
                  className="border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-[#0EA5E9]/30 hover:text-[#0EA5E9] dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:border-[#0EA5E9]/30 dark:hover:text-[#0EA5E9] transition-colors"
                >
                  <ClipboardList className="mr-2 h-4 w-4" />
                  Audit Plan
                </Button>
              )}
              {isMRRobust && (
                <BrandedButton 
                  size="sm"
                  onClick={() => setIsCreateModalOpen(true)}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  New Audit Program
                </BrandedButton>
              )}
            </div>
          </PageHeader>

          {/* Audit Report Modal */}
          <Dialog open={isReportModalOpen} onOpenChange={setIsReportModalOpen}>
            <DialogContent className="max-w-4xl border border-slate-200/60 shadow-lg bg-white/95 dark:bg-slate-800/95 backdrop-blur-sm rounded-xl">
              <DialogHeader className="pb-4 border-b border-slate-200/60">
                <DialogTitle className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Audit Report Generation
                </DialogTitle>
              </DialogHeader>
              
              {programsLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 border-2 border-slate-300 border-t-[#00A79D] rounded-full animate-spin" />
                    <span className="text-slate-600 dark:text-slate-400">Loading programs...</span>
                  </div>
                </div>
              ) : programsError ? (
                <div className="text-red-500 py-8 text-center">{programsError}</div>
              ) : (
                <div className="space-y-6">
                  {/* Selection Section */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-slate-500 dark:text-slate-500 uppercase tracking-wide font-medium mb-2">
                        Select Audit Program
                      </label>
                      <select
                        className="w-full border border-slate-200 rounded-lg p-3 bg-white dark:bg-slate-700 dark:border-slate-600 text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-[#00A79D]/30 focus:border-[#00A79D]/50 transition-colors"
                        value={selectedProgramId}
                        onChange={e => {
                          setSelectedProgramId(e.target.value);
                          setSelectedAuditId("");
                          setReportStats(null);
                          setExistingReport(null);
                        }}
                      >
                        <option value="">-- Select Program --</option>
                        {safePrograms.map((p: any) => (
                          <option key={p.id} value={p.id}>{p.title}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-slate-500 dark:text-slate-500 uppercase tracking-wide font-medium mb-2">
                        Select Audit
                      </label>
                      <select
                        className="w-full border border-slate-200 rounded-lg p-3 bg-white dark:bg-slate-700 dark:border-slate-600 text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-[#00A79D]/30 focus:border-[#00A79D]/50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        value={selectedAuditId ? String(selectedAuditId) : ""}
                        onChange={e => {
                          setSelectedAuditId(e.target.value);
                          handleAuditSelection(e.target.value);
                        }}
                        disabled={!selectedProgramId || auditsLoading ? true : false}
                      >
                        <option value="">-- Select Audit --</option>
                        {audits.map((a: any) => {
                          const isTeamLeader = isTeamLeaderForAudit(a.id);
                          return (
                            <option key={a.id} value={a.id}>
                              #{a.auditNo} - {a.type?.replace(/_/g, ' ') || 'Unknown Type'}
                              {isTeamLeader ? ' (You are Team Leader)' : ''}
                            </option>
                          );
                        })}
                      </select>
                      {auditsLoading && (
                        <div className="text-xs text-blue-600 mt-2">Loading audits for selected program...</div>
                      )}
                    </div>
                  </div>

                  {/* Team Leader Requirement Message */}
                  {selectedAuditId && !canGenerateReportForSelectedAudit && (
                    <div className="p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg">
                      <div className="flex items-center gap-2">
                        <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                        <p className="text-sm text-amber-700 dark:text-amber-300">
                          Only team leaders can generate reports for this audit. Please contact your team leader to generate the report.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Report Statistics */}
                  {reportStats && (
                    <Card className="border border-slate-200/60 shadow-sm bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-xl">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-base font-semibold text-slate-900 dark:text-white">
                          Audit Findings Summary
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          <div className="text-center">
                            <div className="text-2xl font-bold text-slate-900 dark:text-white">{reportStats.totalFindings}</div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wide">Total Findings</div>
                          </div>
                          <div className="text-center">
                            <div className="text-2xl font-bold text-green-600">{reportStats.byCategory.positives}</div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wide">Positives</div>
                          </div>
                          <div className="text-center">
                            <div className="text-2xl font-bold text-blue-600">{reportStats.byCategory.improvements}</div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wide">Improvements</div>
                          </div>
                          <div className="text-center">
                            <div className="text-2xl font-bold text-red-600">{reportStats.byCategory.nonConformities}</div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wide">Non-Conformities</div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Existing Report */}
                  {existingReport && (
                    <Card className="border border-slate-200/60 shadow-sm bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-xl">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-base font-semibold text-slate-900 dark:text-white flex items-center justify-between">
                          <span>Existing Report</span>
                          {getStatusBadge(existingReport.status)}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div>
                          <h4 className="font-medium text-slate-900 dark:text-white">{existingReport.title}</h4>
                          <p className="text-sm text-slate-600 dark:text-slate-400">{existingReport.description}</p>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => router.push(`/documents/${existingReport.id}`)}
                            className="border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                          >
                            <Eye className="mr-2 h-4 w-4" />
                            View Report
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              const link = document.createElement('a');
                              link.href = existingReport.currentVersion?.fileUrl;
                              link.download = `${existingReport.title}.pdf`;
                              link.click();
                            }}
                            className="border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                          >
                            <Download className="mr-2 h-4 w-4" />
                            Download
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Loading State */}
                  {reportLoading && (
                    <div className="flex items-center justify-center py-4">
                      <div className="flex items-center space-x-2">
                        <div className="w-4 h-4 border-2 border-slate-300 border-t-[#00A79D] rounded-full animate-spin" />
                        <span className="text-slate-600 dark:text-slate-400">
                          {existingReport ? 'Updating report...' : 'Generating report...'}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}
              
              <DialogFooter className="pt-4 border-t border-slate-200/60">
                <DialogClose asChild>
                  <Button 
                    variant="outline"
                    className="border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    Close
                  </Button>
                </DialogClose>
                {selectedAuditId && !existingReport && (
                  <Button
                    onClick={handleGenerateReport}
                    disabled={reportLoading || !canGenerateReportForSelectedAudit || !selectedAuditId || !audits.find((a: any) => a.id === selectedAuditId)}
                    className="bg-[#00A79D] hover:bg-[#00A79D]/90 text-white border-0 shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {reportLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Generating...
                      </>
                    ) : !selectedAuditId || !audits.find((a: any) => a.id === selectedAuditId) ? (
                      <>
                        <FileText className="mr-2 h-4 w-4" />
                        Select a valid audit
                      </>
                    ) : !canGenerateReportForSelectedAudit ? (
                      <>
                        <FileText className="mr-2 h-4 w-4" />
                        Team Leader Only
                      </>
                    ) : (
                      <>
                        <FileText className="mr-2 h-4 w-4" />
                        Generate Report
                      </>
                    )}
                  </Button>
                )}
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Schedule Audit Modal */}
          <Dialog open={isScheduleModalOpen} onOpenChange={setIsScheduleModalOpen}>
            <DialogContent className="max-w-md border border-slate-200/60 shadow-lg bg-white/95 dark:bg-slate-800/95 backdrop-blur-sm rounded-xl">
              <DialogHeader className="pb-4 border-b border-slate-200/60">
                <DialogTitle className="text-lg font-semibold text-slate-900 dark:text-white">
                  Schedule Audit Planning Meeting
                </DialogTitle>
              </DialogHeader>
              {programsLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 border-2 border-slate-300 border-t-[#00A79D] rounded-full animate-spin" />
                    <span className="text-slate-600 dark:text-slate-400">Loading programs...</span>
                  </div>
                </div>
              ) : programsError ? (
                <div className="text-red-500 py-8 text-center">{programsError}</div>
              ) : (
                <>
                  <div className="mb-4">
                    <label className="block text-xs text-slate-500 dark:text-slate-500 uppercase tracking-wide font-medium mb-2">
                      Select Audit Program
                    </label>
                    <select
                      className="w-full border border-slate-200 rounded-lg p-3 bg-white dark:bg-slate-700 dark:border-slate-600 text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-[#00A79D]/30 focus:border-[#00A79D]/50 transition-colors"
                      value={selectedProgramId}
                      onChange={e => {
                        setSelectedProgramId(e.target.value);
                        setSelectedAuditId("");
                      }}
                    >
                      <option value="">-- Select Program --</option>
                      {safePrograms.map((p: any) => (
                        <option key={p.id} value={p.id}>{p.title}</option>
                      ))}
                    </select>
                  </div>
                  <div className="mb-4">
                    <label className="block text-xs text-slate-500 dark:text-slate-500 uppercase tracking-wide font-medium mb-2">
                      Select Audit
                    </label>
                    <select
                      className="w-full border border-slate-200 rounded-lg p-3 bg-white dark:bg-slate-700 dark:border-slate-600 text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-[#00A79D]/30 focus:border-[#00A79D]/50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      value={selectedAuditId}
                      onChange={e => setSelectedAuditId(e.target.value)}
                      disabled={!selectedProgramId}
                    >
                      <option value="">-- Select Audit --</option>
                      {audits.map((a: any) => (
                        <option key={a.id} value={a.id}>#{a.auditNo} - {a.type?.replace(/_/g, ' ') || 'Unknown Type'}</option>
                      ))}
                    </select>
                  </div>
                </>
              )}
              <DialogFooter className="pt-4 border-t border-slate-200/60">
                <DialogClose asChild>
                  <Button 
                    variant="outline"
                    className="border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    Cancel
                  </Button>
                </DialogClose>
                <Button
                  onClick={handleSchedule}
                  disabled={!selectedProgramId || !selectedAuditId}
                  className="bg-[#EF8201] hover:bg-[#EF8201]/90 text-white border-0 shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Go to Audit Plan Meeting
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Audit Overview Cards */}
          <div className="mb-8">
            <Suspense fallback={<OverviewCardsSkeleton />}>
              <MrOverviewCardsClient />
            </Suspense>
          </div>
          {/* Audit Programs Table */}
          <div className="mb-8">
            {programsError && (
              <Card className="mb-6 border-red-200/60 bg-red-50/80 dark:bg-red-950/30 dark:border-red-800/60 shadow-sm rounded-xl overflow-hidden">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-red-100 dark:bg-red-900/50 rounded-lg">
                        <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400" />
                      </div>
                      <div>
                        <p className="text-red-700 dark:text-red-400 font-medium">Failed to load audit programs</p>
                        <p className="text-red-600 dark:text-red-500 text-sm">Please try refreshing the data</p>
                      </div>
                    </div>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={handleRefresh}
                      className="border-red-300 text-red-600 hover:bg-red-50 dark:border-red-700 dark:text-red-400 dark:hover:bg-red-950/50 transition-colors"
                    >
                      <RefreshCw className="mr-2 h-4 w-4" />
                      Retry
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
            
            <AuditProgramTable />
          </div>

            {/* Audit Analytics */}
            <Suspense fallback={
            <div className="mt-8">
              <Card className="border border-slate-200/60 shadow-sm bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-xl overflow-hidden">
                <CardContent className="pt-6">
                  <div className="h-64 flex items-center justify-center">
                    <div className="flex items-center space-x-2">
                      <div className="w-6 h-6 border-2 border-slate-300 border-t-[#00A79D] dark:border-slate-600 dark:border-t-[#00A79D] rounded-full animate-spin" />
                      <span className="text-slate-600 dark:text-slate-400">Loading analytics...</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          }>
            <AuditAnalytics />
          </Suspense>

          

        

          {/* Audit Program Creation Modal */}
          <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
            <DialogContent className="max-w-md border border-slate-200/60 shadow-lg bg-white/95 dark:bg-slate-800/95 backdrop-blur-sm rounded-xl">
              <DialogHeader className="pb-4 border-b border-slate-200/60">
                <DialogTitle className="text-lg font-semibold text-slate-900 dark:text-white">
                  Create New Audit Program
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="title" className="block text-xs text-slate-500 dark:text-slate-500 uppercase tracking-wide font-medium mb-2">
                    Program Title
                  </Label>
                  <Input
                    id="title"
                    placeholder="e.g., Annual Financial Audit"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-3 bg-white dark:bg-slate-700 dark:border-slate-600 text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-[#0EA5E9]/30 focus:border-[#0EA5E9]/50 transition-colors"
                  />
                </div>
                <div>
                  <Label htmlFor="objectives" className="block text-xs text-slate-500 dark:text-slate-500 uppercase tracking-wide font-medium mb-2">
                    Program Objectives
                  </Label>
                  <Textarea
                    id="objectives"
                    placeholder="e.g., To assess the accuracy, completeness, and fairness of the financial statements for the fiscal year ending December 31, 2023."
                    value={objectives}
                    onChange={(e) => setObjectives(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-3 bg-white dark:bg-slate-700 dark:border-slate-600 text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-[#0EA5E9]/30 focus:border-[#0EA5E9]/50 transition-colors"
                  />
                </div>
              </div>
              <DialogFooter className="pt-4 border-t border-slate-200/60">
                <DialogClose asChild>
                  <Button 
                    variant="outline"
                    className="border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    Cancel
                  </Button>
                </DialogClose>
                <Button
                  onClick={() => {
                    if (title && objectives) {
                      handleCreateAuditProgram({ title, objectives });
                      setIsCreateModalOpen(false);
                    } else {
                      toast.error("Please fill in both title and objectives.");
                    }
                  }}
                  disabled={!title || !objectives}
                  className="bg-[#0EA5E9] hover:bg-[#0EA5E9]/90 text-white border-0 shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Create Program
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Audit Plan Modal */}
          <Dialog open={isPlanModalOpen} onOpenChange={setIsPlanModalOpen}>
            <DialogContent className="max-w-4xl border border-slate-200/60 shadow-lg bg-white/95 dark:bg-slate-800/95 backdrop-blur-sm rounded-xl">
              <DialogHeader className="pb-4 border-b border-slate-200/60">
                <DialogTitle className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <ClipboardList className="h-5 w-5" />
                  Audit Plan
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-6">
                {/* Selection Section */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-slate-500 dark:text-slate-500 uppercase tracking-wide font-medium mb-2">
                      Select Audit Program
                    </label>
                    <select
                      className="w-full border border-slate-200 rounded-lg p-3 bg-white dark:bg-slate-700 dark:border-slate-600 text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-[#0EA5E9]/30 focus:border-[#0EA5E9]/50 transition-colors"
                      value={selectedProgramId}
                      onChange={e => {
                        setSelectedProgramId(e.target.value);
                        setSelectedAuditId("");
                      }}
                    >
                      <option value="">-- Select Program --</option>
                      {safePrograms.map((p: any) => (
                        <option key={p.id} value={p.id}>{p.title}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 dark:text-slate-500 uppercase tracking-wide font-medium mb-2">
                      Select Audit
                    </label>
                    <select
                      className="w-full border border-slate-200 rounded-lg p-3 bg-white dark:bg-slate-700 dark:border-slate-600 text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-[#0EA5E9]/30 focus:border-[#0EA5E9]/50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      value={selectedAuditId ? String(selectedAuditId) : ""}
                      onChange={e => setSelectedAuditId(e.target.value)}
                      disabled={(!selectedProgramId || auditsLoading) ? true : false}
                    >
                      <option value="">-- Select Audit --</option>
                      {audits.map((a: any) => {
                        const isTeamLeader = isTeamLeaderForAudit(a.id);
                        return (
                          <option key={a.id} value={a.id}>
                            #{a.auditNo} - {a.type?.replace(/_/g, ' ') || 'Unknown Type'}
                            {isTeamLeader ? ' (You are Team Leader)' : ''}
                          </option>
                        );
                      })}
                    </select>
                    {auditsLoading && (
                      <div className="text-xs text-blue-600 mt-2">Loading audits for selected program...</div>
                    )}
                  </div>
                </div>
                {/* Team Leader Requirement Message */}
                {selectedAuditId && !canGenerateReportForSelectedAudit && (
                  <div className="p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                      <p className="text-sm text-amber-700 dark:text-amber-300">
                        Only team leaders can create an audit plan for this audit. Please contact your team leader.
                      </p>
                    </div>
                  </div>
                )}
              </div>
              <DialogFooter className="pt-4 border-t border-slate-200/60">
                <DialogClose asChild>
                  <Button 
                    variant="outline"
                    className="border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    Close
                  </Button>
                </DialogClose>
                <Button
                  onClick={() => {
                    if (selectedProgramId && selectedAuditId && canGenerateReportForSelectedAudit) {
                      // Navigate to the meetings page with context for creating a planning meeting
                      router.push(`/audit-management/meetings?create=PLANNING&programId=${selectedProgramId}&auditId=${selectedAuditId}`);
                      setIsPlanModalOpen(false);
                    }
                  }}
                  disabled={!selectedProgramId || !selectedAuditId || !canGenerateReportForSelectedAudit}
                  className="bg-[#0EA5E9] hover:bg-[#0EA5E9]/90 text-white border-0 shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Go to Audit Plan
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </RequireNotSuperAdmin>
  );
}