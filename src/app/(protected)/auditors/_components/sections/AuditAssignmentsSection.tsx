import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import AuditAssignmentsTable from "../AuditAssignmentsTable";

interface AuditAssignmentsSectionProps {
  assignments: any[];
  onViewAudit: (auditId: string) => void;
}

export default function AuditAssignmentsSection({ assignments, onViewAudit }: AuditAssignmentsSectionProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          My Audit Assignments
        </CardTitle>
        <CardDescription>
          Audits you are assigned to as team member or leader
        </CardDescription>
      </CardHeader>
      <CardContent>
        <AuditAssignmentsTable
          assignments={assignments}
          onViewAudit={onViewAudit}
        />
      </CardContent>
    </Card>
  );
} 