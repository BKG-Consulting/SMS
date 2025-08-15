"use client";

import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { useAuditPrograms } from "@/hooks/useAuditPrograms";
import { getFindingsByAudit } from "@/api/findingService";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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
    
    console.log('🔍 Findings page - Query params:', { qpProgramId, qpAuditId });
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

  // Determine if current user is a team member for this audit
  const isTeamMember = !!selectedAudit?.teamMembers?.some(
    (member: any) => member.user?.id === user?.id && 
    (member.role === "TEAM_LEADER" || member.role === "TEAM_MEMBER") &&
    member.status === "ACCEPTED"
  );

  // Get user's assigned departments from checklists
  const getUserAssignedDepartments = () => {
    if (!selectedAudit?.id || !user?.id) return [];
    
    // This would need to be fetched from the backend
    // For now, we'll return all departments if user is team member
    return selectedAudit.scope || [];
  };

  // Load findings for the selected audit
  const loadFindings = useCallback(async () => {
    if (!selectedAuditId || !accessToken) {
      setFindings([]);
      return;
    }
    setFindingsLoading(true);
    try {
      // Use user-scoped findings API to filter by checklist assignments
      const response = await getFindingsByAudit(selectedAuditId, accessToken, user?.id);
      setFindings(response.findings || []);
    } catch (error) {
      console.error('Error loading findings:', error);
      setFindings([]);
    } finally {
      setFindingsLoading(false);
    }
  }, [selectedAuditId, accessToken, user?.id]);

  useEffect(() => {
    if (selectedAuditId && accessToken) {
      loadFindings();
    }
  }, [selectedAuditId, accessToken, loadFindings]);

  if (!isAuthenticated) return null;

  // Check if user has access to the selected audit
  if (selectedAuditId && !isTeamMember) {
    return (
      <div className="max-w-lg mx-auto mt-10">
        <Card>
          <CardContent className="py-8 space-y-6">
            <div className="text-center">
              <h2 className="text-xl font-semibold text-gray-800 mb-2">Access Denied</h2>
              <p className="text-gray-600 mb-4">
                You don't have access to this audit's findings.
              </p>
              <p className="text-sm text-gray-500 mb-4">
                Only team members can access audit findings.
              </p>
              <Button onClick={() => router.push('/audit-management/audit-programs')} variant="outline">
                Go Back
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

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
