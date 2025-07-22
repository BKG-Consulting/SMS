"use client";
import React from "react";
import FindingsPage from "@/app/(protected)/auditors/findings/page";

// This wrapper ensures the findings page is accessible via /audits/[programId]/[auditId]/findings
export default function AuditFindingsWizard({ params }: { params: { programId: string; auditId: string } }) {
  // You can pass params to FindingsPage if needed, or let it fetch from searchParams
  return <FindingsPage />;
}
