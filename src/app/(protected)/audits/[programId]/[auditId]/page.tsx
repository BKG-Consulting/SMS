"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useAuditStore } from "@/store/auditStore";
import AuditManagementClient from "./AuditManagementClient";
import { ErrorCard } from "./_components/ErrorCard";
import { auditProgramService } from "@/api/auditProgramService";
import { useAuthStore } from "@/store/authStore";

export default function AuditManagementPage() {
  const { programId, auditId } = useParams() as { programId: string; auditId: string };
  const { program, setProgram, setProgramWithTimestamp, programLastFetched } = useAuditStore();
  const [audit, setAudit] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { accessToken } = useAuthStore();

  useEffect(() => {
    let cancelled = false;
    async function fetchIfNeeded() {
      setLoading(true);
      setError(null);
      // Try to get program and audit from store
      let foundProgram = program && program.id === programId ? program : null;
      let foundAudit = foundProgram?.audits?.find((a: any) => a.id === auditId);
      if (foundProgram && foundAudit) {
        setAudit(foundAudit);
        setLoading(false);
        return;
      }
      // If not found, fetch from backend using API service
      try {
        const auditRes = await auditProgramService.getAuditById(auditId);
        const audit = auditRes.audit;
        const actualProgramId = programId === 'undefined' ? audit.auditProgramId : programId;
        const programRes = await auditProgramService.getAuditProgramById(actualProgramId);
        const programData = programRes.auditProgram;
        if (!cancelled) {
          setProgramWithTimestamp(programData);
          setAudit(audit);
        }
      } catch (e: any) {
        if (!cancelled) setError(e.message || "Failed to load data");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchIfNeeded();
    return () => { cancelled = true; };
  }, [programId, auditId, program, setProgram, setProgramWithTimestamp]);

  if (loading) {
    return <div className="flex justify-center items-center min-h-[40vh]">Loading...</div>;
  }
  if (error) {
    return <ErrorCard title="Error Loading Audit" message={error} />;
  }
  if (!program || !audit) {
    return <ErrorCard title="Not Found" message="Audit or program not found." />;
  }
  return (
    <AuditManagementClient
      params={{ programId, auditId }}
      initialAudit={audit}
      initialProgram={program}
    />
  );
} 