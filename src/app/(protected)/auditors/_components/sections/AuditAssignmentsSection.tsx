import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import AuditAssignmentsTable from "../AuditAssignmentsTable";
import { Skeleton } from "@/components/ui/skeleton";

interface AuditAssignmentsSectionProps {
  assignments: any[];
  onViewAudit: (auditId: string) => void;
  loading?: boolean;
}

function AuditAssignmentsSkeleton() {
  return (
    <div className="rounded-lg border bg-white p-4">
      <div className="mb-4 h-6 w-1/3"><Skeleton className="h-6 w-1/3" /></div>
      <div className="space-y-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-8 w-full" />
        ))}
      </div>
    </div>
  );
}

export default function AuditAssignmentsSection({ assignments, onViewAudit, loading }: AuditAssignmentsSectionProps) {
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
        {loading ? (
          <AuditAssignmentsSkeleton />
        ) : (
          <AuditAssignmentsTable
            assignments={assignments}
            onViewAudit={onViewAudit}
          />
        )}
      </CardContent>
    </Card>
  );
} 