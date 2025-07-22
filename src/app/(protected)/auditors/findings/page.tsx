"use client";
import React from "react";
import { useAuditStore } from "@/store/auditStore";
import { useAuthStore } from "@/store/authStore";
import FindingsSection from "../_components/sections/FindingsSection";

const FindingsPage = () => {
  const audit = useAuditStore((s) => s.currentAudit);
  const user = useAuthStore((s) => s.user);

  // If audit context is missing, show error
  if (!audit) {
    return (
      <div className="max-w-5xl mx-auto py-8 px-4">
        <div className="text-center text-red-500 py-16">
          Audit not found. Please check the audit context.
        </div>
      </div>
    );
  }

  // Prepare assignedAudits prop for FindingsSection
  const assignedAudits = [
    {
      auditId: audit.id,
      title: audit.auditNo ? `Audit #${audit.auditNo}` : "Audit",
      scope: audit.scope || [],
    },
  ];

  return (
    <div className="max-w-5xl mx-auto py-8 px-4">
      <FindingsSection
        assignedAudits={assignedAudits}
        currentUser={user}
      />
    </div>
  );
};

export default FindingsPage;