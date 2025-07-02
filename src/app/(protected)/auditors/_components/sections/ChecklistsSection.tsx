import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { ClipboardList } from "lucide-react";
import Checklists from "../Checklists";

interface ChecklistsSectionProps {
  checklists: any[];
  onCreateChecklist: () => void;
  onViewChecklist: (checklistId: string) => void;
}

export default function ChecklistsSection({ checklists, onCreateChecklist, onViewChecklist }: ChecklistsSectionProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ClipboardList className="h-5 w-5" />
          Audit Checklists
        </CardTitle>
        <CardDescription>
          Manage and complete audit checklists
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Checklists
          checklists={checklists}
          onCreateChecklist={onCreateChecklist}
          onViewChecklist={onViewChecklist}
        />
      </CardContent>
    </Card>
  );
} 