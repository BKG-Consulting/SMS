"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Calendar, 
  Target, 
  Plus,
  Play,
  Clock,
  StopCircle
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { type AuditAssignment } from "./utils/dataTransformers";

// Utility: is user team leader for assignment
function isUserTeamLeader(assignment: AuditAssignment) {
  return assignment.role === 'TEAM_LEADER';
}

interface QuickActionsProps {
  auditAssignments: AuditAssignment[];
  currentUser: any;
  onScheduleMeeting?: (auditAssignment: AuditAssignment) => void;
}

export default function QuickActions({ 
  auditAssignments, 
  currentUser,
  onScheduleMeeting 
}: QuickActionsProps) {
  const router = useRouter();
  const [loadingAuditId, setLoadingAuditId] = useState<string | null>(null);

  // Filter assignments where current user is team leader
  const teamLeaderAssignments = useMemo(() =>
    auditAssignments.filter(a => isUserTeamLeader(a)),
    [auditAssignments]
  );

  const handleScheduleMeeting = async (assignment: AuditAssignment) => {
    if (!onScheduleMeeting) return;
    setLoadingAuditId(assignment.auditId);
    try {
      await onScheduleMeeting(assignment);
    } finally {
      setLoadingAuditId(null);
    }
  };

  const handleStartOpeningMeeting = (assignment: AuditAssignment) => {
    router.push(`/audits/${assignment.programId}/${assignment.auditId}/opening-meeting`);
  };

  const handleCreateAuditPlan = (assignment: AuditAssignment) => {
    router.push(`/audits/${assignment.programId}/${assignment.auditId}/create-plan`);
  };

  const handleCreateAuditTimetable = (assignment: AuditAssignment) => {
    router.push(`/audits/${assignment.programId}/${assignment.auditId}/timetable`);
  };

  const handleStartClosingMeeting = (assignment: AuditAssignment) => {
    router.push(`/audits/${assignment.programId}/${assignment.auditId}/closing-meeting`);
  };

  // If no team leader assignments, show empty state
  if (teamLeaderAssignments.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            Quick Actions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-gray-500">
            <Target className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p className="font-medium mb-2">No Team Leader Assignments</p>
            <p className="text-sm">Quick actions will appear here when you're assigned as a team leader</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Target className="h-5 w-5" />
          Quick Actions
          <Badge variant="outline" className="ml-2">
            {teamLeaderAssignments.length} audit{teamLeaderAssignments.length !== 1 ? 's' : ''}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Schedule Planning Meeting */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-blue-600" />
              <h3 className="font-semibold text-base">Schedule Planning Meeting</h3>
            </div>
            <div className="space-y-2">
              {teamLeaderAssignments.slice(0, 3).map((assignment) => (
                <Button
                  key={`schedule-${assignment.id}`}
                  variant="outline"
                  size="sm"
                  className="w-full justify-start h-10"
                  onClick={() => handleScheduleMeeting(assignment)}
                  disabled={loadingAuditId === assignment.auditId}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  <div className="text-left">
                    <div className="font-medium">{assignment.auditNo}</div>
                    <div className="text-xs text-gray-500">
                      {assignment.type.replace(/_/g, ' ')}
                    </div>
                  </div>
                  {loadingAuditId === assignment.auditId && (
                    <span className="ml-2 animate-spin"><Clock className="h-4 w-4" /></span>
                  )}
                </Button>
              ))}
              {teamLeaderAssignments.length > 3 && (
                <p className="text-xs text-gray-500 text-center">
                  +{teamLeaderAssignments.length - 3} more audit{teamLeaderAssignments.length - 3 !== 1 ? 's' : ''}
                </p>
              )}
            </div>
          </div>

          {/* Start Opening Meeting */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Play className="h-5 w-5 text-green-600" />
              <h3 className="font-semibold text-base">Start Opening Meeting</h3>
            </div>
            <div className="space-y-2">
              {teamLeaderAssignments.slice(0, 3).map((assignment) => (
                <Button
                  key={`opening-${assignment.id}`}
                  variant="outline"
                  size="sm"
                  className="w-full justify-start h-10"
                  onClick={() => handleStartOpeningMeeting(assignment)}
                >
                  <Play className="h-4 w-4 mr-2" />
                  <div className="text-left">
                    <div className="font-medium">{assignment.auditNo}</div>
                    <div className="text-xs text-gray-500">
                      {assignment.type.replace(/_/g, ' ')}
                    </div>
                  </div>
                </Button>
              ))}
              {teamLeaderAssignments.length > 3 && (
                <p className="text-xs text-gray-500 text-center">
                  +{teamLeaderAssignments.length - 3} more audit{teamLeaderAssignments.length - 3 !== 1 ? 's' : ''}
                </p>
              )}
            </div>
          </div>

          {/* Start Closing Meeting */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <StopCircle className="h-5 w-5 text-purple-600" />
              <h3 className="font-semibold text-base">Start Closing Meeting</h3>
            </div>
            <div className="space-y-2">
              {teamLeaderAssignments.slice(0, 3).map((assignment) => (
                <Button
                  key={`closing-${assignment.id}`}
                  variant="outline"
                  size="sm"
                  className="w-full justify-start h-10"
                  onClick={() => handleStartClosingMeeting(assignment)}
                >
                  <StopCircle className="h-4 w-4 mr-2" />
                  <div className="text-left">
                    <div className="font-medium">{assignment.auditNo}</div>
                    <div className="text-xs text-gray-500">
                      {assignment.type.replace(/_/g, ' ')}
                    </div>
                  </div>
                </Button>
              ))}
              {teamLeaderAssignments.length > 3 && (
                <p className="text-xs text-gray-500 text-center">
                  +{teamLeaderAssignments.length - 3} more audit{teamLeaderAssignments.length - 3 !== 1 ? 's' : ''}
                </p>
              )}
            </div>
          </div>

          {/* Create Audit Plan */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Plus className="h-5 w-5 text-indigo-600" />
              <h3 className="font-semibold text-base">Create Audit Plan</h3>
            </div>
            <div className="space-y-2">
              {teamLeaderAssignments.slice(0, 3).map((assignment) => (
                <Button
                  key={`plan-${assignment.id}`}
                  variant="outline"
                  size="sm"
                  className="w-full justify-start h-10"
                  onClick={() => handleCreateAuditPlan(assignment)}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  <div className="text-left">
                    <div className="font-medium">{assignment.auditNo}</div>
                    <div className="text-xs text-gray-500">
                      {assignment.type.replace(/_/g, ' ')}
                    </div>
                  </div>
                </Button>
              ))}
              {teamLeaderAssignments.length > 3 && (
                <p className="text-xs text-gray-500 text-center">
                  +{teamLeaderAssignments.length - 3} more audit{teamLeaderAssignments.length - 3 !== 1 ? 's' : ''}
                </p>
              )}
            </div>
          </div>

          {/* Create Audit Timetable */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-orange-600" />
              <h3 className="font-semibold text-base">Create Audit Timetable</h3>
            </div>
            <div className="space-y-2">
              {teamLeaderAssignments.slice(0, 3).map((assignment) => (
                <Button
                  key={`timetable-${assignment.id}`}
                  variant="outline"
                  size="sm"
                  className="w-full justify-start h-10"
                  onClick={() => handleCreateAuditTimetable(assignment)}
                >
                  <Clock className="h-4 w-4 mr-2" />
                  <div className="text-left">
                    <div className="font-medium">{assignment.auditNo}</div>
                    <div className="text-xs text-gray-500">
                      {assignment.type.replace(/_/g, ' ')}
                    </div>
                  </div>
                </Button>
              ))}
              {teamLeaderAssignments.length > 3 && (
                <p className="text-xs text-gray-500 text-center">
                  +{teamLeaderAssignments.length - 3} more audit{teamLeaderAssignments.length - 3 !== 1 ? 's' : ''}
                </p>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
} 