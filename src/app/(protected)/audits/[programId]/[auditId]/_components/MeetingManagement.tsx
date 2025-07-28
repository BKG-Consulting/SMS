"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { 
  Users, 
  Calendar,
  Clock,
  CheckSquare,
  UserCheck,
  FileText,
  Play,
  Square,
  CheckCircle2,
  Building,
  Target,
  CalendarDays
} from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { getUsersForTenant } from "@/api/tenantService";
import { 
  getMeetingsByType, 
  createMeeting, 
  startMeeting, 
  completeMeeting, 
  updateMeeting,
  updateAgendaDiscussed,
  updateAttendancePresent,
  type Meeting,
  type MeetingData
} from "@/api/meetingService";
import { API_CONFIG } from "@/config/api";
import { useAuth } from "@/context/auth-context";

// Define the predefined agenda items for opening meeting
const OPENING_MEETING_AGENDA = [
  "Introduction and registration",
  "Confirmation of Audit Objectives, Scope & Criteria", 
  "Confirmation of the Audit plan",
  "Methods and procedures to be used to conduct the audit",
  "Confirmation of the formal Communication channels",
  "Confirmation of language to be used during the audit",
  "Confirmation that during the audit, the auditee shall be kept informed of Progress",
  "Confirmation of Resources required",
  "Confirmation of matters relating to Confidentiality",
  "Confirmation of the relevant work safety, emergency and Safety of the Auditors",
  "Confirmation of the Availability of guides, including stating their roles and responsibilities",
  "Method of Reporting of the findings including grading of non conformities",
  "Conditions under which an audit may be terminated"
];

// Define closing meeting agenda
const CLOSING_MEETING_AGENDA = [
  "Introduction and Registration",
  "Thanking the Auditee",
  "Reconfirmation audit Objectives and scope and criteria",
  "Mention of principles of sampling followed in auditing",
  "Presentation of the findings - summary Positives, Observation and nonconformities in detail",
  "Presentation of conclusion and opinion",
  "Discussion on the findings",
  "Corrective action dates",
  "Follow up dates",
  "Reconfirmation of confidentiality"
];

interface MeetingManagementProps {
  audit: any;
  program: any;
}

interface AttendeeData {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  isPresent: boolean;
}

export default function MeetingManagement({ 
  audit, 
  program
}: MeetingManagementProps) {
  const { user, token } = useAuth();
  
  // Check if current user is the team leader with debugging
  console.log('Meeting Management - user?.id:', user?.id);
  console.log('Meeting Management - audit?.teamLeader:', audit?.teamLeader);
  console.log('Meeting Management - audit?.teamLeader?.id:', audit?.teamLeader?.id);
  
  const isTeamLeader = user?.id === audit?.teamLeader?.id;
  console.log('Meeting Management - isTeamLeader:', isTeamLeader);
  
  // Also check if user is in the audit team or has AUDITOR role as fallback
  const isAuditorInTeam = audit?.teamMembers?.some((member: any) => 
    (member.userId === user?.id || member.user?.id === user?.id) && 
    (member.role === 'AUDITOR' || member.role === 'TEAM_LEADER')
  );
  
  const hasAuditorRole = user?.userRoles?.some((role: any) => role.name === 'AUDITOR');
  
  // Allow access if team leader, auditor in team, or has auditor role
  const canManageMeeting = isTeamLeader || isAuditorInTeam || hasAuditorRole;
  
  console.log('Meeting Management - isAuditorInTeam:', isAuditorInTeam);
  console.log('Meeting Management - hasAuditorRole:', hasAuditorRole);
  console.log('Meeting Management - canManageMeeting:', canManageMeeting);
  
  const [meetingType, setMeetingType] = useState<'opening' | 'closing'>('opening');
  const [attendees, setAttendees] = useState<AttendeeData[]>([]);
  const [discussedAgendas, setDiscussedAgendas] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(false);
  const [meetingStarted, setMeetingStarted] = useState(false);
  const [existingMeeting, setExistingMeeting] = useState<Meeting | null>(null);
  const [meetingSaved, setMeetingSaved] = useState(false);

  // Get the appropriate agenda based on meeting type
  const currentAgenda = meetingType === 'opening' ? OPENING_MEETING_AGENDA : CLOSING_MEETING_AGENDA;

  // Load attendees and check for existing meetings on component mount
  useEffect(() => {
    loadAttendees();
    checkExistingMeeting();
  }, [meetingType]); // Re-check when meeting type changes

  const loadAttendees = async () => {
    if (!token || !user?.tenantId) {
      console.log('Missing token or user.tenantId - returning early');
      return;
    }
    
    try {
      console.log('🔄 Calling getUsersForTenant with tenantId:', user.tenantId);
      // Fetch all users in the tenant
      const users = await getUsersForTenant(user.tenantId, token);
      console.log('✅ API call successful! Retrieved users:', users.length, users);
      
      // Filter users who should attend opening/closing meetings:
      // 1. AUDITOR roles
      // 2. HOD roles  
      // 3. MR roles
      const eligibleAttendees: AttendeeData[] = [];
      
      users.forEach((user: any) => {
        let shouldInclude = false;
        let userRole = 'STAFF';
        
        // Check userRoles for AUDITOR, MR
        if (user.userRoles?.some((ur: any) => 
          ['AUDITOR', 'MR', 'PRINCIPAL'].includes(ur.name)
        )) {
          shouldInclude = true;
          const role = user.userRoles.find((ur: any) => 
            ['AUDITOR', 'MR', 'PRINCIPAL'].includes(ur.name)
          );
          userRole = role?.name || 'AUDITOR';
        }
        
        // Check userDepartmentRoles for HOD
        if (user.userDepartmentRoles?.some((udr: any) => 
          udr.role?.name === 'HOD'
        )) {
          shouldInclude = true;
          userRole = 'HOD';
        }
        
        if (shouldInclude) {
          eligibleAttendees.push({
            id: user.id,
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            role: userRole,
            isPresent: false
          });
        }
      });
      
      // Also include audit team members as they should be present
      const teamMemberAttendees: AttendeeData[] = audit.teamMembers?.map((member: any) => ({
        id: member.userId || member.user?.id,
        firstName: member.user?.firstName || member.firstName,
        lastName: member.user?.lastName || member.lastName,
        email: member.user?.email || member.email,
        role: member.role || 'AUDITOR',
        isPresent: false
      })) || [];
      
      // Combine and deduplicate attendees
      const allAttendees = [...eligibleAttendees];
      teamMemberAttendees.forEach(teamMember => {
        if (!allAttendees.some(a => a.id === teamMember.id)) {
          allAttendees.push(teamMember);
        }
      });
      
      setAttendees(allAttendees);
      console.log('✅ Final attendees loaded for opening/closing meeting:', allAttendees.length, allAttendees);
      
    } catch (error) {
      console.error('❌ Failed to load attendees:', error);
      console.log('🔄 Using fallback to team members only');
      toast.error('Failed to load attendees');
      
      // Fallback to team members only
      const fallbackAttendees: AttendeeData[] = audit.teamMembers?.map((member: any) => ({
        id: member.userId || member.user?.id,
        firstName: member.user?.firstName || member.firstName,
        lastName: member.user?.lastName || member.lastName,
        email: member.user?.email || member.email,
        role: member.role || 'AUDITOR',
        isPresent: false
      })) || [];
      
      setAttendees(fallbackAttendees);
      console.log('📋 Fallback attendees (team members only):', fallbackAttendees.length, fallbackAttendees);
    }
  };

  const checkExistingMeeting = async () => {
    if (!token || !audit?.id) return;
    
    try {
      const meetingTypeUpper = meetingType.toUpperCase() as 'OPENING' | 'CLOSING';
      const meetings = await getMeetingsByType(audit.id, meetingTypeUpper, token);
      
      if (meetings.length > 0) {
        let meeting = meetings[0]; // Get the first (and should be only) meeting
        setExistingMeeting(meeting);
        
        // Set meeting state based on existing meeting
        setMeetingStarted(meeting.status === 'ACTIVE' || meeting.status === 'COMPLETED');
        setMeetingSaved(meeting.status === 'COMPLETED');
        
        console.log(`🔍 Checking existing ${meetingTypeUpper} meeting for missing records:`, {
          meetingId: meeting.id,
          status: meeting.status,
          attendancesCount: meeting.attendances?.length || 0,
          agendasCount: meeting.agendas?.length || 0
        });
        
        // Load existing attendance data - only update attendees with existing attendance
        if (meeting.attendances && meeting.attendances.length > 0) {
          setAttendees(prev => prev.map(attendee => {
            const existingAttendance = meeting.attendances.find(a => a.userId === attendee.id);
            return existingAttendance 
              ? { ...attendee, isPresent: existingAttendance.present }
              : { ...attendee, isPresent: false }; // Reset to false for this meeting type
          }));
        } else {
          // Reset all attendance to false for this meeting type
          setAttendees(prev => prev.map(attendee => ({ ...attendee, isPresent: false })));
        }
        
        // Load existing agenda progress - reset and load for this meeting type
        if (meeting.agendas && meeting.agendas.length > 0) {
          // Map discussed state by agenda text
          const discussedIndices = new Set<number>();
          currentAgenda.forEach((agendaText, idx) => {
            const backendAgenda = meeting.agendas.find(a => a.agendaText === agendaText);
            if (backendAgenda && backendAgenda.discussed) {
              discussedIndices.add(idx);
            }
          });
          setDiscussedAgendas(discussedIndices);
        } else {
          // Reset agenda progress for this meeting type
          setDiscussedAgendas(new Set());
        }
        
        console.log(`✅ Found existing ${meetingTypeUpper} meeting:`, meeting);
      } else {
        // No existing meeting - reset all state for this meeting type
        setExistingMeeting(null);
        setMeetingStarted(false);
        setMeetingSaved(false);
        setDiscussedAgendas(new Set()); // Reset agenda progress
        
        // Reset attendance to false for this meeting type
        setAttendees(prev => prev.map(attendee => ({ ...attendee, isPresent: false })));
        
        console.log(`📝 No existing ${meetingTypeUpper} meeting found - state reset`);
      }
    } catch (error) {
      console.error('❌ Failed to check existing meeting:', error);
      // Reset state on error
      setExistingMeeting(null);
      setMeetingStarted(false);
      setMeetingSaved(false);
      setDiscussedAgendas(new Set());
      setAttendees(prev => prev.map(attendee => ({ ...attendee, isPresent: false })));
    }
  };

  const toggleAttendance = async (attendeeId: string) => {
    if (!canManageMeeting || meetingSaved) return;
    
    const attendee = attendees.find(a => a.id === attendeeId);
    if (!attendee) return;
    
    const newPresentState = !attendee.isPresent;
    
    console.log('🔄 [Attendance Toggle]', {
      attendeeId,
      newPresentState,
      existingMeeting: !!existingMeeting,
      meetingId: existingMeeting?.id,
      attendances: existingMeeting?.attendances?.length || 0
    });
    
    // Optimistic UI update
    setAttendees(prev => prev.map(a => 
      a.id === attendeeId ? { ...a, isPresent: newPresentState } : a
    ));
    
    // Backend update - create or update attendance record
    if (existingMeeting && token) {
      try {
        // Find the attendance record for this attendee
        const attendanceRecord = existingMeeting.attendances?.find((a: any) => a.userId === attendeeId);
        console.log('🔍 [Attendance Record Found]', {
          attendanceRecord: !!attendanceRecord,
          recordId: attendanceRecord?.id,
          userId: attendanceRecord?.userId
        });
        
        if (attendanceRecord && attendanceRecord.id) {
          // Update existing attendance record
          console.log('📡 [Calling updateAttendancePresent]', {
            attendanceId: attendanceRecord.id,
            present: newPresentState
          });
          await updateAttendancePresent(attendanceRecord.id, newPresentState, token);
          console.log('✅ [Attendance Update Success]');
        } else {
          // Create new attendance record using batch update
          console.log('📝 [Creating new attendance record]', {
            userId: attendeeId,
            present: newPresentState
          });
          const attendanceUpdates: Record<string, { present: boolean; remarks: string }> = {};
          attendanceUpdates[attendeeId] = {
            present: newPresentState,
            remarks: newPresentState ? 'Present' : 'Absent'
          };
          
          await updateMeeting(existingMeeting.id, { attendanceUpdates }, token);
          
          // Refresh meeting data to get the new attendance record
          const meetingTypeUpper = meetingType.toUpperCase() as 'OPENING' | 'CLOSING';
          const refreshedMeetings = await getMeetingsByType(audit.id, meetingTypeUpper, token);
          const refreshedMeeting = refreshedMeetings[0];
          setExistingMeeting(refreshedMeeting);
          console.log('✅ [Attendance Record Created Success]');
        }
      } catch (error) {
        console.error('❌ [Attendance Update Error]', error);
        // Revert UI state on error
        setAttendees(prev => prev.map(a => 
          a.id === attendeeId ? { ...a, isPresent: !newPresentState } : a
        ));
        toast.error('Failed to update attendance');
      }
    } else {
      console.log('⚠️ [Cannot Update Attendance]', {
        hasExistingMeeting: !!existingMeeting,
        hasToken: !!token
      });
    }
  };

  const toggleAgenda = async (agendaIndex: number) => {
    if (!canManageMeeting || meetingSaved) return;
    
    const newDiscussedState = !discussedAgendas.has(agendaIndex);
    
    console.log('🔄 [Agenda Toggle]', {
      agendaIndex,
      newDiscussedState,
      existingMeeting: !!existingMeeting,
      meetingId: existingMeeting?.id,
      agendas: existingMeeting?.agendas?.length || 0,
      agendaText: currentAgenda[agendaIndex]
    });
    
    // Optimistic UI update
    setDiscussedAgendas(prev => {
      const newSet = new Set(prev);
      if (newDiscussedState) {
        newSet.add(agendaIndex);
      } else {
        newSet.delete(agendaIndex);
      }
      return newSet;
    });
    
    // Optimistic backend update if meeting exists and agenda record exists
    if (existingMeeting && token) {
      try {
        const agendaText = currentAgenda[agendaIndex];
        const agendaRecord = existingMeeting.agendas?.find((a: any) => a.agendaText === agendaText);
        
        console.log('🔍 [Agenda Record Found]', {
          agendaRecord: !!agendaRecord,
          recordId: agendaRecord?.id,
          agendaText: agendaRecord?.agendaText
        });
        
        if (agendaRecord && agendaRecord.id) {
          console.log('📡 [Calling updateAgendaDiscussed]', {
            agendaId: agendaRecord.id,
            discussed: newDiscussedState
          });
          await updateAgendaDiscussed(agendaRecord.id, newDiscussedState, token);
          console.log('✅ [Agenda Update Success]');
        } else {
          console.log('⚠️ [No Agenda Record Found] - Cannot update');
        }
      } catch (error) {
        console.error('❌ [Agenda Update Error]', error);
        // Revert UI state on error
        setDiscussedAgendas(prev => {
          const newSet = new Set(prev);
          if (!newDiscussedState) {
            newSet.add(agendaIndex);
          } else {
            newSet.delete(agendaIndex);
          }
          return newSet;
        });
        toast.error('Failed to update agenda discussed state');
      }
    } else {
      console.log('⚠️ [Cannot Update Agenda]', {
        hasExistingMeeting: !!existingMeeting,
        hasToken: !!token
      });
    }
  };

  const handleStartMeeting = async () => {
    if (!token || !audit?.id || !canManageMeeting) return;
    
    setLoading(true);
    try {
      let meeting = existingMeeting;
      
      // If no existing meeting, create one first
      if (!meeting) {
        const meetingTypeUpper = meetingType.toUpperCase() as 'OPENING' | 'CLOSING';
        const meetingData: MeetingData = {
          type: meetingTypeUpper,
          scheduledAt: new Date().toISOString(),
          venue: 'Conference Room', // Default venue
          agendas: currentAgenda,
          attendance: attendees.map(attendee => ({
            userId: attendee.id,
            present: false
          }))
        };
        
        console.log('🚀 Creating new meeting:', meetingData);
        meeting = await createMeeting(audit.id, meetingData, token);
        setExistingMeeting(meeting);
        console.log('✅ Meeting created successfully:', meeting);
      } else {
        // Check if existing meeting has attendance records
        console.log('🔍 Checking existing meeting for attendance records:', {
          meetingId: meeting.id,
          attendancesCount: meeting.attendances?.length || 0,
          agendasCount: meeting.agendas?.length || 0
        });
        
        // If no attendance records, create them
        if (!meeting.attendances || meeting.attendances.length === 0) {
          console.log('📝 Creating missing attendance records for existing meeting');
          const attendanceUpdates: Record<string, { present: boolean; remarks: string }> = {};
          attendees.forEach(attendee => {
            attendanceUpdates[attendee.id] = {
              present: false,
              remarks: 'Present'
            };
          });
          
          // Create attendance records using batch update
          await updateMeeting(meeting.id, { attendanceUpdates }, token);
          
          // Refresh meeting data to get the new attendance records
          const meetingTypeUpper = meetingType.toUpperCase() as 'OPENING' | 'CLOSING';
          const refreshedMeetings = await getMeetingsByType(audit.id, meetingTypeUpper, token);
          const refreshedMeeting = refreshedMeetings[0];
          setExistingMeeting(refreshedMeeting);
          meeting = refreshedMeeting;
          console.log('✅ Attendance records created for existing meeting');
        }
      }
      
      // Start the meeting (set status to ACTIVE)
      if (meeting && meeting.status !== 'ACTIVE') {
        console.log('🎯 Starting meeting...');
        await startMeeting(meeting.id, token);
        console.log('✅ Meeting started successfully');
      }
      
      setMeetingStarted(true);
      toast.success(`${meetingType === 'opening' ? 'Opening' : 'Closing'} meeting started successfully`);
      
    } catch (error) {
      console.error('❌ Failed to start meeting:', error);
      toast.error('Failed to start meeting. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveMeeting = async () => {
    console.log('🔍 handleSaveMeeting called with:', {
      canManageMeeting,
      existingMeeting: existingMeeting?.id,
      token: !!token,
      meetingStarted,
      meetingSaved
    });
    
    if (!canManageMeeting) {
      console.log('❌ Cannot manage meeting');
      toast.error('You do not have permission to manage this meeting');
      return;
    }
    
    if (!existingMeeting) {
      console.log('❌ No existing meeting found');
      toast.error('No meeting found to save. Please start the meeting first.');
      return;
    }
    
    if (!token) {
      console.log('❌ No authentication token');
      toast.error('Authentication required');
      return;
    }
    
    setLoading(true);
    try {
      // Complete the meeting (individual attendance/agenda updates are already saved optimistically)
      console.log('🎯 Completing meeting...');
      await completeMeeting(existingMeeting.id, token);
      console.log('✅ Meeting completed successfully');
      
      setMeetingSaved(true);
      toast.success(`${meetingType === 'opening' ? 'Opening' : 'Closing'} meeting completed successfully`);
      
    } catch (error) {
      console.error('❌ Failed to complete meeting:', error);
      toast.error('Failed to complete meeting. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const formatAuditType = (type: string) => {
    return type.replace(/_/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase());
  };

  if (!canManageMeeting) {
    return (
      <Card className="border-slate-200/60 dark:border-slate-800/60">
        <CardContent className="flex flex-col items-center justify-center py-12">
          <Users className="h-12 w-12 text-slate-400 mb-4" />
          <h3 className="text-lg font-medium text-slate-900 dark:text-slate-100 mb-2">
            Meeting Management
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 text-center">
            Only team leaders and auditors can manage opening and closing meetings.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Meeting Header with Context */}
      <Card className="border-slate-200/60 dark:border-slate-800/60 shadow-sm overflow-hidden">
        <div className="bg-gradient-to-r from-[#00A79D] to-[#00B5A3] p-6 text-white">
          <div className="flex items-center gap-3 mb-4">
            <div className="bg-white/20 p-2 rounded-lg">
              <Calendar className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-2xl font-bold">Meeting Management</h2>
              <p className="text-white/80">Manage opening and closing meetings</p>
            </div>
          </div>
          
          {/* Context Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
            <div className="flex items-center gap-2">
              <Building className="h-4 w-4 text-white/70" />
              <span className="text-white/90">Tenant:</span>
              <span className="font-medium">{user?.tenantName || 'N/A'}</span>
            </div>
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-white/70" />
              <span className="text-white/90">Program:</span>
              <span className="font-medium">{program?.title}</span>
            </div>
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-white/70" />
              <span className="text-white/90">Type:</span>
              <span className="font-medium">{formatAuditType(audit?.type || '')}</span>
            </div>
            {audit.auditDateFrom && audit.auditDateTo && (
              <div className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-white/70" />
                <span className="text-white/90">Dates:</span>
                <span className="font-medium">
                  {format(new Date(audit.auditDateFrom), 'MMM dd')} - {format(new Date(audit.auditDateTo), 'MMM dd')}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Meeting Type Selection */}
        <div className="p-6 border-b border-slate-200/60 dark:border-slate-800/60">
          <div className="flex items-center gap-4">
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Meeting Type:
            </label>
            <div className="flex items-center gap-4">
              <button
                onClick={() => setMeetingType('opening')}
                disabled={meetingStarted && meetingType === 'closing' && existingMeeting?.status !== 'COMPLETED'} // Only disable if closing meeting is started and not completed
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  meetingType === 'opening'
                    ? 'bg-[#00A79D] text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                } ${(meetingStarted && meetingType === 'closing' && existingMeeting?.status !== 'COMPLETED') ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                Opening Meeting
                {meetingType === 'opening' && existingMeeting && (
                  <Badge className="ml-2 text-xs bg-blue-100 text-blue-800 border-blue-200">
                    {existingMeeting.status === 'COMPLETED' ? 'Completed' : 
                     existingMeeting.status === 'ACTIVE' ? 'Active' : 'Scheduled'}
                  </Badge>
                )}
              </button>
              <button
                onClick={() => setMeetingType('closing')}
                disabled={meetingStarted && meetingType === 'opening' && existingMeeting?.status !== 'COMPLETED'} // Only disable if opening meeting is started and not completed
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  meetingType === 'closing'
                    ? 'bg-[#00A79D] text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                } ${(meetingStarted && meetingType === 'opening' && existingMeeting?.status !== 'COMPLETED') ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                Closing Meeting
                {meetingType === 'closing' && existingMeeting && (
                  <Badge className="ml-2 text-xs bg-blue-100 text-blue-800 border-blue-200">
                    {existingMeeting.status === 'COMPLETED' ? 'Completed' : 
                     existingMeeting.status === 'ACTIVE' ? 'Active' : 'Scheduled'}
                  </Badge>
                )}
              </button>
            </div>
            {!meetingSaved && (
              <Button 
                onClick={handleStartMeeting}
                disabled={loading}
                className={`ml-auto ${
                  meetingStarted 
                    ? 'bg-blue-600 hover:bg-blue-700' 
                    : 'bg-green-600 hover:bg-green-700'
                } text-white`}
              >
                {loading ? (
                  <Clock className="h-4 w-4 mr-2 animate-spin" />
                ) : meetingStarted ? (
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                ) : (
                  <Play className="h-4 w-4 mr-2" />
                )}
                {meetingStarted ? 'Meeting Active' : 'Start Meeting'}
              </Button>
            )}
            {meetingSaved && (
              <Badge className="ml-auto bg-green-100 text-green-800 border-green-200 px-3 py-1">
                <CheckCircle2 className="h-4 w-4 mr-1" />
                Meeting Completed
              </Badge>
            )}
          </div>
          
          {/* Attendee Summary */}
          {attendees.length > 0 && (
            <div className="mt-4 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Expected Attendees Summary:
              </p>
              <div className="flex flex-wrap gap-2">
                {['MR', 'PRINCIPAL', 'HOD', 'AUDITOR'].map(role => {
                  const count = attendees.filter(a => a.role === role).length;
                  if (count === 0) return null;
                  return (
                    <Badge 
                      key={role}
                      variant="outline"
                      className={
                        role === 'MR' || role === 'PRINCIPAL' 
                          ? "border-purple-200 text-purple-700 bg-purple-50" 
                          : role === 'HOD'
                          ? "border-blue-200 text-blue-700 bg-blue-50"
                          : role === 'AUDITOR'
                          ? "border-[#00A79D] text-[#00A79D] bg-[#00A79D]/10"
                          : "border-slate-200 text-slate-700 bg-slate-50"
                      }
                    >
                      {count} {role}{count > 1 ? 'S' : ''}
                    </Badge>
                  );
                })}
                <Badge variant="outline" className="border-slate-300 text-slate-600">
                  Total: {attendees.length}
                </Badge>
              </div>
            </div>
          )}
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Attendance Section */}
        <Card className="border-slate-200/60 dark:border-slate-800/60 shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2">
              <div className="bg-blue-100 dark:bg-blue-900/30 p-2 rounded-lg">
                <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
              Attendance
              <Badge variant="secondary" className="ml-auto">
                {attendees.filter(a => a.isPresent).length} / {attendees.length}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {attendees.length === 0 ? (
              <p className="text-sm text-slate-600 dark:text-slate-400 text-center py-4">
                No attendees loaded
              </p>
            ) : (
              attendees.map((attendee) => (
                <div 
                  key={attendee.id}
                  className={`flex items-center justify-between p-3 rounded-lg border transition-all ${
                    meetingSaved ? 'cursor-not-allowed opacity-75' : 'cursor-pointer'
                  } ${
                    attendee.isPresent
                      ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
                      : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                  onClick={() => toggleAttendance(attendee.id)}
                >
                  <div className="flex items-center gap-3">
                    <div className={`p-1 rounded ${attendee.isPresent ? 'bg-green-600' : 'bg-slate-400'}`}>
                      {attendee.isPresent ? (
                        <CheckCircle2 className="h-4 w-4 text-white" />
                      ) : (
                        <Square className="h-4 w-4 text-white" />
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-slate-900 dark:text-slate-100">
                          {attendee.firstName} {attendee.lastName}
                        </p>
                        {/* Role Badge */}
                        <Badge 
                          variant="outline"
                          className={
                            attendee.role === 'MR' || attendee.role === 'PRINCIPAL' 
                              ? "border-purple-200 text-purple-700 bg-purple-50" 
                              : attendee.role === 'HOD'
                              ? "border-blue-200 text-blue-700 bg-blue-50"
                              : attendee.role === 'AUDITOR'
                              ? "border-[#00A79D] text-[#00A79D] bg-[#00A79D]/10"
                              : "border-slate-200 text-slate-700 bg-slate-50"
                          }
                        >
                          {attendee.role}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        {attendee.email}
                      </p>
                    </div>
                  </div>
                  <Badge 
                    variant={attendee.isPresent ? "default" : "secondary"}
                    className={attendee.isPresent ? "bg-green-600 text-white" : ""}
                  >
                    {attendee.isPresent ? "Present" : "Absent"}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Agenda Section */}
        <Card className="border-slate-200/60 dark:border-slate-800/60 shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2">
              <div className="bg-amber-100 dark:bg-amber-900/30 p-2 rounded-lg">
                <CheckSquare className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              </div>
              Meeting Agenda
              <Badge variant="secondary" className="ml-auto">
                {discussedAgendas.size} / {currentAgenda.length}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {currentAgenda.map((agendaItem, index) => (
              <div 
                key={index}
                className={`flex items-start gap-3 p-3 rounded-lg border transition-all ${
                  meetingSaved ? 'cursor-not-allowed opacity-75' : 'cursor-pointer'
                } ${
                  discussedAgendas.has(index)
                    ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
                    : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
                onClick={() => toggleAgenda(index)}
              >
                <div className="flex items-center mt-0.5">
                  <Checkbox 
                    checked={discussedAgendas.has(index)}
                    onChange={() => toggleAgenda(index)}
                    className="mr-1"
                  />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {index + 1}.
                    </span>
                    <Badge 
                      variant={discussedAgendas.has(index) ? "default" : "secondary"}
                      className={`text-xs ${discussedAgendas.has(index) ? "bg-green-600 text-white" : ""}`}
                    >
                      {discussedAgendas.has(index) ? "Discussed" : "Pending"}
                    </Badge>
                  </div>
                  <p className={`text-sm ${
                    discussedAgendas.has(index) 
                      ? 'text-slate-900 dark:text-slate-100 font-medium' 
                      : 'text-slate-700 dark:text-slate-300'
                  }`}>
                    {agendaItem}
                  </p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Save Meeting Button */}
      {meetingStarted && !meetingSaved && (
        <div className="flex justify-end">
          <Button 
            onClick={handleSaveMeeting}
            disabled={loading}
            className="bg-[#00A79D] hover:bg-[#00A79D]/90 text-white px-8"
          >
            {loading ? (
              <>
                <Clock className="h-4 w-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4 mr-2" />
                Complete & Save Meeting
              </>
            )}
          </Button>
        </div>
      )}
      
      {/* Meeting Completed Message */}
      {meetingSaved && (
        <div className="flex justify-center">
          <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
              <span className="text-green-800 dark:text-green-200 font-medium">
                {meetingType === 'opening' ? 'Opening' : 'Closing'} meeting has been completed and saved successfully.
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
