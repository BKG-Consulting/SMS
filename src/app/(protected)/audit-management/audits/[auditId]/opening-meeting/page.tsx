"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { auditProgramService } from "@/api/auditProgramService";

export default function OpeningMeetingRedirect() {
  const params = useParams();
  const router = useRouter();
  const auditId = Array.isArray(params.auditId) ? params.auditId[0] : (params.auditId as string);

  useEffect(() => {
    async function run() {
      if (!auditId) return;
      const auditRes = await auditProgramService.getAuditById(auditId);
      const programId = auditRes.audit?.auditProgramId;
      if (programId) {
        router.replace(`/audits/${programId}/${auditId}/opening-meeting`);
      } else {
        router.back();
      }
    }
    run();
  }, [auditId, router]);

  return null;
}

