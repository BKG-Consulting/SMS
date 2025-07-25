"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useAuditStore } from "@/store/auditStore";
import AuditManagementClient from "./AuditManagementClient";
import ModernAuditManagementClient from "./ModernAuditManagementClient";
import { ErrorState } from "./_components/ErrorState";
import { LoadingState } from "./_components/LoadingState";
import { auditProgramService } from "@/api/auditProgramService";
import { getAuditById } from "@/api/auditService";
import { useAuthStore } from "@/store/authStore";
import { Audit, AuditProgram } from "@/types/audit";
import { convertRawAudit } from "@/api/auditProgramService";

export default function AuditManagementPage() {
  const { programId, auditId } = useParams() as { programId: string; auditId: string };
  const { 
    currentProgram: program, 
    setCurrentProgram, 
    currentProgramState: { lastFetched: programLastFetched }
  } = useAuditStore();
  const [audit, setAudit] = useState<Audit | null>(null);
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
        setAudit(foundAudit as unknown as Audit);
        setLoading(false);
        return;
      }
      
      // If not found, fetch from backend using API service
      try {
        const [auditRes, programRes] = await Promise.all([
          getAuditById(auditId, accessToken!),
          auditProgramService.getAuditProgramById(programId)
        ]);
        
        const auditData = convertRawAudit(auditRes.audit);
        const programData = programRes.auditProgram as unknown as AuditProgram;
        
        if (!cancelled) {
          setCurrentProgram(programData as any, { cache: true, ttl: 2 * 60 * 1000 }); // 2 minutes cache
          setAudit(auditData);
        }
      } catch (e: any) {
        if (!cancelled) {
          setError(e.message || "Failed to load data");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    
    fetchIfNeeded();
    return () => { cancelled = true; };
  }, [programId, auditId, program, setCurrentProgram, accessToken]);

  if (loading) {
    return <LoadingState message="Loading audit data..." />;
  }
  
  if (error) {
    return (
      <ErrorState
        title="Error Loading Audit"
        message={error}
        onRetry={() => window.location.reload()}
      />
    );
  }
  
  if (!program || !audit) {
    return (
      <ErrorState
        title="Not Found"
        message="Audit or program not found."
      />
    );
  }
  
  return (
    <ModernAuditManagementClient
      params={{ programId, auditId }}
      initialAudit={audit}
      initialProgram={program as any}
    />
  );
} 