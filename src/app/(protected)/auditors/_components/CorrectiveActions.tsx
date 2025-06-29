"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { CheckCircle, Plus, Eye, Clock } from "lucide-react";

interface CorrectiveAction {
  id: string;
  title: string;
  actionType: string;
  priority: string;
  status: string;
  progress: number;
  dueDate: string;
  assignedTo: string;
  auditNo: string;
}

interface CorrectiveActionsProps {
  actions: CorrectiveAction[];
  onCreateAction: () => void;
  onViewAction: (actionId: string) => void;
}

export default function CorrectiveActions({
  actions,
  onCreateAction,
  onViewAction
}: CorrectiveActionsProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'OPEN': return 'bg-blue-100 text-blue-800';
      case 'IN_PROGRESS': return 'bg-yellow-100 text-yellow-800';
      case 'COMPLETED': return 'bg-green-100 text-green-800';
      case 'OVERDUE': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'HIGH': return 'bg-red-100 text-red-800';
      case 'MEDIUM': return 'bg-yellow-100 text-yellow-800';
      case 'LOW': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const isOverdue = (dueDate: string) => {
    return new Date(dueDate) < new Date();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5" />
            Corrective Actions
          </span>
          <Button onClick={onCreateAction}>
            <Plus className="mr-2 h-4 w-4" />
            Create Action
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {actions.map((action) => (
            <Card key={action.id} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      {action.title}
                      <Badge className={getStatusColor(action.status)}>
                        {action.status}
                      </Badge>
                      <Badge className={getPriorityColor(action.priority)}>
                        {action.priority}
                      </Badge>
                    </CardTitle>
                    <p className="text-sm text-gray-500">Audit: {action.auditNo}</p>
                  </div>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => onViewAction(action.id)}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <span className="font-medium">Type:</span> {action.actionType}
                  </div>
                  <div>
                    <span className="font-medium">Assigned to:</span> {action.assignedTo}
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    <span className={isOverdue(action.dueDate) ? 'text-red-600' : ''}>
                      {new Date(action.dueDate).toLocaleDateString()}
                    </span>
                  </div>
                  <div>
                    <span className="font-medium">Progress:</span>
                    <Progress value={action.progress} className="w-20 ml-2" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
