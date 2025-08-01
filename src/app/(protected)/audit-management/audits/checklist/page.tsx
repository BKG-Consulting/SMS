"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { useAuditPrograms } from "@/hooks/useAuditPrograms";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";

export default function ChecklistStandalonePage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const { programs, loading: programsLoading } = useAuditPrograms();
  const [selectedProgramId, setSelectedProgramId] = useState<string>("");
  const [selectedAuditId, setSelectedAuditId] = useState<string>("");

  useEffect(() => {
    setSelectedAuditId("");
  }, [selectedProgramId]);

  useEffect(() => {
    // When both program and audit are selected, redirect to /auditors/checklists?auditId=...
    if (selectedProgramId && selectedAuditId) {
      router.push(`/auditors/checklists?auditId=${selectedAuditId}`);
    }
  }, [selectedProgramId, selectedAuditId, router]);

  if (!isAuthenticated) return null;

  // Minimal selection UI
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
          {/* 
            Access control is enforced on the /auditors/checklists page:
            - Only assigned users or the creator can edit/delete a checklist.
            - All other users can only view.
            - This logic is retained and not affected by this selection/redirect page.
          */}
        </CardContent>
      </Card>
    </div>
  );
}
