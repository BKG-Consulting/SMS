import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Play } from "lucide-react";
import AuditExecution from "../AuditExecution";

interface AuditExecutionSectionProps {
  auditAssignments: any[];
}

export default function AuditExecutionSection({ auditAssignments }: AuditExecutionSectionProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Play className="h-5 w-5" />
          Audit Execution
        </CardTitle>
        <CardDescription>
          Start and manage audit execution for your assigned audits
        </CardDescription>
      </CardHeader>
      <CardContent>
        <AuditExecution auditAssignments={auditAssignments} />
      </CardContent>
    </Card>
  );
} 