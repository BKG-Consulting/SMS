"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Play, 
  FileText, 
  AlertTriangle, 
  CheckCircle, 
  ClipboardList,
  Users,
  Calendar,
  Target,
  Loader2
} from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";

interface AuditExecutionProps {
  auditAssignments: any[];
}

export default function AuditExecution({ auditAssignments }: AuditExecutionProps) {
  const router = useRouter();
  const { user: currentUser } = useAuthStore();
  const [isLoading, setIsLoading] = useState(false);

  // Filter team leader assignments
  const teamLeaderAssignments = auditAssignments.filter((assignment: any) => 
    assignment.role === 'TEAM_LEADER'
  );

  const handleStartExecution = (auditId: string, programId: string) => {
    setIsLoading(true);
    try {
      // Navigate to the audit execution page
      router.push(`/audits/${programId}/${auditId}/execution`);
    } catch (error) {
      toast.error("Failed to start audit execution");
    } finally {
      setIsLoading(false);
    }
  };

  const handleViewAudit = (auditId: string, programId: string) => {
    router.push(`/audits/${programId}/${auditId}`);
  };

  const getExecutionStatus = (assignment: any) => {
    // Determine execution status based on audit progress
    const progress = assignment.progress || 0;
    
    if (progress === 0) return { status: "Not Started", color: "bg-gray-500" };
    if (progress < 25) return { status: "Planning", color: "bg-blue-500" };
    if (progress < 50) return { status: "In Progress", color: "bg-yellow-500" };
    if (progress < 75) return { status: "Review", color: "bg-orange-500" };
    if (progress < 100) return { status: "Finalizing", color: "bg-purple-500" };
    return { status: "Completed", color: "bg-green-500" };
  };

  if (teamLeaderAssignments.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Play className="h-5 w-5" />
            Audit Execution
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-gray-500">
            <Play className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No team leader assignments found</p>
            <p className="text-sm">You need to be assigned as a team leader to manage audit execution</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Play className="h-5 w-5" />
          Audit Execution
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {teamLeaderAssignments.map((assignment: any) => {
            const executionStatus = getExecutionStatus(assignment);
            
            return (
              <Card key={assignment.id} className="hover:shadow-md transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-lg">{assignment.auditNo}</CardTitle>
                      <p className="text-sm text-gray-500">{assignment.programTitle}</p>
                    </div>
                    <Badge 
                      variant="outline" 
                      className={`text-xs ${executionStatus.color} text-white`}
                    >
                      {executionStatus.status}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {/* Progress Bar */}
                    <div>
                      <div className="flex justify-between text-sm mb-1">
                        <span>Progress</span>
                        <span>{assignment.progress || 0}%</span>
                      </div>
                      <Progress value={assignment.progress || 0} className="h-2" />
                    </div>

                    {/* Audit Details */}
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4" />
                        <span>Start: {new Date(assignment.startDate).toLocaleDateString()}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Target className="h-4 w-4" />
                        <span>Type: {assignment.type}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4" />
                        <span>Team: {assignment.teamMembers?.length || 0} members</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4" />
                        <span>Status: {assignment.status}</span>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-2 pt-2">
                      <Button
                        size="sm"
                        onClick={() => handleStartExecution(assignment.id, assignment.auditProgramId)}
                        disabled={isLoading}
                        className="flex-1"
                      >
                        {isLoading ? (
                          <>
                            <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                            Loading...
                          </>
                        ) : (
                          <>
                            <Play className="mr-1 h-3 w-3" />
                            Start Execution
                          </>
                        )}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleViewAudit(assignment.id, assignment.auditProgramId)}
                      >
                        <Target className="mr-1 h-3 w-3" />
                        View Details
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
} 