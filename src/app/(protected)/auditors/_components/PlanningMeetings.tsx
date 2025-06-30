"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Calendar, 
  Plus, 
  Clock, 
  Users, 
  ClipboardList, 
  Eye, 
  Trash2, 
  Loader2,
  UserCheck,
  UserX,
  Plus as PlusIcon,
  CheckCircle,
  XCircle,
  Play
} from "lucide-react";
import { toast } from "sonner";
import { useAuditPlanningMeeting } from "@/hooks/useAuditPlanningMeeting";
import { useAuthStore } from "@/store/authStore";
import { eatLocalToUtc, utcToEatDisplay } from '@/utils/timezoneUtils';
import { toZonedTime } from 'date-fns-tz';
import { useRouter } from "next/navigation";

interface PlanningMeeting {
  id: string;
  scheduledAt: string;
  auditNo: string;
  programTitle: string;
  attendees: number;
  agendaItems: number;
  notes?: string;
  auditId: string;
  programId: string;
  status?: 'UPCOMING' | 'ACTIVE' | 'COMPLETED';
  createdBy?: {
    id: string;
    firstName: string;
    lastName: string;
  };
}

interface PlanningMeetingsProps {
  meetings: PlanningMeeting[];
  onCreateMeeting: () => void;
  auditAssignments: any[];
}

const EAT_TIMEZONE = 'Africa/Nairobi';

export default function PlanningMeetings({
  meetings,
  onCreateMeeting,
  auditAssignments
}: PlanningMeetingsProps) {
  const { user: currentUser, accessToken } = useAuthStore();
  const router = useRouter();
  const [selectedMeeting, setSelectedMeeting] = useState<PlanningMeeting | null>(null);
  const [isMeetingModalOpen, setIsMeetingModalOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedProgram, setSelectedProgram] = useState("");
  const [selectedAudit, setSelectedAudit] = useState("");
  const [newAgendaItem, setNewAgendaItem] = useState("");
  
  // Meeting form state
  const [meetingForm, setMeetingForm] = useState({
    scheduledAt: "",
    notes: ""
  });

  // Enhanced meeting data from hook
  const {
    meeting: detailedMeeting,
    attendances,
    agendas,
    loading: hookLoading,
    createMeeting,
    updateMeeting,
    addOrUpdateAttendance,
    addAgendaItem,
    deleteAgendaItem,
    fetchMeeting
  } = useAuditPlanningMeeting(accessToken || '');

  // Check if current user is team leader for the selected meeting
  const isTeamLeader = selectedMeeting && currentUser?.auditAssignments?.some(
    (assignment: any) => assignment.auditId === selectedMeeting.auditId && assignment.role === 'TEAM_LEADER'
  );

  // Check if current user is a team member for the selected meeting
  const isTeamMember = selectedMeeting && currentUser?.auditAssignments?.some(
    (assignment: any) => assignment.auditId === selectedMeeting.auditId
  );

  // Get current user's attendance status
  const currentUserAttendance = attendances.find(
    (attendance: any) => attendance.userId === currentUser?.id
  );

  // Get unique programs and audits for selection
  const userAssignments = currentUser?.auditAssignments || [];
  const programs = [...new Set(userAssignments.map((a: any) => a.programId))];
  const auditsForProgram = userAssignments.filter((a: any) => a.programId === selectedProgram);

  const handleCreateMeeting = async () => {
    if (!selectedAudit) {
      toast.error("Please select an audit");
      return;
    }
    setIsLoading(true);
    try {
      // Send local time and time zone to backend
      await createMeeting(selectedAudit, {
        scheduledAtLocal: meetingForm.scheduledAt, // e.g., "2025-06-30T13:03"
        timeZone: "Africa/Nairobi",
        notes: meetingForm.notes
      });
      toast.success("Planning meeting created successfully!");
      setIsCreateModalOpen(false);
      setMeetingForm({ scheduledAt: "", notes: "" });
      setSelectedProgram("");
      setSelectedAudit("");
      // Refresh the meetings list
      onCreateMeeting();
    } catch (error: any) {
      toast.error(error.message || "Failed to create meeting");
    } finally {
      setIsLoading(false);
    }
  };

  const handleViewMeeting = async (meeting: PlanningMeeting) => {
    setSelectedMeeting(meeting);
    setIsMeetingModalOpen(true);
    try {
      await fetchMeeting(meeting.id);
    } catch (error: any) {
      toast.error("Failed to load meeting details");
    }
  };

  const handleSelfRegisterAttendance = async (present: boolean) => {
    if (!detailedMeeting || !currentUser?.id) return;
    
    try {
      await addOrUpdateAttendance(detailedMeeting.id, {
        userId: currentUser.id,
        present,
        remarks: present ? "Self-registered present" : "Self-registered absent"
      });
      toast.success(`Attendance marked as ${present ? 'present' : 'absent'}`);
    } catch (error: any) {
      toast.error("Failed to update attendance");
    }
  };

  const handleAddAgenda = async () => {
    if (!detailedMeeting || !newAgendaItem.trim()) return;
    
    try {
      await addAgendaItem(detailedMeeting.id, {
        agendaText: newAgendaItem.trim(),
        order: agendas.length + 1
      });
      setNewAgendaItem("");
      toast.success("Agenda item added");
    } catch (error: any) {
      toast.error("Failed to add agenda item");
    }
  };

  const handleDeleteAgenda = async (agendaId: string) => {
    if (!detailedMeeting) return;
    
    try {
      await deleteAgendaItem(agendaId, detailedMeeting.id);
      toast.success("Agenda item deleted");
    } catch (error: any) {
      toast.error("Failed to delete agenda item");
    }
  };

  const getAttendanceStatus = (attendance: any) => {
    if (attendance.present) {
      return { status: "Present", icon: <UserCheck className="h-4 w-4 text-green-600" />, color: "text-green-600" };
    } else {
      return { status: "Absent", icon: <UserX className="h-4 w-4 text-red-600" />, color: "text-red-600" };
    }
  };

  // Helper function to determine meeting status
  const getMeetingStatus = (meeting: PlanningMeeting) => {
    // Convert both meeting time and now to EAT (Africa/Nairobi)
    const meetingDateEAT = toZonedTime(new Date(meeting.scheduledAt), EAT_TIMEZONE);
    const nowEAT = toZonedTime(new Date(), EAT_TIMEZONE);

    // Compare wall date in EAT
    const meetingWallDate = meetingDateEAT.getFullYear() * 1e4 + (meetingDateEAT.getMonth() + 1) * 1e2 + meetingDateEAT.getDate();
    const nowWallDate = nowEAT.getFullYear() * 1e4 + (nowEAT.getMonth() + 1) * 1e2 + nowEAT.getDate();

    if (meeting.status) {
      return meeting.status;
    }
    if (meetingWallDate > nowWallDate) {
      return 'UPCOMING';
    } else {
      return 'ACTIVE';
    }
  };

  // Helper function to determine user role for a specific meeting
  const getUserRoleForMeeting = (meeting: PlanningMeeting) => {
    const userAssignment = auditAssignments?.find(
      (assignment: any) => String(assignment.auditId) === String(meeting.auditId)
    );
    return userAssignment?.role || null;
  };

  // Helper function to determine if user can start the meeting
  const canStartMeeting = (meeting: PlanningMeeting) => {
    const userRole = getUserRoleForMeeting(meeting);
    const meetingStatus = getMeetingStatus(meeting);
    // Only show if not already ACTIVE or COMPLETED
    return userRole === 'TEAM_LEADER' && meetingStatus === 'ACTIVE' && meeting.status !== 'ACTIVE' && meeting.status !== 'COMPLETED';
  };

  // Helper function to determine if user can join the meeting
  const canJoinMeeting = (meeting: PlanningMeeting) => {
    const userRole = getUserRoleForMeeting(meeting);
    const meetingStatus = getMeetingStatus(meeting);
    return userRole === 'TEAM_MEMBER' && meetingStatus === 'ACTIVE';
  };

  // Handle start meeting action
  const handleStartMeeting = async (meeting: PlanningMeeting) => {
    setIsLoading(true);
    try {
      const { startPlanningMeeting } = await import('@/api/auditService');
      await startPlanningMeeting(meeting.id, accessToken || '');
      toast.success("Meeting started successfully!");
      // Refresh meetings list
      onCreateMeeting();
      // Route to the meeting management page
      router.push(`/audits/${meeting.programId}/${meeting.auditId}/planning-meeting`);
    } catch (error: any) {
      // If error is 'already started' or meeting is already ACTIVE, route anyway
      if (error.message?.includes('already started') || error.message?.includes('ACTIVE')) {
        router.push(`/audits/${meeting.programId}/${meeting.auditId}/planning-meeting`);
      } else {
        toast.error(error.message || "Failed to start meeting");
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Handle join meeting action
  const handleJoinMeeting = async (meeting: PlanningMeeting) => {
    setIsLoading(true);
    try {
      const { joinPlanningMeeting } = await import('@/api/auditService');
      await joinPlanningMeeting(meeting.id, accessToken || '');
      toast.success("Joined meeting successfully!");
      // Route to the meeting management page
      router.push(`/audits/${meeting.programId}/${meeting.auditId}/planning-meeting`);
    } catch (error: any) {
      toast.error(error.message || "Failed to join meeting");
    } finally {
      setIsLoading(false);
    }
  };

  const getMeetingAction = (meeting: PlanningMeeting) => {
    const userRole = getUserRoleForMeeting(meeting);
    const meetingStatus = getMeetingStatus(meeting);
    const status = String(meeting.status || '');
    // Debug log
    console.log('DEBUG meeting action:', {
      id: meeting.id,
      status,
      userRole,
      meetingStatus,
    });
    if (status === 'COMPLETED') {
      return (
        <Button onClick={() => handleViewMeeting(meeting)} variant="outline">View</Button>
      );
    }
    if (userRole === 'TEAM_LEADER' && meetingStatus === 'ACTIVE' && status !== 'ACTIVE' && status !== 'COMPLETED') {
      return (
        <Button onClick={() => handleStartMeeting(meeting)} variant="default">Start Meeting</Button>
      );
    }
    if (status === 'ACTIVE') {
      return (
        <Button onClick={() => handleViewMeeting(meeting)} variant="outline">View</Button>
      );
    }
    return null;
  };

  return (
    <>
      {meetings.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>No planning meetings scheduled</p>
          <p className="text-sm">Team leaders can schedule planning meetings for their assigned audits</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {meetings.map((meeting) => {
            // Display only the date and time part, no conversion
            const meetingDateDisplay = meeting.scheduledAt.replace('T', ' ').slice(0, 16);
            const meetingStatus = getMeetingStatus(meeting);
            const userRole = getUserRoleForMeeting(meeting);
            const canStart = canStartMeeting(meeting);
            const canJoin = canJoinMeeting(meeting);
            console.log('DEBUG meeting card:', { canStart, userRole, meetingStatus, meeting });
            
            // Get badge color and text based on status
            const getBadgeInfo = (status: string) => {
              switch (status) {
                case 'UPCOMING':
                  return { variant: "default" as const, text: "Upcoming", className: "bg-blue-100 text-blue-800" };
                case 'ACTIVE':
                  return { variant: "default" as const, text: "Active", className: "bg-green-100 text-green-800" };
                case 'COMPLETED':
                  return { variant: "secondary" as const, text: "Completed", className: "bg-gray-100 text-gray-800" };
                default:
                  return { variant: "default" as const, text: "Upcoming", className: "" };
              }
            };
            
            const badgeInfo = getBadgeInfo(meetingStatus);
            
            return (
              <Card key={meeting.id} className="hover:shadow-md transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">{meeting.auditNo}</CardTitle>
                    <Badge 
                      variant={badgeInfo.variant}
                      className={badgeInfo.className}
                    >
                      {badgeInfo.text}
                    </Badge>
                  </div>
                  <p className="text-sm text-gray-500">{meeting.programTitle}</p>
                  {userRole && (
                    <p className="text-xs text-gray-400">Your role: {userRole.replace('_', ' ')}</p>
                  )}
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm">
                      <Clock className="h-4 w-4" />
                      {meetingDateDisplay}
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <Users className="h-4 w-4" />
                      {meeting.attendees} attendees
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <ClipboardList className="h-4 w-4" />
                      {meeting.agendaItems} agenda items
                    </div>
                    
                    {/* Action Buttons */}
                    <div className="flex gap-2 mt-3">
                      {getMeetingAction(meeting)}
                      
                      {canJoin && (
                        <Button
                          size="sm"
                          variant="default"
                          onClick={() => handleJoinMeeting(meeting)}
                          className="flex-1"
                          disabled={isLoading}
                        >
                          {isLoading ? (
                            <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                          ) : (
                            <CheckCircle className="mr-1 h-3 w-3" />
                          )}
                          Join Meeting
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create Meeting Modal */}
      <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Schedule Planning Meeting</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="program">Select Program</Label>
              <Select value={selectedProgram} onValueChange={setSelectedProgram}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a program" />
                </SelectTrigger>
                <SelectContent>
                  {programs.map((programId) => {
                    const program = userAssignments.find((a: any) => a.programId === programId);
                    const programIdStr = String(programId);
                    return (
                      <SelectItem key={programIdStr} value={programIdStr}>
                        {program?.programTitle || programIdStr}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="audit">Select Audit</Label>
              <Select 
                value={selectedAudit} 
                onValueChange={setSelectedAudit}
                disabled={!selectedProgram}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choose an audit" />
                </SelectTrigger>
                <SelectContent>
                  {auditsForProgram.map((assignment: any) => (
                    <SelectItem key={assignment.auditId} value={assignment.auditId}>
                      {assignment.auditNo} - {assignment.type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="scheduledAt">Meeting Date & Time</Label>
              <Input
                id="scheduledAt"
                type="datetime-local"
                value={meetingForm.scheduledAt}
                onChange={(e) => setMeetingForm(prev => ({ ...prev, scheduledAt: e.target.value }))}
              />
            </div>
            <div>
              <Label htmlFor="notes">Meeting Notes</Label>
              <Textarea
                id="notes"
                placeholder="Optional meeting notes or agenda..."
                value={meetingForm.notes}
                onChange={(e) => setMeetingForm(prev => ({ ...prev, notes: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateMeeting} disabled={isLoading || !meetingForm.scheduledAt || !selectedAudit}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : (
                "Create Meeting"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Meeting Modal */}
      <Dialog open={isMeetingModalOpen} onOpenChange={setIsMeetingModalOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Planning Meeting - {selectedMeeting?.auditNo}
            </DialogTitle>
          </DialogHeader>
          
          {hookLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : detailedMeeting ? (
            <div className="space-y-6">
              {/* Meeting Info */}
              <Card>
                <CardHeader>
                  <CardTitle>Meeting Information</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-sm font-medium">Scheduled Date</Label>
                      <p className="text-sm text-gray-600">
                        {new Date(detailedMeeting.scheduledAt).toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium">Created By</Label>
                      <p className="text-sm text-gray-600">
                        {detailedMeeting.createdBy?.firstName} {detailedMeeting.createdBy?.lastName}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Self-Registration Attendance */}
              {isTeamMember && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <UserCheck className="h-5 w-5" />
                      Register Your Attendance
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {currentUserAttendance ? (
                      <div className="flex items-center gap-3 p-3 border rounded-lg">
                        {getAttendanceStatus(currentUserAttendance).icon}
                        <span className={`font-medium ${getAttendanceStatus(currentUserAttendance).color}`}>
                          You are marked as {getAttendanceStatus(currentUserAttendance).status}
                        </span>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleSelfRegisterAttendance(!currentUserAttendance.present)}
                        >
                          Change to {currentUserAttendance.present ? 'Absent' : 'Present'}
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <p className="text-sm text-gray-600">Please register your attendance:</p>
                        <div className="flex gap-2">
                          <Button
                            onClick={() => handleSelfRegisterAttendance(true)}
                            className="flex items-center gap-2"
                          >
                            <UserCheck className="h-4 w-4" />
                            I'm Present
                          </Button>
                          <Button
                            variant="outline"
                            onClick={() => handleSelfRegisterAttendance(false)}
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
                    Attendance Summary
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {attendances.map((attendance: any) => {
                      const status = getAttendanceStatus(attendance);
                      return (
                        <div key={attendance.id} className="flex items-center justify-between p-3 border rounded-lg">
                          <div className="flex items-center gap-3">
                            {status.icon}
                            <span className="font-medium">
                              {attendance.user?.firstName} {attendance.user?.lastName}
                            </span>
                            <Badge variant="outline" className={status.color}>
                              {status.status}
                            </Badge>
                          </div>
                          <span className="text-xs text-gray-500">
                            {attendance.remarks}
                          </span>
                        </div>
                      );
                    })}
                    {attendances.length === 0 && (
                      <div className="text-center py-4 text-gray-500">
                        <Users className="h-8 w-8 mx-auto mb-2 opacity-50" />
                        <p>No attendance recorded yet</p>
                        <p className="text-sm">Team members can register their attendance above</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Enhanced Agenda */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ClipboardList className="h-5 w-5" />
                    Meeting Agenda
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {agendas.map((agenda: any) => (
                      <div key={agenda.id} className="flex items-center gap-3 p-3 border rounded-lg">
                        <div className="flex-shrink-0 w-8 h-8 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-medium">
                          {agenda.order}
                        </div>
                        <div className="flex-1">
                          <p className="font-medium">{agenda.agendaText}</p>
                        </div>
                        {isTeamLeader && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDeleteAgenda(agenda.id)}
                            className="text-red-500 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    ))}
                    
                    {isTeamLeader && (
                      <div className="flex gap-2 mt-4 p-3 border rounded-lg bg-gray-50">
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
                          <PlusIcon className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                    
                    {agendas.length === 0 && (
                      <div className="text-center py-4 text-gray-500">
                        <ClipboardList className="h-8 w-8 mx-auto mb-2 opacity-50" />
                        <p>No agenda items yet</p>
                        {isTeamLeader && (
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
                  <CardTitle>Meeting Notes</CardTitle>
                </CardHeader>
                <CardContent>
                  {isTeamLeader ? (
                    <Textarea
                      value={detailedMeeting.notes || ""}
                      onChange={(e) => {
                        // Update meeting notes
                        updateMeeting(detailedMeeting.id, { notes: e.target.value });
                      }}
                      placeholder="Add meeting notes..."
                      className="min-h-[100px]"
                    />
                  ) : (
                    <div className="p-3 bg-gray-50 rounded border min-h-[100px]">
                      {detailedMeeting.notes || "No notes recorded yet."}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <p>Meeting details not found</p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
} 