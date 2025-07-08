"use client";

import { useState, useEffect, useCallback } from "react";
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
import { getAuditorDashboardData } from "../fetch";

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
  meetingType?: string;
  type?: string;
}

interface PlanningMeetingsProps {
  meetings?: PlanningMeeting[];
  onCreateMeeting: () => void;
  auditAssignments: any[];
}

const EAT_TIMEZONE = 'Africa/Nairobi';

export default function PlanningMeetings({
  meetings: meetingsProp,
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
    fetchMeeting,
    deleteMeeting,
  } = useAuditPlanningMeeting(accessToken || '');

  // Use meetingsProp if provided, otherwise fallback to local state (if you want to keep fetch logic)
  const meetings = meetingsProp || [];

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

  const [archivingMeetingId, setArchivingMeetingId] = useState<string | null>(null);

  // Helper function to determine user role for a specific meeting
  const getUserRoleForMeeting = (meeting: PlanningMeeting) => {
    const userAssignment = auditAssignments?.find(
      (assignment: any) => String(assignment.auditId) === String(meeting.auditId)
    );
    return userAssignment?.role || null;
  };

  // Filter state
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');

  // Filtered meetings
  const filteredMeetings: PlanningMeeting[] = [];

  // After any meeting mutation, call fetchMeetings()
  const handleArchiveMeeting = async (meetingId: string) => {
    setArchivingMeetingId(meetingId);
    try {
      await deleteMeeting(meetingId);
      toast.success('Meeting archived');
      onCreateMeeting();
    } catch (error: any) {
      toast.error(error.message || 'Failed to archive meeting');
    } finally {
      setArchivingMeetingId(null);
    }
  };

  const handleCreateMeeting = async () => {
    if (!selectedAudit) {
      toast.error("Please select an audit");
      return;
    }
    setIsLoading(true);
    try {
      await createMeeting(selectedAudit, {
        scheduledAtLocal: meetingForm.scheduledAt,
        timeZone: "Africa/Nairobi",
        notes: meetingForm.notes
      });
      toast.success("Planning meeting created successfully!");
      setIsCreateModalOpen(false);
      setMeetingForm({ scheduledAt: "", notes: "" });
      setSelectedProgram("");
      setSelectedAudit("");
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
    // Use only the backend status, normalize to uppercase
    return (meeting.status || 'UPCOMING').toUpperCase();
  };

  // Allow team leader to start meeting if status is UPCOMING or ACTIVE (per new requirement)
  const canStartMeeting = (meeting: PlanningMeeting) => {
    const userRole = getUserRoleForMeeting(meeting);
    const meetingStatus = getMeetingStatus(meeting);
    // Never allow start for opening meetings
    const isOpeningMeeting = (meeting.meetingType || meeting.type) === 'OPENING';
    return userRole === 'TEAM_LEADER' && meetingStatus !== 'COMPLETED' && !isOpeningMeeting;
  };

  const canCloseMeeting = (meeting: PlanningMeeting) => {
    const userRole = getUserRoleForMeeting(meeting);
    const meetingStatus = getMeetingStatus(meeting);
    // Placeholder: add logic to check if all attendance/agenda requirements are met
    const allRequirementsMet = true; // TODO: implement real check
    return userRole === 'TEAM_LEADER' && meetingStatus === 'ACTIVE' && allRequirementsMet;
  };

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
      router.push(`/audits/${meeting.programId}/${meeting.auditId}/planning-meeting`);
    } catch (error: any) {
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
  const handleJoinMeeting = (meeting: PlanningMeeting) => {
    router.push(`/audits/${meeting.programId}/${meeting.auditId}/planning-meeting`);
  };

  const getMeetingAction = (meeting: PlanningMeeting) => {
    const meetingStatus = getMeetingStatus(meeting);
    const isOpeningMeeting = (meeting.meetingType || meeting.type) === 'OPENING';
    const isClosingMeeting = (meeting.meetingType || meeting.type) === 'CLOSING';
    if (isOpeningMeeting) {
      // Route to opening meeting page
      return (
        <Button
          onClick={() => {
            router.push(`/audits/${meeting.programId}/${meeting.auditId}/opening-meeting`);
          }}
          variant="default"
        >
          View Opening Meeting
        </Button>
      );
    }
    if (isClosingMeeting) {
      // Route to closing meeting page
      return (
        <Button
          onClick={() => {
            router.push(`/audits/${meeting.programId}/${meeting.auditId}/closing-meeting`);
          }}
          variant="default"
        >
          View Closing Meeting
        </Button>
      );
    }
    if (canStartMeeting(meeting)) {
      return (
        <Button onClick={() => handleStartMeeting(meeting)} variant="default">Start Meeting</Button>
      );
    }
    if (canCloseMeeting(meeting)) {
      return (
        <Button /* onClick={handleCloseMeeting} */ variant="destructive" disabled>
          Close Meeting
        </Button>
      );
    }
    if (meetingStatus === 'COMPLETED') {
      return (
        <Button onClick={() => handleViewMeeting(meeting)} variant="outline">View</Button>
      );
    }
    return null;
  };

  // Sort meetings: Upcoming > Active > Completed, then by date
  const statusOrder = { UPCOMING: 0, ACTIVE: 1, COMPLETED: 2 };
  const getStatusKey = (status: string | undefined): keyof typeof statusOrder => {
    const upper = (status || 'UPCOMING').toUpperCase();
    return (upper in statusOrder ? upper : 'UPCOMING') as keyof typeof statusOrder;
  };
  const sortedMeetings = [...meetings].sort((m1, m2) => {
    const s1 = getStatusKey(m1.status);
    const s2 = getStatusKey(m2.status);
    const diff = statusOrder[s1] - statusOrder[s2];
    if (diff !== 0) return diff;
    return new Date(m1.scheduledAt).getTime() - new Date(m2.scheduledAt).getTime();
  });

  return (
    <>
      {/* Filter Controls */}
      <div className="flex flex-wrap gap-4 mb-4 items-center">
        <div>
          <label className="text-sm font-medium mr-2">Status:</label>
          <select
            className="border rounded px-2 py-1 text-sm"
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
          >
            <option value="ALL">All</option>
            <option value="ACTIVE">Active</option>
            <option value="UPCOMING">Upcoming</option>
            <option value="COMPLETED">Completed</option>
          </select>
        </div>
        <div>
          <label className="text-sm font-medium mr-2">Role:</label>
          <select
            className="border rounded px-2 py-1 text-sm"
            value={roleFilter}
            onChange={e => setRoleFilter(e.target.value)}
          >
            <option value="ALL">All</option>
            <option value="TEAM_LEADER">Team Leader</option>
            <option value="TEAM_MEMBER">Team Member</option>
          </select>
        </div>
      </div>
      {sortedMeetings.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>No planning meetings scheduled</p>
          <p className="text-sm">Team leaders can schedule planning meetings for their assigned audits</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sortedMeetings.map((meeting) => {
            // Debug log for the full meeting object
            console.log('DEBUG: meeting card data:', meeting);
            // Debug logs for troubleshooting archive button
            console.log('DEBUG: auditAssignments:', auditAssignments);
            console.log('DEBUG: meeting.auditId:', meeting.auditId);
            console.log('DEBUG: userRole for meeting', meeting.auditId, ':', getUserRoleForMeeting(meeting));
            // Display only the date and time part, no conversion
            const meetingDateDisplay = meeting.scheduledAt.replace('T', ' ').slice(0, 16);
            const meetingStatus = getMeetingStatus(meeting);
            const userRole = getUserRoleForMeeting(meeting);
            const canStart = canStartMeeting(meeting);
            const canJoin = canJoinMeeting(meeting);
            // Meeting type badge
            const meetingType = (meeting.meetingType || meeting.type || '').toUpperCase();
            const isOpeningMeeting = meetingType === 'OPENING';
            const isClosingMeeting = meetingType === 'CLOSING';
            const typeBadge = isClosingMeeting
              ? <span className="ml-2 px-2 py-0.5 rounded text-xs font-semibold bg-purple-100 text-purple-700 border border-purple-200">Closing</span>
              : isOpeningMeeting
                ? <span className="ml-2 px-2 py-0.5 rounded text-xs font-semibold bg-green-100 text-green-700 border border-green-200">Opening</span>
                : <span className="ml-2 px-2 py-0.5 rounded text-xs font-semibold bg-blue-100 text-blue-700 border border-blue-200">Planning</span>;
            // Get badge color and text based on status
            const getBadgeInfo = (status: string) => {
              switch (status) {
                case 'UPCOMING':
                  return { variant: "default" as const, text: "Upcoming", className: "bg-blue-100 text-blue-800" };
                case 'ACTIVE':
                  return { variant: "default" as const, text: "Active", className: "bg-green-100 text-green-800" };
                case 'COMPLETED':
                  return { variant: "default" as const, text: "Completed", className: "bg-gray-100 text-gray-800" };
                default:
                  return { variant: "default" as const, text: status, className: "bg-gray-100 text-gray-800" };
              }
            };
            
            const badgeInfo = getBadgeInfo(meetingStatus);
            
            return (
              <Card
                key={meeting.id}
                className={`hover:shadow-md transition-shadow ${isOpeningMeeting ? 'bg-yellow-50 border-yellow-200' : isClosingMeeting ? 'bg-purple-50 border-purple-200' : ''}`}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-lg">{meeting.auditNo}</CardTitle>
                    {isOpeningMeeting && (
                      <Badge variant="outline" className="bg-yellow-100 text-yellow-800 border-yellow-300 mr-2">Opening Meeting</Badge>
                    )}
                    {isClosingMeeting && (
                      <Badge variant="outline" className="bg-purple-100 text-purple-800 border-purple-300 mr-2">Closing Meeting</Badge>
                    )}
                    <Badge 
                      variant={badgeInfo.variant}
                      className={badgeInfo.className}
                    >
                      {badgeInfo.text}
                    </Badge>
                    {userRole === 'TEAM_LEADER' && (
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => handleArchiveMeeting(meeting.id)}
                        disabled={archivingMeetingId === meeting.id}
                        title="Archive Meeting"
                      >
                        {archivingMeetingId === meeting.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4 text-red-500" />
                        )}
                      </Button>
                    )}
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
                      {meeting.scheduledAt}
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <Users className="h-4 w-4" />
                      {/* If backend provides attendances array, use its length; otherwise use attendees count */}
                      {meeting.attendees || 0} attendees
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <ClipboardList className="h-4 w-4" />
                      {/* If backend provides agendas array, use its length; otherwise use agendaItems count */}
                      {meeting.agendaItems || 0} agenda items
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
              <Label htmlFor="scheduledAt">Meeting Date</Label>
              <Input
                id="scheduledAt"
                type="date"
                value={meetingForm.scheduledAt ? meetingForm.scheduledAt.slice(0, 10) : ""}
                onChange={(e) => setMeetingForm(prev => ({ ...prev, scheduledAt: e.target.value }))}
                min={new Date().toISOString().slice(0, 10)}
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
            <Button onClick={handleCreateMeeting} disabled={isLoading || !selectedAudit}>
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
                        {detailedMeeting.scheduledAt}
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