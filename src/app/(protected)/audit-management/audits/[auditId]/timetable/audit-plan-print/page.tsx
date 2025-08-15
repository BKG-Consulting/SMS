"use client";

import { useEffect } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { auditProgramService } from "@/api/auditProgramService";

export default function AuditPlanPrintRedirect() {
  const params = useParams();
  const search = useSearchParams();
  const router = useRouter();
  const auditId = Array.isArray(params.auditId) ? params.auditId[0] : (params.auditId as string);
  const planId = search.get("planId");

  useEffect(() => {
    async function run() {
      if (!auditId) return;
      const auditRes = await auditProgramService.getAuditById(auditId);
      const programId = auditRes.audit?.auditProgramId;
      if (programId) {
        const suffix = planId ? `?planId=${planId}` : "";
        router.replace(`/audits/${programId}/${auditId}/timetable/audit-plan-print${suffix}`);
      } else {
        router.back();
      }
    }
    run();
  }, [auditId, planId, router]);

  return null;
}

