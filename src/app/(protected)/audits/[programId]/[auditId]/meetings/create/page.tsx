"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuditStore } from "@/store/auditStore";
import CreateMeetingForm from "@/components/meetings/CreateMeetingForm";

export default function CreateMeetingPage() {
  const router = useRouter();
  const params = useParams();
  const { currentAudit, currentProgram } = useAuditStore();
  
  // Extract params
  const auditId = Array.isArray(params.auditId) ? params.auditId[0] : params.auditId;
  const programId = Array.isArray(params.programId) ? params.programId[0] : params.programId;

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
    <div className="max-w-7xl mx-auto py-8 px-4">
      <CreateMeetingForm
        onSuccess={() => {
          // Navigate back to the meetings list
          router.push(`/audits/${programId}/${auditId}/meetings`);
        }}
        onCancel={() => {
          // Navigate back to the meetings list
          router.push(`/audits/${programId}/${auditId}/meetings`);
        }}
        initialMeetingType=""
      />
    </div>
  );
} 