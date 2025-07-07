import React, { memo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Calendar, 
  Clock, 
  Users, 
  ClipboardList, 
  Eye, 
  Play, 
  CheckCircle,
  XCircle,
  Trash2,
  MoreHorizontal
} from 'lucide-react';
import { PlanningMeeting } from '@/types/planningMeeting';
import { utcToEatDisplay } from '@/utils/timezoneUtils';
import { cn } from '@/lib/utils';

interface MeetingCardProps {
  meeting: PlanningMeeting;
  currentUserId: string;
  onView: (meeting: PlanningMeeting) => void;
  onStart?: (meeting: PlanningMeeting) => void;
  onComplete?: (meeting: PlanningMeeting) => void;
  onDelete?: (meeting: PlanningMeeting) => void;
  className?: string;
}

const MeetingCard = memo<MeetingCardProps>(({
  meeting,
  currentUserId,
  onView,
  onStart,
  onComplete,
  onDelete,
  className
}) => {
  const isCreator = meeting.createdBy?.id === currentUserId;
  const isTeamLeader = meeting.audit?.teamMembers?.some(
    (tm: any) => tm.userId === currentUserId && tm.role === 'TEAM_LEADER'
  );
  const canManage = isCreator || isTeamLeader;

  const meetingDate = new Date(meeting.scheduledAt);
  const now = new Date();
  const isUpcoming = meetingDate > now;
  const isToday = meetingDate.toDateString() === now.toDateString();
  const isPast = meetingDate < now;

  const getStatusBadge = () => {
    if (meeting.status === 'COMPLETED') {
      return <Badge variant="secondary" className="bg-green-100 text-green-800">Completed</Badge>;
    }
    if (meeting.status === 'CANCELLED') {
      return <Badge variant="destructive">Cancelled</Badge>;
    }
    if (isToday) {
      return <Badge className="bg-blue-100 text-blue-800">Today</Badge>;
    }
    if (isUpcoming) {
      return <Badge variant="outline" className="text-blue-600">Upcoming</Badge>;
    }
    return <Badge variant="outline">Past</Badge>;
  };

  const getActionButton = () => {
    if (meeting.status === 'COMPLETED') {
      return (
        <Button variant="outline" size="sm" className="w-full">
          <CheckCircle className="mr-2 h-4 w-4" />
          Completed
        </Button>
      );
    }

    if (meeting.status === 'CANCELLED') {
      return (
        <Button variant="outline" size="sm" className="w-full" disabled>
          <XCircle className="mr-2 h-4 w-4" />
          Cancelled
        </Button>
      );
    }

    if (isToday && canManage && onStart) {
      return (
        <Button onClick={() => onStart(meeting)} className="w-full">
          <Play className="mr-2 h-4 w-4" />
          Start Meeting
        </Button>
      );
    }

    if (isToday) {
      return (
        <Button onClick={() => onView(meeting)} className="w-full">
          <Eye className="mr-2 h-4 w-4" />
          Join Meeting
        </Button>
      );
    }

    return (
      <Button onClick={() => onView(meeting)} variant="outline" className="w-full">
        <Eye className="mr-2 h-4 w-4" />
        View Details
      </Button>
    );
  };

  const meetingDateDisplay = utcToEatDisplay(meeting.scheduledAt, 'yyyy-MM-dd HH:mm');
  const attendeesCount = meeting.attendances?.length || 0;
  const agendaCount = meeting.agendas?.length || 0;

  return (
    <Card className={cn(
      "hover:shadow-lg transition-all duration-200 group",
      isToday && "ring-2 ring-blue-200 bg-blue-50/50",
      className
    )}>
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start">
          <div className="flex-1 min-w-0">
            <CardTitle className="text-lg truncate">
              {meeting.audit?.auditNo || 'Unknown Audit'}
            </CardTitle>
            <p className="text-sm text-muted-foreground truncate">
              {meeting.audit?.auditProgram?.title || 'Unknown Program'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {getStatusBadge()}
            {canManage && onDelete && (
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-red-500 hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(meeting);
                }}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        <div className="flex items-center gap-2 text-sm">
          <Calendar className="h-4 w-4 text-muted-foreground" />
          <span className="text-muted-foreground">
            {meetingDateDisplay}
          </span>
        </div>

        <div className="flex items-center gap-2 text-sm">
          <Clock className="h-4 w-4 text-muted-foreground" />
          <span className="text-muted-foreground">
            {meeting.type?.replace(/_/g, ' ').toLowerCase() || 'planning'} meeting
          </span>
        </div>

        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-muted-foreground" />
            <span className="text-muted-foreground">{attendeesCount} attendees</span>
          </div>
          <div className="flex items-center gap-2">
            <ClipboardList className="h-4 w-4 text-muted-foreground" />
            <span className="text-muted-foreground">{agendaCount} agenda items</span>
          </div>
        </div>

        {meeting.notes && (
          <div className="text-sm text-muted-foreground line-clamp-2">
            {meeting.notes}
          </div>
        )}

        <div className="pt-2">
          {getActionButton()}
        </div>

        {canManage && meeting.status === 'ACTIVE' && onComplete && (
          <Button
            variant="outline"
            size="sm"
            className="w-full"
            onClick={() => onComplete(meeting)}
          >
            <CheckCircle className="mr-2 h-4 w-4" />
            Complete Meeting
          </Button>
        )}
      </CardContent>
    </Card>
  );
});

MeetingCard.displayName = 'MeetingCard';

export default MeetingCard; 