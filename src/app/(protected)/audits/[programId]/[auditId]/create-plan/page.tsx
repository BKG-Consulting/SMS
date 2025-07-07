"use client";

import { useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { AuditPlanWizard } from "@/components/AuditPlan/AuditPlanWizard";
import { toast } from "sonner";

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
  }, [isAuthenticated, auditId, programId, router]);

  const handleComplete = () => {
    toast.success('Audit plan created successfully!');
    router.push('/auditors');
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