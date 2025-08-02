"use client";

import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { useAuditPrograms } from "@/hooks/useAuditPrograms";
import { getFindingsByAudit } from "@/api/findingService";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import AuditFindingsManagement from "@/app/(protected)/audits/[programId]/[auditId]/_components/AuditFindingsManagement";

export default function FindingsStandalonePage() {
  const router = useRouter();
  const { isAuthenticated, user, accessToken } = useAuthStore();
  const { programs, loading: programsLoading } = useAuditPrograms();
  const searchParams = useSearchParams();
  const [selectedProgramId, setSelectedProgramId] = useState<string>("");
  const [selectedAuditId, setSelectedAuditId] = useState<string>("");

  // On mount, check for query params and auto-select if present
  useEffect(() => {
    const qpProgramId = searchParams?.get("programId") || "";
    const qpAuditId = searchParams?.get("auditId") || "";
    if (qpProgramId) setSelectedProgramId(qpProgramId);
    if (qpAuditId) setSelectedAuditId(qpAuditId);
  }, [searchParams]);

  // Findings state
  const [findings, setFindings] = useState<any[]>([]);
  const [findingsLoading, setFindingsLoading] = useState(false);

  useEffect(() => {
    setSelectedAuditId("");
  }, [selectedProgramId]);

  // Find selected program and audit objects
  const selectedProgram = (programs || []).find((p: any) => p.id === selectedProgramId);
  const selectedAudit = selectedProgram?.audits?.find((a: any) => a.id === selectedAuditId);

  // Determine if current user is team leader for this audit
  const isTeamLeader = !!selectedAudit?.teamMembers?.some(
    (member: any) => member.user?.id === user?.id && member.role === "TEAM_LEADER"
  );

  // Load findings for the selected audit
  const loadFindings = useCallback(async () => {
    if (!selectedAuditId || !accessToken) {
      setFindings([]);
      return;
    }
    setFindingsLoading(true);
    try {
      const response = await getFindingsByAudit(selectedAuditId, accessToken);
      setFindings(response.findings || []);
    } catch (error) {
      setFindings([]);
    } finally {
      setFindingsLoading(false);
    }
  }, [selectedAuditId, accessToken]);

  useEffect(() => {
    if (selectedAuditId && accessToken) {
      loadFindings();
    }
  }, [selectedAuditId, accessToken, loadFindings]);

  if (!isAuthenticated) return null;

  // Minimal selection UI
  if (!selectedProgramId || !selectedAuditId) {
    return (
      <div className="max-w-lg mx-auto mt-10">
        <Card>
          <CardContent className="py-8 space-y-6">
            <div>
              <label htmlFor="program" className="block mb-1 font-medium">Audit Program</label>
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
                <label htmlFor="audit" className="block mb-1 font-medium">Audit</label>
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
          </CardContent>
        </Card>
      </div>
    );
  }

  // Render the findings UI as a standalone page
  return (
    <div className="max-w-7xl mx-auto py-8 px-4">
      <AuditFindingsManagement
        audit={selectedAudit}
        program={selectedProgram}
        currentUser={user}
        findings={findings}
        loading={findingsLoading}
        isTeamLeader={isTeamLeader}
        onRefresh={loadFindings}
      />
    </div>
  );
}
