import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { AlertTriangle } from "lucide-react";
import FindingsTable from "../FindingsTable";

interface FindingsSectionProps {
  findings: any[];
  onCreateFinding: () => void;
  onViewFinding: (findingId: string) => void;
}

export default function FindingsSection({ findings, onCreateFinding, onViewFinding }: FindingsSectionProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5" />
          Recent Findings
        </CardTitle>
        <CardDescription>
          Latest audit findings from your assigned audits
        </CardDescription>
      </CardHeader>
      <CardContent>
        <FindingsTable
          findings={findings}
          onCreateFinding={onCreateFinding}
          onViewFinding={onViewFinding}
        />
      </CardContent>
    </Card>
  );
} 