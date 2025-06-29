"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Calendar, FileText, AlertTriangle, CheckCircle } from "lucide-react";

interface QuickAction {
  id: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  iconColor: string;
  onClick: () => void;
}

interface QuickActionsProps {
  onCreateMeeting: () => void;
  onCreatePlan: () => void;
  onCreateFinding: () => void;
  onCreateAction: () => void;
}

export default function QuickActions({
  onCreateMeeting,
  onCreatePlan,
  onCreateFinding,
  onCreateAction
}: QuickActionsProps) {
  const actions: QuickAction[] = [
    {
      id: "meeting",
      title: "Schedule Meeting",
      description: "Plan audit meetings",
      icon: Calendar,
      iconColor: "text-blue-600",
      onClick: onCreateMeeting
    },
    {
      id: "plan",
      title: "Create Plan",
      description: "New audit plan",
      icon: FileText,
      iconColor: "text-green-600",
      onClick: onCreatePlan
    },
    {
      id: "finding",
      title: "Add Finding",
      description: "Document findings",
      icon: AlertTriangle,
      iconColor: "text-orange-600",
      onClick: onCreateFinding
    },
    {
      id: "action",
      title: "Corrective Action",
      description: "Track actions",
      icon: CheckCircle,
      iconColor: "text-purple-600",
      onClick: onCreateAction
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {actions.map((action) => (
        <Card 
          key={action.id}
          className="hover:shadow-lg transition-shadow cursor-pointer" 
          onClick={action.onClick}
        >
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <action.icon className={`h-8 w-8 ${action.iconColor}`} />
              <div>
                <p className="font-medium">{action.title}</p>
                <p className="text-sm text-gray-500">{action.description}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
} 