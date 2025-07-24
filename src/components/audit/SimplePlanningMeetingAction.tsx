"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { 
  Users, 
  FileText,
  Plus,
  CheckCircle,
  Clock,
  Calendar,
  UserCheck,
  ClipboardList
} from "lucide-react";
import { toast } from "sonner";
import { planningMeetingService } from "@/api/planningMeetingService";
import { useAuthStore } from "@/store/authStore";
import { MeetingAttendance, MeetingAgenda } from "@/types/planningMeeting";

interface TeamMember {
  user: { id: string; firstName: string; lastName: string; email: string };
  role: string;
}

interface SimplePlanningMeetingActionProps {
  auditId: string;
  programId: string;
  auditNo: string;
  auditTitle?: string;
  teamMembers: TeamMember[];
  onMeetingUpdated?: () => void;
}

interface MeetingData {
  id?: string;
  status: 'DRAFT' | 'IN_PROGRESS' | 'COMPLETED';
  agendaItems: string[];
  attendance: Array<{
    userId: string;
    present: boolean;
    role: string;
    remarks?: string;
  }>;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export default function SimplePlanningMeetingAction({
  auditId,
  programId,
  auditNo,
  auditTitle,
  teamMembers,
  onMeetingUpdated
}: SimplePlanningMeetingActionProps) {
  const { user } = useAuthStore();
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [existingMeeting, setExistingMeeting] = useState<MeetingData | null>(null);
  const [agendaItems, setAgendaItems] = useState<string[]>(['']);
  const [attendance, setAttendance] = useState<Record<string, boolean>>({});
  const [notes, setNotes] = useState('');

  // Check if user is team leader
  const isTeamLeader = teamMembers.some(
    tm => tm.user.id === user?.id && tm.role === 'TEAM_LEADER'
  );

  // Initialize attendance tracking
  useEffect(() => {
    const initialAttendance: Record<string, boolean> = {};
    teamMembers.forEach(member => {
      initialAttendance[member.user.id] = false;
    });
    setAttendance(initialAttendance);
  }, [teamMembers]);

  // Check for existing meeting
  useEffect(() => {
    const checkExistingMeeting = async () => {
      try {
        const response = await planningMeetingService.getPlanningMeetingForAudit(auditId);
        if (response.meeting) {
          setExistingMeeting({
            id: response.meeting.id,
            status: response.meeting.status as any,
            agendaItems: Array.isArray(response.meeting.agendas)
              ? response.meeting.agendas.map((a: MeetingAgenda) => a.agendaText)
              : [],
            attendance: Array.isArray(response.meeting.attendances)
              ? response.meeting.attendances.map((a: MeetingAttendance) => {
                  const member = teamMembers.find(tm => tm.user.id === a.userId);
                  return {
                    userId: a.userId,
                    present: a.present,
                    role: member?.role || 'TEAM_MEMBER', // <-- infer from teamMembers
                    remarks: a.remarks
                  };
                })
              : [],
            notes: response.meeting.notes || '',
            createdAt: response.meeting.createdAt,
            updatedAt: response.meeting.updatedAt
          });
        }
      } catch (error) {
        console.error('Error checking existing meeting:', error);
      }
    };

    checkExistingMeeting();
  }, [auditId]);

  // Load existing meeting data when opening
  useEffect(() => {
    if (isOpen && existingMeeting) {
      setAgendaItems(existingMeeting.agendaItems.length > 0 ? existingMeeting.agendaItems : ['']);
      setNotes(existingMeeting.notes || '');
      
      // Load existing attendance
      const attendanceMap: Record<string, boolean> = {};
      teamMembers.forEach(member => {
        const existingAttendance = existingMeeting.attendance.find(a => a.userId === member.user.id);
        attendanceMap[member.user.id] = existingAttendance?.present || false;
      });
      setAttendance(attendanceMap);
    }
  }, [isOpen, existingMeeting, teamMembers]);

  if (!isTeamLeader) {
    return null; // Only show to team leaders
  }

  const handleAddAgendaItem = () => {
    setAgendaItems([...agendaItems, '']);
  };

  const handleAgendaChange = (index: number, value: string) => {
    const updated = [...agendaItems];
    updated[index] = value;
    setAgendaItems(updated);
  };

  const handleRemoveAgendaItem = (index: number) => {
    if (agendaItems.length > 1) {
      setAgendaItems(agendaItems.filter((_, i) => i !== index));
    }
  };

  const handleAttendanceChange = (userId: string, present: boolean) => {
    setAttendance(prev => ({ ...prev, [userId]: present }));
  };

  const handleCreateMeeting = async () => {
    setLoading(true);
    try {
      const meetingData = {
        auditId,
        scheduledAtLocal: new Date().toISOString(), // You may want to use a real scheduled date/time
        type: "PLANNING" as "PLANNING", // <-- fix type here
        notes,
        agendaItems: agendaItems.filter(item => item.trim()),
        attendance: Object.entries(attendance).map(([userId, present]) => {
          const member = teamMembers.find(tm => tm.user.id === userId);
          return {
            userId,
            present,
            role: member?.role || 'TEAM_MEMBER'
          };
        })
      };

      await planningMeetingService.createPlanningMeeting(auditId, meetingData);
      toast.success('Planning meeting created successfully!');
      setIsOpen(false);
      onMeetingUpdated?.();

      // Refresh meeting data
      const response = await planningMeetingService.getPlanningMeetingForAudit(auditId);
      if (response.meeting) {
        setExistingMeeting({
          id: response.meeting.id,
          status: response.meeting.status as any,
          agendaItems: Array.isArray(response.meeting.agendas)
            ? response.meeting.agendas.map((a: MeetingAgenda) => a.agendaText)
            : [],
          attendance: Array.isArray(response.meeting.attendances)
            ? response.meeting.attendances.map((a: MeetingAttendance) => {
                const member = teamMembers.find(tm => tm.user.id === a.userId);
                return {
                  userId: a.userId,
                  present: a.present,
                  role: member?.role || 'TEAM_MEMBER', // <-- infer from teamMembers
                  remarks: a.remarks
                };
              })
            : [],
          notes: response.meeting.notes || '',
          createdAt: response.meeting.createdAt,
          updatedAt: response.meeting.updatedAt
        });
      }
    } catch (error) {
      console.error('Error creating meeting:', error);
      toast.error('Failed to create planning meeting');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateMeeting = async () => {
    if (!existingMeeting?.id) return;
    
    setLoading(true);
    try {
      const updateData = {
        agendaItems: agendaItems.filter(item => item.trim()),
        notes,
        attendance: Object.entries(attendance).map(([userId, present]) => {
          const member = teamMembers.find(tm => tm.user.id === userId);
          return {
            userId,
            present,
            role: member?.role || 'TEAM_MEMBER'
          };
        })
      };

      await planningMeetingService.updatePlanningMeeting(existingMeeting.id, updateData);
      toast.success('Planning meeting updated successfully!');
      setIsOpen(false);
      onMeetingUpdated?.();
    } catch (error) {
      console.error('Error updating meeting:', error);
      toast.error('Failed to update planning meeting');
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteMeeting = async () => {
    if (!existingMeeting?.id) return;
    
    setLoading(true);
    try {
      await planningMeetingService.completePlanningMeeting(existingMeeting.id);
      toast.success('Planning meeting completed!');
      setIsOpen(false);
      onMeetingUpdated?.();
    } catch (error) {
      console.error('Error completing meeting:', error);
      toast.error('Failed to complete planning meeting');
    } finally {
      setLoading(false);
    }
  };

  const buttonText = existingMeeting ? 'Planning Meeting' : 'Create Meeting';
  const buttonIcon = existingMeeting ? <FileText className="h-4 w-4" /> : <Plus className="h-4 w-4" />;
  const buttonVariant = existingMeeting?.status === 'COMPLETED' ? 'outline' : 'default';

  return (
    <>
      <Button
        variant={buttonVariant}
        size="sm"
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2"
      >
        {buttonIcon}
        {buttonText}
        {existingMeeting && (
          <Badge 
            variant={existingMeeting.status === 'COMPLETED' ? 'secondary' : 'default'}
            className="ml-2 text-xs"
          >
            {existingMeeting.status === 'COMPLETED' ? 'Completed' : 'Active'}
          </Badge>
        )}
      </Button>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Planning Meeting - Audit #{auditNo}
              {auditTitle && <span className="text-sm text-gray-600">({auditTitle})</span>}
            </DialogTitle>
          </DialogHeader>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left Column - Attendance */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <UserCheck className="h-5 w-5" />
                  Attendance ({Object.values(attendance).filter(Boolean).length}/{teamMembers.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {teamMembers.map((member) => (
                  <div key={member.user.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex-1">
                      <p className="font-medium">{member.user.firstName} {member.user.lastName}</p>
                      <div className="flex items-center gap-2">
                        <Badge variant={member.role === 'TEAM_LEADER' ? 'default' : 'secondary'}>
                          {member.role.replace('_', ' ')}
                        </Badge>
                        <span className="text-sm text-gray-600">{member.user.email}</span>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id={`attendance-${member.user.id}`}
                        checked={attendance[member.user.id] || false}
                        onCheckedChange={(checked) => 
                          handleAttendanceChange(member.user.id, checked as boolean)
                        }
                      />
                      <Label 
                        htmlFor={`attendance-${member.user.id}`}
                        className={`text-sm ${attendance[member.user.id] ? 'text-green-600 font-medium' : 'text-gray-500'}`}
                      >
                        {attendance[member.user.id] ? 'Present' : 'Absent'}
                      </Label>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Right Column - Agenda & Notes */}
            <div className="space-y-6">
              {/* Agenda Items */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <ClipboardList className="h-5 w-5" />
                    Meeting Agenda
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {agendaItems.map((item, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <span className="text-sm font-medium w-8">{index + 1}.</span>
                      <Textarea
                        value={item}
                        onChange={(e) => handleAgendaChange(index, e.target.value)}
                        placeholder="Enter agenda item..."
                        className="flex-1 min-h-[60px]"
                      />
                      {agendaItems.length > 1 && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleRemoveAgendaItem(index)}
                          className="shrink-0"
                        >
                          Remove
                        </Button>
                      )}
                    </div>
                  ))}
                  <Button
                    variant="outline"
                    onClick={handleAddAgendaItem}
                    className="w-full"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Agenda Item
                  </Button>
                </CardContent>
              </Card>

              {/* Meeting Notes */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <FileText className="h-5 w-5" />
                    Meeting Notes
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Record meeting notes, decisions, action items..."
                    className="min-h-[120px]"
                  />
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-between pt-6 border-t">
            <div className="flex items-center gap-2 text-sm text-gray-600">
              {existingMeeting && (
                <>
                  <Clock className="h-4 w-4" />
                  {existingMeeting.status === 'COMPLETED' ? 'Completed' : 'In Progress'}
                  {existingMeeting.updatedAt && (
                    <span className="ml-2">
                      Last updated: {new Date(existingMeeting.updatedAt).toLocaleDateString()}
                    </span>
                  )}
                </>
              )}
            </div>
            
            <div className="flex items-center gap-3">
              <Button variant="outline" onClick={() => setIsOpen(false)}>
                Cancel
              </Button>
              
              {existingMeeting ? (
                <div className="flex gap-2">
                  <Button 
                    onClick={handleUpdateMeeting}
                    disabled={loading}
                    className="flex items-center gap-2"
                  >
                    <CheckCircle className="h-4 w-4" />
                    {loading ? 'Updating...' : 'Update Meeting'}
                  </Button>
                  
                  {existingMeeting.status !== 'COMPLETED' && (
                    <Button 
                      onClick={handleCompleteMeeting}
                      disabled={loading}
                      variant="secondary"
                      className="flex items-center gap-2"
                    >
                      <CheckCircle className="h-4 w-4" />
                      Complete Meeting
                    </Button>
                  )}
                </div>
              ) : (
                <Button 
                  onClick={handleCreateMeeting}
                  disabled={loading}
                  className="flex items-center gap-2"
                >
                  <Plus className="h-4 w-4" />
                  {loading ? 'Creating...' : 'Create Meeting'}
                </Button>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
