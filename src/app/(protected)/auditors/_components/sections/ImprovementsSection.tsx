import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { XCircle } from "lucide-react";
import ImprovementsTable from "../ImprovementsTable";

export default function ImprovementsSection() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <XCircle className="h-5 w-5" />
          Improvement Opportunities
        </CardTitle>
        <CardDescription>
          Opportunities for preventive action
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ImprovementsTable />
      </CardContent>
    </Card>
  );
} 