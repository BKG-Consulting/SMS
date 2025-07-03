"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Calendar, 
  Target, 
  FileText, 
  AlertTriangle,
  Plus,
  Play,
  Users
} from "lucide-react";
import { useRouter } from "next/navigation";

interface AuditAssignment {
  id: string;
  auditNo: string;
  type: string;
  programTitle: string;
  status: string;
  role: 'TEAM_LEADER' | 'TEAM_MEMBER';
  startDate: string;
  endDate: string;
  progress: number;
  auditId: string;
  programId: string;
}

interface QuickActionsProps {
  auditAssignments: AuditAssignment[];
  onScheduleMeeting?: (auditAssignment: AuditAssignment) => void;
}

export default function QuickActions({ 
  auditAssignments, 
  onScheduleMeeting 
}: QuickActionsProps) {
  const router = useRouter();

  console.log('🔍 QuickActions: Received auditAssignments:', auditAssignments);

  // Filter team leader assignments
  const teamLeaderAssignments = auditAssignments.filter(
    assignment => assignment.role === 'TEAM_LEADER'
  );

  console.log('🔍 QuickActions: Team leader assignments:', teamLeaderAssignments);

  // Filter team member assignments
  const teamMemberAssignments = auditAssignments.filter(
    assignment => assignment.role === 'TEAM_MEMBER'
  );

  const handleScheduleMeeting = (assignment: AuditAssignment) => {
    console.log('🔍 QuickActions: handleScheduleMeeting called with:', assignment);
    if (onScheduleMeeting) {
      console.log('🔍 QuickActions: Calling onScheduleMeeting...');
      onScheduleMeeting(assignment);
    } else {
      console.log('🔍 QuickActions: onScheduleMeeting is not provided!');
    }
  };

  const handleStartExecution = (assignment: AuditAssignment) => {
    router.push(`/audits/${assignment.programId}/${assignment.auditId}/execution`);
  };

  const handleViewAudit = (assignment: AuditAssignment) => {
    router.push(`/audits/${assignment.programId}/${assignment.auditId}`);
  };

  const handleViewPlanningMeetings = () => {
    router.push('/auditors/planning-meetings');
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Target className="h-5 w-5" />
          Quick Actions
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Schedule Meeting - Team Leaders */}
          {teamLeaderAssignments.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-blue-600" />
                <h3 className="font-medium text-sm">Schedule Planning Meeting</h3>
                <Badge variant="outline" className="text-xs">
                  {teamLeaderAssignments.length} audits
                </Badge>
              </div>
              <div className="space-y-2">
                {teamLeaderAssignments.slice(0, 3).map((assignment) => (
                  <Button
                    key={assignment.id}
                    variant="outline"
                    size="sm"
                    className="w-full justify-start"
                    onClick={() => {
                      console.log('🔍 QuickActions: Button clicked for assignment:', assignment);
                      handleScheduleMeeting(assignment);
                    }}
                  >
                    <Plus className="h-3 w-3 mr-2" />
                    {String(assignment.auditNo || '')} - {String(assignment.type || '').replace(/_/g, ' ')}
                  </Button>
                ))}
                {teamLeaderAssignments.length > 3 && (
                  <p className="text-xs text-gray-500">
                    +{teamLeaderAssignments.length - 3} more audits
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Start Execution - Team Leaders */}
          {teamLeaderAssignments.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Play className="h-4 w-4 text-green-600" />
                <h3 className="font-medium text-sm">Start Audit Execution</h3>
                <Badge variant="outline" className="text-xs">
                  {teamLeaderAssignments.length} audits
                </Badge>
              </div>
              <div className="space-y-2">
                {teamLeaderAssignments.slice(0, 3).map((assignment) => (
                  <Button
                    key={assignment.id}
                    variant="outline"
                    size="sm"
                    className="w-full justify-start"
                    onClick={() => handleStartExecution(assignment)}
                  >
                    <Play className="h-3 w-3 mr-2" />
                    {String(assignment.auditNo || '')} - {String(assignment.type || '').replace(/_/g, ' ')}
                  </Button>
                ))}
                {teamLeaderAssignments.length > 3 && (
                  <p className="text-xs text-gray-500">
                    +{teamLeaderAssignments.length - 3} more audits
                  </p>
                )}
              </div>
            </div>
          )}

          {/* View Planning Meetings */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-purple-600" />
              <h3 className="font-medium text-sm">Planning Meetings</h3>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="w-full justify-start"
              onClick={handleViewPlanningMeetings}
            >
              <Calendar className="h-3 w-3 mr-2" />
              View All Meetings
            </Button>
          </div>

          {/* View Audit Details */}
          {auditAssignments.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-orange-600" />
                <h3 className="font-medium text-sm">View Audit Details</h3>
                <Badge variant="outline" className="text-xs">
                  {auditAssignments.length} total
                </Badge>
              </div>
              <div className="space-y-2">
                {auditAssignments.slice(0, 3).map((assignment) => (
                  <Button
                    key={assignment.id}
                    variant="outline"
                    size="sm"
                    className="w-full justify-start"
                    onClick={() => handleViewAudit(assignment)}
                  >
                    <FileText className="h-3 w-3 mr-2" />
                    {String(assignment.auditNo || '')} - {String(assignment.type || '').replace(/_/g, ' ')}
                  </Button>
                ))}
                {auditAssignments.length > 3 && (
                  <p className="text-xs text-gray-500">
                    +{auditAssignments.length - 3} more audits
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Create Audit Plan - Team Leaders */}
          {teamLeaderAssignments.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Plus className="h-4 w-4 text-indigo-600" />
                <h3 className="font-medium text-sm">Create Audit Plan</h3>
                <Badge variant="outline" className="text-xs">
                  {teamLeaderAssignments.length} audits
                </Badge>
              </div>
              <div className="space-y-2">
                {teamLeaderAssignments.slice(0, 3).map((assignment) => (
                  <Button
                    key={assignment.id + "-create-plan"}
                    variant="outline"
                    size="sm"
                    className="w-full justify-start"
                    onClick={() => router.push(`/audits/${assignment.programId}/${assignment.auditId}/create-plan`)}
                  >
                    <Plus className="h-3 w-3 mr-2" />
                    {String(assignment.auditNo || '')} - {String(assignment.type || '').replace(/_/g, ' ')}
                  </Button>
                ))}
                {teamLeaderAssignments.length > 3 && (
                  <p className="text-xs text-gray-500">
                    +{teamLeaderAssignments.length - 3} more audits
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Create Audit Timetable - Team Leaders */}
          {teamLeaderAssignments.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-indigo-600" />
                <h3 className="font-medium text-sm">Create Audit Timetable</h3>
                <Badge variant="outline" className="text-xs">
                  {teamLeaderAssignments.length} audits
                </Badge>
              </div>
              <div className="space-y-2">
                {teamLeaderAssignments.slice(0, 3).map((assignment) => (
                  <Button
                    key={assignment.id + '-timetable'}
                    variant="outline"
                    size="sm"
                    className="w-full justify-start"
                    onClick={() => router.push(`/audits/${assignment.programId}/${assignment.auditId}/timetable`)}
                  >
                    <Calendar className="h-3 w-3 mr-2" />
                    {String(assignment.auditNo || '')} - {String(assignment.type || '').replace(/_/g, ' ')}
                  </Button>
                ))}
                {teamLeaderAssignments.length > 3 && (
                  <p className="text-xs text-gray-500">
                    +{teamLeaderAssignments.length - 3} more audits
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Start Opening Meeting - Team Leaders */}
          {teamLeaderAssignments.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Play className="h-4 w-4 text-indigo-600" />
                <h3 className="font-medium text-sm">Start Opening Meeting</h3>
                <Badge variant="outline" className="text-xs">
                  {teamLeaderAssignments.length} audits
                </Badge>
              </div>
              <div className="space-y-2">
                {teamLeaderAssignments.slice(0, 3).map((assignment) => (
                  <Button
                    key={assignment.id + '-opening'}
                    variant="outline"
                    size="sm"
                    className="w-full justify-start"
                    onClick={() => router.push(`/audits/${assignment.programId}/${assignment.auditId}/opening-meeting`)}
                  >
                    <Play className="h-3 w-3 mr-2" />
                    {String(assignment.auditNo || '')} - {String(assignment.type || '').replace(/_/g, ' ')}
                  </Button>
                ))}
                {teamLeaderAssignments.length > 3 && (
                  <p className="text-xs text-gray-500">
                    +{teamLeaderAssignments.length - 3} more audits
                  </p>
                )}
              </div>
            </div>
          )}

          {/* No Assignments */}
          {auditAssignments.length === 0 && (
            <div className="col-span-full text-center py-8 text-gray-500">
              <Target className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No audit assignments found</p>
              <p className="text-sm">You'll see quick actions here once you're assigned to audits</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
} 