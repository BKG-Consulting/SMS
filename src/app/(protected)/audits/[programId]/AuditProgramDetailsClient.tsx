"use client";

import AuditDetailsTable from "../_components/AuditDetailsTable";
import { useRouter } from "next/navigation";

export default function AuditProgramDetailsClient({ program }: { program: any }) {
  const router = useRouter();
  // Handler for the Open button: route to /audits/[programId]/edit/[auditNo]
  const handleOpenAuditDetails = (index: number) => {
    // auditNo is 1-based, index is 0-based
    const auditNo = index + 1;
    router.push(`/audits/${program.id}/edit/${auditNo}`);
  };

  return (
    <div className="container mx-auto py-8">
      <h2 className="text-xl font-bold text-primary mb-2">
        AUDIT PROGRAMME: {program.title}
      </h2>
      <hr className="mb-4" />
      <div className="mb-4">
        <div className="font-semibold">OBJECTIVE(S)</div>
        <div className="prose" dangerouslySetInnerHTML={{ __html: program.objectives }} />
      </div>
      <AuditDetailsTable
        audits={Array.isArray(program.audits) ? program.audits : []}
        onInputChange={() => {}}
        onOpenAuditDetails={handleOpenAuditDetails}
        onTeamLeaderIdsChange={() => {}}
        onTeamMemberIdsChange={() => {}}
      />
      <div className="mt-6">
        <button className="bg-green-600 text-white px-6 py-2 rounded">Commit this programme</button>
      </div>
    </div>
  );
} 