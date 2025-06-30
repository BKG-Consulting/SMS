import AuditManagementClient from "./AuditManagementClient";
import { Audit, AuditProgram } from "@/api/auditProgramService";
import { cookies } from "next/headers";
import { format } from "date-fns";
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
import Link from "next/link";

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

  try {
    // First, try to fetch the audit to get the programId if it's not provided
    const auditRes = await fetch(`https://auth-mfby.onrender.com/api/audits/${auditId}`, { 
      cache: "no-store", 
      headers 
    });

    if (!auditRes.ok) {
      console.error('Failed to fetch audit data:', {
        auditStatus: auditRes.status,
        auditId
      });
      
      return (
        <div className="container mx-auto py-6">
          <Card className="border-red-200 bg-red-50">
            <CardContent className="pt-6">
              <div className="flex flex-col items-center justify-center text-red-800 text-center">
                <AlertTriangle className="h-10 w-10 mb-2" />
                <h2 className="text-xl font-bold mb-1">Error Loading Audit</h2>
                <p className="mb-4">
                  Failed to load audit data. Please check your permissions or try again later.
                </p>
                <Link href="/audits">
                  <div className="inline-flex items-center px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors">
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    Back to Audits
                  </div>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      );
    }

    const auditData = await auditRes.json();
    const audit = auditData.audit as Audit;

    // Use the programId from the audit if the URL programId is undefined
    const actualProgramId = programId === 'undefined' ? audit.auditProgramId : programId;

    if (!actualProgramId) {
      console.error('No program ID found for audit:', auditId);
      
      return (
        <div className="container mx-auto py-6">
          <Card className="border-red-200 bg-red-50">
            <CardContent className="pt-6">
              <div className="flex flex-col items-center justify-center text-red-800 text-center">
                <AlertTriangle className="h-10 w-10 mb-2" />
                <h2 className="text-xl font-bold mb-1">Invalid Audit</h2>
                <p className="mb-4">
                  This audit is not associated with any program. Please contact your administrator.
                </p>
                <Link href="/audits">
                  <div className="inline-flex items-center px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors">
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    Back to Audits
                  </div>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      );
    }

    // Now fetch the program data
    const programRes = await fetch(`https://auth-mfby.onrender.com/api/audit-programs/${actualProgramId}`, { 
      cache: "no-store", 
      headers 
    });

    if (!programRes.ok) {
      console.error('Failed to fetch program data:', {
        programStatus: programRes.status,
        programId: actualProgramId
      });
      
      return (
        <div className="container mx-auto py-6">
          <Card className="border-red-200 bg-red-50">
            <CardContent className="pt-6">
              <div className="flex flex-col items-center justify-center text-red-800 text-center">
                <AlertTriangle className="h-10 w-10 mb-2" />
                <h2 className="text-xl font-bold mb-1">Error Loading Program</h2>
                <p className="mb-4">
                  Failed to load program data. Please check your permissions or try again later.
                </p>
                <Link href="/audits">
                  <div className="inline-flex items-center px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors">
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    Back to Audits
                  </div>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      );
    }

    const programData = await programRes.json();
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
          params={{ programId: actualProgramId, auditId }}
          initialAudit={audit}
          initialProgram={program}
        />
      </div>
    );
  } catch (error) {
    console.error('Error in AuditManagementPage:', error);
    
    return (
      <div className="container mx-auto py-6">
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center justify-center text-red-800 text-center">
              <AlertTriangle className="h-10 w-10 mb-2" />
              <h2 className="text-xl font-bold mb-1">Unexpected Error</h2>
              <p className="mb-4">
                An unexpected error occurred while loading the audit data. Please try again later.
              </p>
              <Link href="/audits">
                <div className="inline-flex items-center px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Audits
                </div>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }
} 