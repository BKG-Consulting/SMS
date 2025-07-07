import React, { memo, useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { 
  Calendar, 
  Clock, 
  Users, 
  ClipboardList, 
  UserCheck, 
  UserX, 
  Plus, 
  Trash2, 
  Play, 
  CheckCircle,
  Loader2,
  Edit3,
  Save,
  X
} from 'lucide-react';
import { PlanningMeeting, MeetingAttendance, MeetingAgenda } from '@/types/planningMeeting';
import { useAuthStore } from '@/store/authStore';
import { cn } from '@/lib/utils';

interface MeetingModalProps {
  meeting: PlanningMeeting | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onStart?: (meeting: PlanningMeeting) => void;
  onComplete?: (meeting: PlanningMeeting) => void;
  onJoin?: (meeting: PlanningMeeting) => void;
  onUpdateAttendance?: (meetingId: string, attendance: Partial<MeetingAttendance>) => void;
  onAddAgenda?: (meetingId: string, agenda: { agendaText: string; order: number }) => void;
  onDeleteAgenda?: (meetingId: string, agendaId: string) => void;
  onUpdateNotes?: (meetingId: string, notes: string) => void;
  loading?: boolean;
}

const MeetingModal = memo<MeetingModalProps>(({
  meeting,
  open,
  onOpenChange,
  onStart,
  onComplete,
  onJoin,
  onUpdateAttendance,
  onAddAgenda,
  onDeleteAgenda,
  onUpdateNotes,
  loading = false
}) => {
  const { user: currentUser } = useAuthStore();
  const [newAgendaItem, setNewAgendaItem] = useState('');
  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const [editedNotes, setEditedNotes] = useState('');
  const [isJoining, setIsJoining] = useState(false);

  const isCreator = meeting?.createdBy?.id === currentUser?.id;
  const isTeamLeader = meeting?.audit?.teamMembers?.some(
    (tm: any) => tm.userId === currentUser?.id && tm.role === 'TEAM_LEADER'
  );
  const canManage = isCreator || isTeamLeader;
  const isParticipant = meeting?.audit?.teamMembers?.some(
    (tm: any) => tm.userId === currentUser?.id
  );

  const currentAttendance = meeting?.attendances?.find(
    (att) => att.userId === currentUser?.id
  );

  const meetingDate = meeting ? new Date(meeting.scheduledAt) : new Date();
  const now = new Date();
  const isToday = meetingDate.toDateString() === now.toDateString();
  const isUpcoming = meetingDate > now;
  const canJoin = isToday && meeting?.status === 'ACTIVE' && isParticipant;

  useEffect(() => {
    if (meeting) {
      setEditedNotes(meeting.notes || '');
    }
  }, [meeting]);

  const handleJoinMeeting = async () => {
    if (!meeting || !onJoin) return;
    
    setIsJoining(true);
    try {
      await onJoin(meeting);
    } finally {
      setIsJoining(false);
    }
  };

  const handleAttendanceUpdate = (present: boolean) => {
    if (!meeting || !onUpdateAttendance || !currentUser) return;
    
    onUpdateAttendance(meeting.id, {
      userId: currentUser.id,
      present,
      remarks: present ? 'Self-registered present' : 'Self-registered absent'
    });
  };

  const handleAddAgenda = () => {
    if (!meeting || !onAddAgenda || !newAgendaItem.trim()) return;
    
    onAddAgenda(meeting.id, {
      agendaText: newAgendaItem.trim(),
      order: (meeting.agendas?.length || 0) + 1
    });
    setNewAgendaItem('');
  };

  const handleSaveNotes = () => {
    if (!meeting || !onUpdateNotes) return;
    
    onUpdateNotes(meeting.id, editedNotes);
    setIsEditingNotes(false);
  };

  const getStatusBadge = () => {
    if (meeting?.status === 'COMPLETED') {
      return <Badge className="bg-green-100 text-green-800">Completed</Badge>;
    }
    if (meeting?.status === 'CANCELLED') {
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

  if (!meeting) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Planning Meeting - {meeting.audit?.auditNo}
            {getStatusBadge()}
          </DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        ) : (
          <div className="space-y-6">
            {/* Meeting Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  Meeting Information
                  <div className="flex gap-2">
                    {canJoin && (
                      <Button
                        onClick={handleJoinMeeting}
                        disabled={isJoining}
                        className="flex items-center gap-2"
                      >
                        {isJoining ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Users className="h-4 w-4" />
                        )}
                        Join Meeting
                      </Button>
                    )}
                    {canManage && meeting.status === 'ACTIVE' && onStart && isToday && (
                      <Button
                        onClick={() => onStart(meeting)}
                        className="flex items-center gap-2"
                      >
                        <Play className="h-4 w-4" />
                        Start Meeting
                      </Button>
                    )}
                    {canManage && meeting.status === 'ACTIVE' && onComplete && (
                      <Button
                        variant="outline"
                        onClick={() => onComplete(meeting)}
                        className="flex items-center gap-2"
                      >
                        <CheckCircle className="h-4 w-4" />
                        Complete
                      </Button>
                    )}
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium">Scheduled Date</Label>
                    <p className="text-sm text-muted-foreground">
                      {meetingDate.toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Created By</Label>
                    <p className="text-sm text-muted-foreground">
                      {meeting.createdBy?.firstName} {meeting.createdBy?.lastName}
                    </p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Audit Program</Label>
                    <p className="text-sm text-muted-foreground">
                      {meeting.audit?.auditProgram?.title}
                    </p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Meeting Type</Label>
                    <p className="text-sm text-muted-foreground">
                      {meeting.type?.replace(/_/g, ' ').toLowerCase()}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Self-Registration Attendance */}
            {isParticipant && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <UserCheck className="h-5 w-5" />
                    Your Attendance
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {currentAttendance ? (
                    <div className="flex items-center gap-3 p-3 border rounded-lg">
                      {currentAttendance.present ? (
                        <UserCheck className="h-4 w-4 text-green-600" />
                      ) : (
                        <UserX className="h-4 w-4 text-red-600" />
                      )}
                      <span className={cn(
                        "font-medium",
                        currentAttendance.present ? "text-green-600" : "text-red-600"
                      )}>
                        You are marked as {currentAttendance.present ? 'Present' : 'Absent'}
                      </span>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleAttendanceUpdate(!currentAttendance.present)}
                      >
                        Change to {currentAttendance.present ? 'Absent' : 'Present'}
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <p className="text-sm text-muted-foreground">Please register your attendance:</p>
                      <div className="flex gap-2">
                        <Button
                          onClick={() => handleAttendanceUpdate(true)}
                          className="flex items-center gap-2"
                        >
                          <UserCheck className="h-4 w-4" />
                          I'm Present
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => handleAttendanceUpdate(false)}
                          className="flex items-center gap-2"
                        >
                          <UserX className="h-4 w-4" />
                          I'm Absent
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Attendance Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Attendance Summary ({meeting.attendances?.length || 0})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {meeting.attendances?.map((attendance) => (
                    <div key={attendance.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        {attendance.present ? (
                          <UserCheck className="h-4 w-4 text-green-600" />
                        ) : (
                          <UserX className="h-4 w-4 text-red-600" />
                        )}
                        <span className="font-medium">
                          {attendance.user?.firstName} {attendance.user?.lastName}
                        </span>
                        <Badge variant="outline" className={cn(
                          attendance.present ? "text-green-600" : "text-red-600"
                        )}>
                          {attendance.present ? 'Present' : 'Absent'}
                        </Badge>
                      </div>
                      {attendance.remarks && (
                        <span className="text-xs text-muted-foreground">
                          {attendance.remarks}
                        </span>
                      )}
                    </div>
                  ))}
                  {(!meeting.attendances || meeting.attendances.length === 0) && (
                    <div className="text-center py-4 text-muted-foreground">
                      <Users className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p>No attendance recorded yet</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Agenda */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ClipboardList className="h-5 w-5" />
                  Meeting Agenda ({meeting.agendas?.length || 0})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {meeting.agendas?.map((agenda) => (
                    <div key={agenda.id} className="flex items-center gap-3 p-3 border rounded-lg">
                      <div className="flex-shrink-0 w-8 h-8 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-medium">
                        {agenda.order}
                      </div>
                      <div className="flex-1">
                        <p className="font-medium">{agenda.agendaText}</p>
                      </div>
                      {canManage && onDeleteAgenda && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => onDeleteAgenda(meeting.id, agenda.id)}
                          className="text-red-500 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  ))}
                  
                  {canManage && onAddAgenda && (
                    <div className="flex gap-2 mt-4 p-3 border rounded-lg bg-muted/50">
                      <Input
                        placeholder="Add new agenda item..."
                        value={newAgendaItem}
                        onChange={(e) => setNewAgendaItem(e.target.value)}
                        onKeyPress={(e) => {
                          if (e.key === 'Enter' && newAgendaItem.trim()) {
                            handleAddAgenda();
                          }
                        }}
                        className="flex-1"
                      />
                      <Button 
                        onClick={handleAddAgenda}
                        disabled={!newAgendaItem.trim()}
                        size="sm"
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                  
                  {(!meeting.agendas || meeting.agendas.length === 0) && (
                    <div className="text-center py-4 text-muted-foreground">
                      <ClipboardList className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p>No agenda items yet</p>
                      {canManage && (
                        <p className="text-sm">Add agenda items using the form above</p>
                      )}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Notes */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  Meeting Notes
                  {canManage && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setIsEditingNotes(!isEditingNotes)}
                    >
                      {isEditingNotes ? <X className="h-4 w-4" /> : <Edit3 className="h-4 w-4" />}
                    </Button>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {isEditingNotes ? (
                  <div className="space-y-2">
                    <Textarea
                      value={editedNotes}
                      onChange={(e) => setEditedNotes(e.target.value)}
                      placeholder="Add meeting notes..."
                      className="min-h-[100px]"
                    />
                    <div className="flex gap-2">
                      <Button size="sm" onClick={handleSaveNotes}>
                        <Save className="h-4 w-4 mr-2" />
                        Save
                      </Button>
                      <Button 
                        size="sm" 
                        variant="outline" 
                        onClick={() => {
                          setIsEditingNotes(false);
                          setEditedNotes(meeting.notes || '');
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 bg-muted/50 rounded border min-h-[100px]">
                    {meeting.notes || "No notes recorded yet."}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
});

MeetingModal.displayName = 'MeetingModal';

export default MeetingModal; 