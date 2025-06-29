"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ClipboardList, Plus, Eye, CheckCircle } from "lucide-react";

interface Checklist {
  id: string;
  title: string;
  type: string;
  status: string;
  totalItems: number;
  completedItems: number;
  auditNo: string;
  department?: string;
}

interface ChecklistsProps {
  checklists: Checklist[];
  onCreateChecklist: () => void;
  onViewChecklist: (checklistId: string) => void;
}

export default function Checklists({
  checklists,
  onCreateChecklist,
  onViewChecklist
}: ChecklistsProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACTIVE': return 'bg-blue-100 text-blue-800';
      case 'COMPLETED': return 'bg-green-100 text-green-800';
      case 'ARCHIVED': return 'bg-gray-100 text-gray-800';
      case 'CANCELLED': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'PRE_AUDIT': return 'bg-purple-100 text-purple-800';
      case 'DURING_AUDIT': return 'bg-blue-100 text-blue-800';
      case 'POST_AUDIT': return 'bg-green-100 text-green-800';
      case 'COMPLIANCE': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const calculateProgress = (completed: number, total: number) => {
    return total > 0 ? Math.round((completed / total) * 100) : 0;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span className="flex items-center gap-2">
            <ClipboardList className="h-5 w-5" />
            Audit Checklists
          </span>
          <Button onClick={onCreateChecklist}>
            <Plus className="mr-2 h-4 w-4" />
            Create Checklist
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {checklists.map((checklist) => (
            <Card key={checklist.id} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      {checklist.title}
                      <Badge className={getStatusColor(checklist.status)}>
                        {checklist.status}
                      </Badge>
                    </CardTitle>
                    <p className="text-sm text-gray-500">Audit: {checklist.auditNo}</p>
                    {checklist.department && (
                      <p className="text-sm text-gray-500">Dept: {checklist.department}</p>
                    )}
                  </div>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => onViewChecklist(checklist.id)}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Badge className={getTypeColor(checklist.type)}>
                      {checklist.type.replace(/_/g, ' ')}
                    </Badge>
                    <div className="flex items-center gap-1">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <span className="text-sm">
                        {checklist.completedItems}/{checklist.totalItems}
                      </span>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>Progress</span>
                      <span>{calculateProgress(checklist.completedItems, checklist.totalItems)}%</span>
                    </div>
                    <Progress 
                      value={calculateProgress(checklist.completedItems, checklist.totalItems)} 
                      className="w-full" 
                    />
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
