"use client";

import { useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { useAuditStore } from "@/store/auditStore";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import FindingsPageComponent from "@/components/FindingsPageComponent";
import HODRedirectWrapper from "@/components/HODRedirectWrapper";

export default function AuditFindingsManagerPage() {
  const router = useRouter();
  const params = useParams();
  const { currentAudit } = useAuditStore();

  // Extract params
  const auditId = Array.isArray(params.auditId) ? params.auditId[0] : params.auditId;
  const programId = Array.isArray(params.programId) ? params.programId[0] : params.programId;

  // Log audit data for design
  useEffect(() => {
    if (currentAudit) {
      // eslint-disable-next-line no-console
      console.log('[FindingsManager] Current Audit:', currentAudit);
    }
  }, [currentAudit]);

  // If no audit context, fallback (could fetch or redirect)
  useEffect(() => {
    if (!currentAudit || currentAudit.id !== auditId) {
      // Optionally: fetch audit by ID or redirect
      // router.push(`/audits/${programId}`);
    }
  }, [currentAudit, auditId, programId, router]);

  if (!currentAudit || currentAudit.id !== auditId) {
    return (
      <Card className="max-w-xl mx-auto mt-20">
        <CardHeader>
          <CardTitle>Loading Audit Context...</CardTitle>
        </CardHeader>
        <CardContent>
          <p>Retrieving audit details. Please wait or return to the audits list.</p>
        </CardContent>
      </Card>
    );
  }

  // Prepare departments from currentAudit
  const departments = currentAudit.scope || [];

  return (
    <HODRedirectWrapper>
      <div className="container mx-auto py-8">
        <Card>
          <CardHeader>
            <CardTitle>Findings Manager for Audit #{currentAudit.auditNo}</CardTitle>
          </CardHeader>
          <CardContent>
            <p>Welcome! This is the new findings management page for audit <b>{currentAudit.auditNo}</b>.</p>
          </CardContent>
        </Card>
        <FindingsPageComponent departments={departments} />
      </div>
    </HODRedirectWrapper>
  );
}
