"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, FileText, Calendar, User, Building, Target } from "lucide-react";
import { useAuditStore } from "@/store/auditStore";
import { useAuthStore } from "@/store/authStore";
import { getFindingsByAudit } from "@/api/findingService";
import AuditFindingsManagement from "../_components/AuditFindingsManagement";

export default function AuditFindingsPage() {
  const router = useRouter();
  const params = useParams();
  const { currentAudit, currentProgram } = useAuditStore();
  const { user, accessToken } = useAuthStore();
  
  const [findings, setFindings] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Extract params
  const auditId = Array.isArray(params.auditId) ? params.auditId[0] : params.auditId;
  const programId = Array.isArray(params.programId) ? params.programId[0] : params.programId;

  // Check if current user is team leader
  const isTeamLeader = currentAudit?.teamMembers?.find(
    (tm: any) => tm.userId === user?.id && tm.role === 'TEAM_LEADER'
  ) !== undefined;

  // Load findings
  const loadFindings = async () => {
    if (!auditId || !accessToken) return;
    
    setLoading(true);
    try {
      const response = await getFindingsByAudit(auditId, accessToken);
      setFindings(response.findings || []);
    } catch (error) {
      console.error("Failed to load findings:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (auditId && accessToken) {
      loadFindings();
    }
  }, [auditId, accessToken]);

  // Redirect if no audit context
  useEffect(() => {
    if (!currentAudit || currentAudit.id !== auditId) {
      router.push(`/audits/${programId}`);
    }
  }, [currentAudit, auditId, programId, router]);

  if (!currentAudit || !currentProgram || currentAudit.id !== auditId) {
    return (
      <div className="max-w-xl mx-auto mt-20">
        <Card>
          <CardHeader>
            <CardTitle>Loading Audit Context...</CardTitle>
          </CardHeader>
          <CardContent>
            <p>Retrieving audit details. Please wait or return to the audits list.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 space-y-6">
      {/* Header with navigation */}
      <div className="flex items-center gap-4">
        <Button
          variant="outline"
          size="sm"
          onClick={() => router.back()}
          className="flex items-center gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            Audit Findings
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {currentProgram.title} - Audit #{currentAudit.auditNo}
          </p>
        </div>
      </div>

      {/* Findings Management Component */}
      <AuditFindingsManagement
        audit={currentAudit}
        program={currentProgram}
        currentUser={user}
        findings={findings}
        loading={loading}
        isTeamLeader={isTeamLeader}
        onRefresh={loadFindings}
      />
    </div>
  );
}
