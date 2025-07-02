import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar } from "lucide-react";
import PlanningMeetings from "../PlanningMeetings";

interface PlanningMeetingsSectionProps {
  meetings: any[];
  auditAssignments: any[];
  onCreateMeeting: () => void;
}

export default function PlanningMeetingsSection({ meetings, auditAssignments, onCreateMeeting }: PlanningMeetingsSectionProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Planning Meetings
          </span>
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => window.location.href = '/auditors/planning-meetings'}
          >
            View All Meetings
          </Button>
        </CardTitle>
        <CardDescription>
          Manage and participate in audit planning meetings
        </CardDescription>
      </CardHeader>
      <CardContent>
        <PlanningMeetings 
          meetings={meetings} 
          auditAssignments={auditAssignments}
          onCreateMeeting={onCreateMeeting}
        />
      </CardContent>
    </Card>
  );
} 