"use client";

import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { useAuditPrograms } from "@/hooks/useAuditPrograms";
import { getFindingsByAudit } from "@/api/findingService";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Info, AlertCircle } from "lucide-react";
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

  return (
    <div className="max-w-7xl mx-auto py-8 px-4">
      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Audit Findings Management</h1>
        <p className="text-gray-600">Review and manage audit findings across programs and audits</p>
      </div>

      {/* Selection Controls */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Info className="h-5 w-5" />
            Select Audit Context
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="program" className="block mb-2 text-sm font-medium text-gray-700">
                Audit Program
              </label>
              <Select value={selectedProgramId} onValueChange={setSelectedProgramId} disabled={programsLoading}>
                <SelectTrigger>
                  <SelectValue placeholder={programsLoading ? "Loading programs..." : "Select an audit program"} />
                </SelectTrigger>
                <SelectContent>
                  {(programs || []).map((p: any) => (
                    <SelectItem key={p.id} value={p.id}>{p.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <label htmlFor="audit" className="block mb-2 text-sm font-medium text-gray-700">
                Audit
              </label>
              <Select value={selectedAuditId} onValueChange={setSelectedAuditId} disabled={!selectedProgramId || programsLoading}>
                <SelectTrigger>
                  <SelectValue placeholder={!selectedProgramId ? "Select program first" : "Select an audit"} />
                </SelectTrigger>
                <SelectContent>
                  {(selectedProgram?.audits || []).map((a: any) => (
                    <SelectItem key={a.id} value={a.id}>#{a.auditNo} - {a.type}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Content Area */}
      {!selectedProgramId || !selectedAuditId ? (
        <Card>
          <CardContent className="py-12">
            <div className="text-center">
              <div className="mx-auto w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                <Info className="h-8 w-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">Select an Audit to View Findings</h3>
              <p className="text-gray-600 max-w-md mx-auto">
                Choose an audit program and audit from the dropdowns above to view and manage findings for that specific audit.
              </p>
            </div>
          </CardContent>
        </Card>
      ) : !isTeamMember ? (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            You don't have access to this audit's findings. Only team members can access audit findings.
            <Button 
              variant="outline" 
              size="sm" 
              className="ml-4"
              onClick={() => router.push('/audit-management/audit-programs')}
            >
              Go Back
            </Button>
          </AlertDescription>
        </Alert>
      ) : (
        <AuditFindingsManagement
          audit={selectedAudit}
          program={selectedProgram}
          currentUser={user}
          findings={findings}
          loading={findingsLoading}
          isTeamLeader={isTeamLeader}
          onRefresh={loadFindings}
        />
      )}
    </div>
  );
}
