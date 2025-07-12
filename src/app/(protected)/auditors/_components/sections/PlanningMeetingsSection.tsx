import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar } from "lucide-react";
import PlanningMeetings from "../PlanningMeetings";
import { Skeleton } from "@/components/ui/skeleton";
import { useRouter } from 'next/navigation';

interface PlanningMeetingsSectionProps {
  meetings: any[];
  auditAssignments: any[];
  onCreateMeeting: () => void;
  loading?: boolean;
}

function PlanningMeetingsSkeleton() {
  return (
    <div className="rounded-lg border bg-white p-4">
      <div className="mb-4 h-6 w-1/3"><Skeleton className="h-6 w-1/3" /></div>
      <div className="space-y-2">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-8 w-full" />
        ))}
      </div>
    </div>
  );
}

export default function PlanningMeetingsSection({ meetings, auditAssignments, onCreateMeeting, loading }: PlanningMeetingsSectionProps) {
  const router = useRouter();
  const handleScheduleMeeting = () => {
    // Navigate to planning meetings page with ?autoOpenCreate=1 to trigger modal
    router.push('/auditors/planning-meetings?autoOpenCreate=1');
  };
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
            onClick={handleScheduleMeeting}
          >
            Schedule Meeting
          </Button>
        </CardTitle>
        <CardDescription>
          Manage and participate in audit planning meetings
        </CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
          <PlanningMeetingsSkeleton />
        ) : (
          <PlanningMeetings 
            meetings={meetings} 
            auditAssignments={auditAssignments}
            onCreateMeeting={onCreateMeeting}
          />
        )}
      </CardContent>
    </Card>
  );
} 