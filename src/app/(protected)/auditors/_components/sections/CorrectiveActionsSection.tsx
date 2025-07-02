import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { CheckCircle } from "lucide-react";
import CorrectiveActions from "../CorrectiveActions";

interface CorrectiveActionsSectionProps {
  actions: any[];
  onCreateAction: () => void;
  onViewAction: (actionId: string) => void;
}

export default function CorrectiveActionsSection({ actions, onCreateAction, onViewAction }: CorrectiveActionsSectionProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CheckCircle className="h-5 w-5" />
          Corrective Actions
        </CardTitle>
        <CardDescription>
          Track corrective actions and their progress
        </CardDescription>
      </CardHeader>
      <CardContent>
        <CorrectiveActions
          actions={actions}
          onCreateAction={onCreateAction}
          onViewAction={onViewAction}
        />
      </CardContent>
    </Card>
  );
} 