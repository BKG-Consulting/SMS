"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { AuditPlanWizard } from "@/components/AuditPlan/AuditPlanWizard";
import { toast } from "sonner";
import { getAuditPlansByAudit } from '@/api/auditService';
import { useAuditPrograms } from "@/hooks/useAuditPrograms";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function CreateAuditPlanPage() {
  const router = useRouter();
  const { accessToken, isAuthenticated } = useAuthStore();
  const { programs, loading: programsLoading } = useAuditPrograms();
  const [selectedProgramId, setSelectedProgramId] = useState<string>("");
  const [selectedAuditId, setSelectedAuditId] = useState<string>("");
  const [checkingPlan, setCheckingPlan] = useState(false);

  // Reset audit selection if program changes
  useEffect(() => {
    setSelectedAuditId("");
  }, [selectedProgramId]);

  // Check for existing plan when audit is selected
  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/sign-in');
      return;
    }
    if (!selectedAuditId) return;
    setCheckingPlan(true);
    async function checkExistingPlan() {
      try {
        const plansRes = await getAuditPlansByAudit(selectedAuditId, accessToken || "");
        const existingPlan = plansRes?.auditPlans?.[0];
        if (existingPlan) {
          toast.info('An audit plan already exists for this audit. Redirecting to timetable.');
          router.replace(`/audits/${selectedProgramId}/${selectedAuditId}/timetable?planId=${existingPlan.id}`);
        }
      } catch (e) {
        // ignore, allow creation if error
      } finally {
        setCheckingPlan(false);
      }
    }
    checkExistingPlan();
  }, [isAuthenticated, selectedAuditId, selectedProgramId, router, accessToken]);

  const handleComplete = (plan: any) => {
    toast.success('Audit plan created successfully!');
    const planId = plan?.id || plan?.auditPlan?.id;
    if (planId) {
      router.push(`/audits/${selectedProgramId}/${selectedAuditId}/timetable?planId=${planId}`);
    } else {
      router.push('/auditors');
    }
  };

  const handleCancel = () => {
    router.back();
  };

  if (!isAuthenticated) return null;

  // Minimal, focused selection UI
  if (!selectedProgramId || !selectedAuditId) {
    return (
      <form>
        <div>
          <label htmlFor="program">Audit Program</label>
          <Select value={selectedProgramId} onValueChange={setSelectedProgramId} disabled={programsLoading}>
            <SelectTrigger>
              <SelectValue placeholder={programsLoading ? "Loading..." : "Select Program"} />
            </SelectTrigger>
            <SelectContent>
              {(programs || []).map((p: any) => (
                <SelectItem key={p.id} value={p.id}>{p.title}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {selectedProgramId && (
          <div>
            <label htmlFor="audit">Audit</label>
            <Select value={selectedAuditId} onValueChange={setSelectedAuditId} disabled={programsLoading}>
              <SelectTrigger>
                <SelectValue placeholder="Select Audit" />
              </SelectTrigger>
              <SelectContent>
                {(programs.find((p: any) => p.id === selectedProgramId)?.audits || []).map((a: any) => (
                  <SelectItem key={a.id} value={a.id}>#{a.auditNo} - {a.type}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        {checkingPlan && (
          <div>
            Checking for existing plan...
          </div>
        )}
      </form>
    );
  }

  // Render the plan wizard once both are selected
  return (
    <AuditPlanWizard
      auditId={selectedAuditId}
      programId={selectedProgramId}
      accessToken={accessToken || ""}
      onComplete={handleComplete}
      onCancel={handleCancel}
    />
  );
}