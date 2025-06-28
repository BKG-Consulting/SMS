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
import { useRouter } from "next/navigation";

interface AuditManagementPageProps {
  params: {
    programId: string;
    auditId: string;
  };
}

export default async function AuditManagementPage({ params }: AuditManagementPageProps) {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("accessToken")?.value;
  const router = useRouter();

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

  const isTeamLeader = accessToken && accessToken.includes("ROLE_TEAM_LEADER");

  return (
    <AuditManagementClient
      params={params}
      initialAudit={audit}
      initialProgram={program}
    >
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.back()}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Program
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Audit #{audit.auditNo}
            </h1>
            <p className="text-gray-500">{audit.type.replace(/_/g, ' ')}</p>
          </div>
        </div>
        
        {/* Add Execution Button for Team Leaders */}
        {isTeamLeader && audit.status === 'APPROVED' && (
          <Button
            onClick={() => router.push(`/audits/${params.programId}/${params.auditId}/execution`)}
            className="flex items-center gap-2"
          >
            <Play className="h-4 w-4" />
            Start Execution
          </Button>
        )}
      </div>
    </AuditManagementClient>
  );
} 