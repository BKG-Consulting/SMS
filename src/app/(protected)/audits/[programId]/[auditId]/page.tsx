import AuditManagementClient from "./AuditManagementClient";
import { Audit, AuditProgram } from "@/api/auditProgramService";
import { cookies } from "next/headers";

interface AuditManagementPageProps {
  params: {
    programId: string;
    auditId: string;
  };
}

export default async function AuditManagementPage({ params }: AuditManagementPageProps) {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("accessToken")?.value;

  const headers: Record<string, string> = {
    'Accept': 'application/json',
  };
  if (accessToken) {
    headers['Authorization'] = `Bearer ${accessToken}`;
  }

  const [auditRes, programRes] = await Promise.all([
    fetch(`http://localhost:4000/api/audits/${params.auditId}`, { cache: "no-store", headers }),
    fetch(`http://localhost:4000/api/audit-programs/${params.programId}`, { cache: "no-store", headers }),
  ]);

  const auditData = await auditRes.json();
  const programData = await programRes.json();

  return (
    <AuditManagementClient
      params={params}
      initialAudit={auditData.audit as Audit}
      initialProgram={programData.auditProgram as AuditProgram}
    />
  );
} 