import AuditManagementClient from "./AuditManagementClient";
import { Audit, AuditProgram } from "@/api/auditProgramService";
import { cookies } from "next/headers";
import { format } from "date-fns";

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

  const audit = auditData.audit as Audit;
  const program = programData.auditProgram as AuditProgram;

  const memberEnabled = audit.teamMemberAppointmentDate
    ? new Date(audit.teamMemberAppointmentDate) <= new Date()
    : false;

  const memberTooltip = !memberEnabled
    ? program.status !== "APPROVED"
      ? "Program must be approved before appointing team members."
      : audit.teamMemberAppointmentDate
        ? `Appointment can be made on or after ${format(new Date(audit.teamMemberAppointmentDate), "PPP")}.`
        : "No appointment date set for team members."
    : "";

  return (
    <AuditManagementClient
      params={params}
      initialAudit={audit}
      initialProgram={program}
    />
  );
} 