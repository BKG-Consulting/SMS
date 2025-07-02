"use client";

import { useState, useEffect } from "react";
import { createTimeFrameExtractor } from "@/utils/timeframe-extractor";
import { Suspense } from "react";
import { MrOverviewCardsClient } from "./_components/MrOverviewCardsClient";
import { OverviewCardsSkeleton } from "./_components/overview-cards/skeleton";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ClipboardList, Plus, Calendar, BarChart3 } from "lucide-react";
import { AuditProgramTable } from "./_components/AuditProgramTable";
import { AuditProgramFormModal } from "@/components/InstitutionManagement/AuditProgramFormModal";
import { auditProgramService, CreateAuditProgramData } from "@/api/auditProgramService";
import { useAuthStore } from "@/store/authStore";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Select } from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import { useAuditStore } from "@/store/auditStore";

type PropsType = {
  searchParams: Promise<{
    selected_time_frame?: string;
  }>;
};

export default function AuditsPage({ searchParams }: PropsType) {
  const [selected_time_frame, setSelectedTimeFrame] = useState<string | undefined>();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const { user } = useAuthStore();
  const router = useRouter();
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [selectedProgramId, setSelectedProgramId] = useState<string>("");
  const [selectedAuditId, setSelectedAuditId] = useState<string>("");
  const [loadingPrograms, setLoadingPrograms] = useState(false);
  const [loadingAudits, setLoadingAudits] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { setProgram, addProgram, programs } = useAuditStore();

  // Extract time frame from search params
  useEffect(() => {
    searchParams.then(params => {
      setSelectedTimeFrame(params.selected_time_frame);
    });
  }, [searchParams]);

  const extractTimeFrame = createTimeFrameExtractor(selected_time_frame);

  const handleCreateAuditProgram = async (data: CreateAuditProgramData) => {
    if (!user?.tenantId) {
      toast.error("User context not available");
      return;
    }

    try {
      setIsCreating(true);
      const response = await auditProgramService.createAuditProgram(data);
      toast.success("Audit program created successfully!");
      setIsCreateModalOpen(false);
      // Set the program in Zustand store to avoid redundant fetch
      setProgram(response.auditProgram);
      addProgram(response.auditProgram); // Add to global list for table
      // Navigate to the new audit program for audit creation
      router.push(`/audits/${response.auditProgram.id}`);
    } catch (error: any) {
      console.error('Error creating audit program:', error);
      toast.error(error.response?.data?.message || "Failed to create audit program");
    } finally {
      setIsCreating(false);
    }
  };

  // Fetch programs with audits when modal opens
  useEffect(() => {
    if (!isScheduleModalOpen) return;
    setLoadingPrograms(true);
    setError(null);
    auditProgramService.getAuditPrograms({ includeAudits: true })
      .catch(e => setError(e.message || "Failed to load programs"))
      .finally(() => setLoadingPrograms(false));
  }, [isScheduleModalOpen]);

  // Get audits for selected program from global store
  const audits = programs.find((p: any) => p.id === selectedProgramId)?.audits || [];

  // Only show to auditors
  const isAuditor = user?.roles?.some((role: any) => role.name === 'AUDITOR');

  const handleSchedule = () => {
    if (selectedProgramId && selectedAuditId) {
      router.push(`/audits/${selectedProgramId}/${selectedAuditId}/planning-meeting`);
      setIsScheduleModalOpen(false);
    }
  };

  return (
    <>
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              Audit Management
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mt-2">
              Create and manage audit programs and conduct audits
            </p>
          </div>
          <div className="flex gap-3">
            {isAuditor && (
              <Button variant="outline" size="sm" onClick={() => setIsScheduleModalOpen(true)}>
                <Calendar className="mr-2 h-4 w-4" />
                Audit Plan Meeting
              </Button>
            )}
            <Button variant="outline" size="sm">
              <BarChart3 className="mr-2 h-4 w-4" />
              Audit Reports
            </Button>
            {user?.roles?.some((role: any) => role.name === 'MR') && (
              <Button 
                size="sm"
                onClick={() => setIsCreateModalOpen(true)}
              >
                <Plus className="mr-2 h-4 w-4" />
                New Audit Program
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Schedule Audit Modal */}
      <Dialog open={isScheduleModalOpen} onOpenChange={setIsScheduleModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Schedule Audit Planning Meeting</DialogTitle>
          </DialogHeader>
          {loadingPrograms ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin mr-2" /> Loading programs...
            </div>
          ) : error ? (
            <div className="text-red-500 py-8">{error}</div>
          ) : (
            <>
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Select Audit Program</label>
                <select
                  className="w-full border rounded p-2"
                  value={selectedProgramId}
                  onChange={e => {
                    setSelectedProgramId(e.target.value);
                    setSelectedAuditId("");
                  }}
                >
                  <option value="">-- Select Program --</option>
                  {programs.map((p: any) => (
                    <option key={p.id} value={p.id}>{p.title}</option>
                  ))}
                </select>
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Select Audit</label>
                <select
                  className="w-full border rounded p-2"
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
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
            <Button
              onClick={handleSchedule}
              disabled={!selectedProgramId || !selectedAuditId}
              className="bg-blue-600 hover:bg-blue-700"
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
        <AuditProgramTable />
      </div>

      {/* Audit Analytics Charts - Placeholder */}
      <div className="mt-4 grid grid-cols-12 gap-4 md:mt-6 md:gap-6 2xl:mt-9 2xl:gap-7.5">
        <div className="col-span-12">
          <Card>
            <CardHeader>
              <CardTitle>Audit Analytics</CardTitle>
              <CardDescription>
                Audit-specific charts and analytics will be displayed here
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-64 flex items-center justify-center text-gray-500">
                Audit charts coming soon...
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Audit Program Creation Modal */}
      <AuditProgramFormModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={handleCreateAuditProgram}
        loading={isCreating}
      />
    </>
  );
}
