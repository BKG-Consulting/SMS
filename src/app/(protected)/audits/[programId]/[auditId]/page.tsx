import AuditManagementClient from "./AuditManagementClient";
import { Audit, AuditProgram } from "@/api/auditProgramService";
import { cookies } from "next/headers";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Users, 
  Calendar, 
  FileText, 
  AlertTriangle, 
  CheckCircle, 
  ArrowLeft,
  Play,
  Loader2
} from "lucide-react";
import { AuditPageHeader } from "./_components/AuditPageHeader";

interface AuditManagementPageProps {
  params: Promise<{
    programId: string;
    auditId: string;
  }>;
}

export default async function AuditManagementPage({ params }: AuditManagementPageProps) {
  const { programId, auditId } = await params;
  
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("accessToken")?.value;

  const headers: Record<string, string> = {
    'Accept': 'application/json',
  };
  if (accessToken) {
    headers['Authorization'] = `Bearer ${accessToken}`;
  }

  const [auditRes, programRes] = await Promise.all([
    fetch(`https://auth-mfby.onrender.com/api/audits/${auditId}`, { cache: "no-store", headers }),
    fetch(`https://auth-mfby.onrender.com/api/audit-programs/${programId}`, { cache: "no-store", headers }),
  ]);

  if (!auditRes.ok || !programRes.ok) {
    throw new Error('Failed to fetch audit or program data');
  }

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
    <div>
      <AuditManagementClient
        params={{ programId, auditId }}
        initialAudit={audit}
        initialProgram={program}
      />
      <AuditPageHeader 
        audit={audit}
        program={program}
        programId={programId}
        auditId={auditId}
        accessToken={accessToken}
      />
    </div>
  );
} 