"use client";
import React from "react";
import { useAuthStore } from "@/store/authStore";
import { useAuditStore } from "@/store/auditStore";
import FindingsSection from "@/app/(protected)/auditors/_components/sections/FindingsSection";

interface FindingsPageComponentProps {
  departments: string[];
  findings?: any[]; // findings is now optional
}

const FindingsPageComponent: React.FC<FindingsPageComponentProps> = ({
  findings,
  departments,
}) => {
  const user = useAuthStore((s) => s.user);
  const { currentAudit } = useAuditStore();

  // Use audit context for assignedAudits
  if (!currentAudit) {
    return (
      <div className="max-w-5xl mx-auto py-8 px-4">
        <div className="text-center text-red-500 py-16">
          Audit not found. Please check the audit context.
        </div>
      </div>
    );
  }

  const assignedAudits = [
    {
      auditId: currentAudit.id,
      title: currentAudit.auditNo ? `Audit #${currentAudit.auditNo}` : "Audit",
      scope: departments,
      findings,
    },
  ];

  return (
    <div className="max-w-5xl mx-auto py-8 px-4">
      <FindingsSection assignedAudits={assignedAudits} currentUser={user} />
    </div>
  );
};

export default FindingsPageComponent;