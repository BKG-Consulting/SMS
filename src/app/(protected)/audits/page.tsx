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
import { ClipboardList, Plus, Calendar, BarChart3, RefreshCw, AlertCircle, ArrowLeft } from "lucide-react";
import { AuditProgramTable } from "./_components/AuditProgramTable";
import { AuditProgramFormModal } from "@/components/InstitutionManagement/AuditProgramFormModal";
import { useAuthStore } from "@/store/authStore";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Loader2 } from "lucide-react";
import { useAuditPrograms } from "@/hooks/useAuditPrograms";
import AuditAnalytics from "./_components/AuditAnalytics";
import { RequireNotSuperAdmin } from '@/components/RequireNotSuperAdmin';
import { hasDefaultRole } from "@/utils/roleUtils";

type PropsType = {
  searchParams: Promise<{
    selected_time_frame?: string;
  }>;
};

export default function AuditsPage({ searchParams }: PropsType) {
  const [selected_time_frame, setSelectedTimeFrame] = useState<string | undefined>();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [selectedProgramId, setSelectedProgramId] = useState<string>("");
  const [selectedAuditId, setSelectedAuditId] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  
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
      const newProgram = await createProgram(data);
      setIsCreateModalOpen(false);
      
      // Navigate to the new audit program for audit creation
      router.push(`/audits/${newProgram.id}`);
    } catch (error: any) {
      console.error('Error creating audit program:', error);
      // Error is already handled in the hook
    }
  };

  // Defensive: ensure programs is always an array
  const safePrograms = Array.isArray(programs) ? programs : [];
  // Get audits for selected program
  const audits = safePrograms.find((p: any) => p.id === selectedProgramId)?.audits || [];

  // Only show to auditors
  const isAuditor = user ? hasDefaultRole(user, 'AUDITOR') : false;
  const isMR = user ? hasDefaultRole(user, 'MR') : false;

  const handleSchedule = () => {
    if (selectedProgramId && selectedAuditId) {
      router.push(`/audits/${selectedProgramId}/${selectedAuditId}/planning-meeting`);
      setIsScheduleModalOpen(false);
    }
  };

  const handleRefresh = () => {
    setError(null);
    refresh();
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
              {isAuditor && (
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
              <Button 
                variant="outline" 
                size="sm"
                className="border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-[#00A79D]/30 hover:text-[#00A79D] dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:border-[#00A79D]/30 dark:hover:text-[#00A79D] transition-colors"
              >
                <BarChart3 className="mr-2 h-4 w-4" />
                Audit Reports
              </Button>
              {isMR && (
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
                        <option key={a.id} value={a.id}>#{a.auditNo} - {a.type.replace(/_/g, ' ')}</option>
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

        

          {/* Audit Program Creation Modal */}
          <AuditProgramFormModal
            isOpen={isCreateModalOpen}
            onClose={() => setIsCreateModalOpen(false)}
            onSubmit={handleCreateAuditProgram}
            loading={false} // Loading state is handled in the hook
          />
        </div>
      </div>
    </RequireNotSuperAdmin>
  );
}
