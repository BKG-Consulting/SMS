"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { FileText, Plus, Eye } from "lucide-react";

interface AuditPlan {
  id: string;
  title: string;
  status: string;
  auditNo: string;
  findings: number;
  nonConformities: number;
  correctiveActions: number;
  progress: number;
}

interface AuditPlansProps {
  plans: AuditPlan[];
  onCreatePlan: () => void;
  onViewPlan: (planId: string) => void;
}

export default function AuditPlans({
  plans,
  onCreatePlan,
  onViewPlan
}: AuditPlansProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'DRAFT': return 'bg-gray-100 text-gray-800';
      case 'IN_PROGRESS': return 'bg-yellow-100 text-yellow-800';
      case 'COMPLETED': return 'bg-green-100 text-green-800';
      case 'CANCELLED': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Audit Plans
          </span>
          <Button onClick={onCreatePlan}>
            <Plus className="mr-2 h-4 w-4" />
            Create Plan
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {plans.map((plan) => (
            <Card key={plan.id} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      {plan.title}
                      <Badge className={getStatusColor(plan.status)}>
                        {plan.status}
                      </Badge>
                    </CardTitle>
                    <p className="text-sm text-gray-500">Audit: {plan.auditNo}</p>
                  </div>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => onViewPlan(plan.id)}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-4 gap-4 text-sm">
                  <div>
                    <span className="font-medium">Findings:</span> {plan.findings}
                  </div>
                  <div>
                    <span className="font-medium">Non-Conformities:</span> {plan.nonConformities}
                  </div>
                  <div>
                    <span className="font-medium">Actions:</span> {plan.correctiveActions}
                  </div>
                  <div>
                    <span className="font-medium">Progress:</span>
                    <Progress value={plan.progress} className="w-20 ml-2" />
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
