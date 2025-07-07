"use client";

import { useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { AuditPlanWizard } from "@/components/AuditPlan/AuditPlanWizard";
import { toast } from "sonner";
import { getAuditPlansByAudit } from '@/api/auditService';

export default function CreateAuditPlanPage() {
  const router = useRouter();
  const params = useParams();
  const { accessToken, isAuthenticated } = useAuthStore();

  const auditId = Array.isArray(params.auditId) ? params.auditId[0] : (params.auditId ?? "");
  const programId = Array.isArray(params.programId) ? params.programId[0] : (params.programId ?? "");

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/sign-in');
      return;
    }

    if (!auditId || !programId) {
      toast.error('Invalid audit or program ID');
      router.push('/auditors');
      return;
    }

    // Check for existing plan
    async function checkExistingPlan() {
      try {
        const plansRes = await getAuditPlansByAudit(auditId, accessToken || "");
        const existingPlan = plansRes?.auditPlans?.[0];
        if (existingPlan) {
          toast.info('An audit plan already exists for this audit. Redirecting to timetable.');
          router.replace(`/audits/${programId}/${auditId}/timetable?planId=${existingPlan.id}`);
        }
      } catch (e) {
        // ignore, allow creation if error
      }
    }
    checkExistingPlan();
  }, [isAuthenticated, auditId, programId, router, accessToken]);

  const handleComplete = (plan: any) => {
    toast.success('Audit plan created successfully!');
    const planId = plan?.id || plan?.auditPlan?.id;
    if (planId) {
      router.push(`/audits/${programId}/${auditId}/timetable?planId=${planId}`);
    } else {
      router.push('/auditors');
    }
  };

  const handleCancel = () => {
    router.back();
  };

  if (!isAuthenticated || !auditId || !programId) {
    return null;
  }

  return (
    <AuditPlanWizard
      auditId={auditId}
      programId={programId}
      accessToken={accessToken || ""}
      onComplete={handleComplete}
      onCancel={handleCancel}
    />
  );
}