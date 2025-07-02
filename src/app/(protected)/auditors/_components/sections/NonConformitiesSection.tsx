import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { XCircle } from "lucide-react";
import NonConformitiesTable from "../NonConformitiesTable";

interface NonConformitiesSectionProps {
  selectedTimeFrame: string;
}

export default function NonConformitiesSection({ selectedTimeFrame }: NonConformitiesSectionProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <XCircle className="h-5 w-5" />
          Non-Conformities
        </CardTitle>
        <CardDescription>
          Non-conformities requiring attention
        </CardDescription>
      </CardHeader>
      <CardContent>
        <NonConformitiesTable selectedTimeFrame={selectedTimeFrame} />
      </CardContent>
    </Card>
  );
} 