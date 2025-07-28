"use client";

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
import { getUsersForTenant } from "@/api/tenantService";
import { MANAGEMENT_REVIEW_AGENDAS } from "@/constants/managementReviewAgendas";
import { API_CONFIG, buildApiUrl } from "@/config/api";
import { useAuth } from "@/context/auth-context";
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { 
  Calendar, 
  Users, 
  CheckSquare, 
  CheckCircle2, 
  Square, 
  Play, 
  CheckCircle2 as CheckCircle2Icon,
  Clock,
  Building,
  Target,
  CalendarDays,
  Loader2,
  FileText
} from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import RichTextEditor from "@/components/PlanningMeeting/RichTextEditor";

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
  
  const [meetingType, setMeetingType] = useState<'opening' | 'closing' | 'management-review'>('opening');
  const [attendees, setAttendees] = useState<AttendeeData[]>([]);
  const [discussedAgendas, setDiscussedAgendas] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(false);
  const [meetingStarted, setMeetingStarted] = useState(false);
  const [existingMeeting, setExistingMeeting] = useState<Meeting | null>(null);
  const [meetingSaved, setMeetingSaved] = useState(false);
  
  // Management Review specific state
  const [agendaNotes, setAgendaNotes] = useState<Record<string, string>>({});
  const [discussedAgendasMR, setDiscussedAgendasMR] = useState<Record<string, boolean>>({});
  
  // Management Review invitation state
  const [showInvitation, setShowInvitation] = useState(false);
  const [invitationData, setInvitationData] = useState({
    startTime: '',
    endTime: '',
    venue: ''
  });

  // Get management review dates from audit
  const managementReviewDateFrom = audit?.managementReviewDateFrom;
  const managementReviewDateTo = audit?.managementReviewDateTo;
  const hasManagementReviewDates = managementReviewDateFrom && managementReviewDateTo;
  
  // Debug logging for management review dates
  console.log('🔍 [MEETING_MANAGEMENT] Management Review Dates Debug:', {
    auditId: audit?.id,
    auditType: audit?.type,
    managementReviewDateFrom,
    managementReviewDateTo,
    hasManagementReviewDates,
    auditKeys: audit ? Object.keys(audit) : 'No audit object'
  });

  // Get the appropriate agenda based on meeting type
  const currentAgenda = meetingType === 'opening' ? OPENING_MEETING_AGENDA : 
                       meetingType === 'closing' ? CLOSING_MEETING_AGENDA : 
                       MANAGEMENT_REVIEW_AGENDAS.map(agenda => agenda.label);

  // Load attendees and check for existing meetings on component mount
  useEffect(() => {
    // Only load attendees if we don't have them already
    if (attendees.length === 0) {
      loadAttendees();
    }
    checkExistingMeeting();
  }, [meetingType, attendees.length]); // Re-check when meeting type changes or attendees are loaded

  const loadAttendees = async () => {
    if (!token || !user?.tenantId) {
      console.log('Missing token or user.tenantId - returning early');
      return;
    }
    
    try {
      console.log('Loading attendees for tenant:', user.tenantId);
      const response = await getUsersForTenant(user.tenantId, token);
      console.log('🔍 [ATTENDEES] Raw response:', response);
      console.log('Attendees loaded:', response.users?.length || response.length || 0);
      
      // Handle different response formats
      const users = response.users || response || [];
      console.log('🔍 [ATTENDEES] Users array:', users);
      
      // Filter out users without roles or with only USER role
      const eligibleUsers = users.filter((user: any) => {
        const hasRoles = user.roles && user.roles.length > 0;
        const hasNonUserRole = user.roles && user.roles.some((role: any) => {
          const roleName = typeof role === 'string' ? role : role.name;
          return roleName && roleName.toUpperCase() !== 'USER';
        });
        return hasRoles && hasNonUserRole;
      });
      
      console.log('Eligible attendees:', eligibleUsers.length);
      console.log('🔍 [ATTENDEES] Eligible users details:', eligibleUsers.map((u: any) => ({
        id: u.id,
        name: `${u.firstName} ${u.lastName}`,
        email: u.email,
        roles: u.roles
      })));
      
      const attendeeData: AttendeeData[] = eligibleUsers.map((user: any) => ({
        id: user.id,
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        email: user.email || '',
        role: user.roles?.[0] || 'Unknown',
        isPresent: false
      }));
      
      setAttendees(attendeeData);
      console.log('🔍 [ATTENDEES] Final attendee data:', attendeeData.map(a => ({
        id: a.id,
        name: `${a.firstName} ${a.lastName}`,
        email: a.email,
        role: a.role
      })));
    } catch (error) {
      console.error('Failed to load attendees:', error);
      // Only show error toast if we don't have any attendees loaded and it's a real error
      if (attendees.length === 0 && error instanceof Error && !error.message.includes('already been loaded')) {
        toast.error('Failed to load attendees');
      }
    }
  };

  const checkExistingMeeting = async () => {
    if (!token || !audit?.id) return;
    
    try {
      const meetingTypeUpper = meetingType === 'management-review' ? 'MANAGEMENT_REVIEW' : 
                               meetingType.toUpperCase() as 'OPENING' | 'CLOSING';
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
        
        // Handle Management Review differently
        if (meetingType === 'management-review') {
          // Initialize agenda notes for Management Review
          const initialNotes: Record<string, string> = {};
          const initialDiscussed: Record<string, boolean> = {};
          
          if (meeting.agendas && meeting.agendas.length > 0) {
            // Use backend agendas if available
            meeting.agendas.forEach((agenda: any) => {
              // Find the corresponding management review agenda by text
              const mrAgenda = MANAGEMENT_REVIEW_AGENDAS.find(mr => mr.label === agenda.agendaText);
              const agendaKey = mrAgenda?.key;
              
              if (agendaKey) {
                initialNotes[agendaKey] = agenda.notes || '';
                initialDiscussed[agendaKey] = !!agenda.discussed;
              }
            });
          } else {
            // Use static Management Review agendas
            MANAGEMENT_REVIEW_AGENDAS.forEach((agenda) => {
              initialNotes[agenda.key] = '';
              initialDiscussed[agenda.key] = false;
            });
          }
          
          setAgendaNotes(initialNotes);
          setDiscussedAgendasMR(initialDiscussed);
          
          // Management Review meetings don't have attendance, so load attendees from tenant
          if (attendees.length === 0) {
            await loadAttendees();
          }
        } else {
          // Handle Opening/Closing meetings - use existing attendance data
          if (meeting.attendances && meeting.attendances.length > 0) {
            console.log(`✅ Using existing attendance data from meeting:`, meeting.attendances.length, 'attendees');
            
            // Convert meeting attendance data to attendee format
            const existingAttendees: AttendeeData[] = meeting.attendances.map((attendance: any) => {
              // Extract role from user data - check multiple possible sources
              let role = 'Unknown';
              if (attendance.user) {
                // Check if user has roles array
                if (attendance.user.roles && attendance.user.roles.length > 0) {
                  role = attendance.user.roles[0];
                }
                // Check if user has userRoles
                else if (attendance.user.userRoles && attendance.user.userRoles.length > 0) {
                  role = attendance.user.userRoles[0].name;
                }
                // Check if user has defaultRole
                else if (attendance.user.defaultRole) {
                  role = attendance.user.defaultRole.name;
                }
                // Check if user has userDepartmentRoles
                else if (attendance.user.userDepartmentRoles && attendance.user.userDepartmentRoles.length > 0) {
                  role = attendance.user.userDepartmentRoles[0].role.name;
                }
              }
              
              return {
                id: attendance.userId,
                firstName: attendance.user?.firstName || '',
                lastName: attendance.user?.lastName || '',
                email: attendance.user?.email || '',
                role: role,
                isPresent: attendance.present
              };
            });
            
            setAttendees(existingAttendees);
            console.log(`✅ Set attendees from existing meeting data:`, existingAttendees.length, 'attendees');
          } else {
            console.log(`⚠️ No existing attendance data found, will load from tenant users`);
            // Load attendees from tenant if no existing attendance data and we don't have attendees
            if (attendees.length === 0) {
              await loadAttendees();
            }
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
        }
        
        console.log(`✅ Found existing ${meetingTypeUpper} meeting:`, meeting);
      } else {
        // No existing meeting - reset all state for this meeting type
        setExistingMeeting(null);
        setMeetingStarted(false);
        setMeetingSaved(false);
        
        if (meetingType === 'management-review') {
          // Initialize Management Review state
          const initialNotes: Record<string, string> = {};
          const initialDiscussed: Record<string, boolean> = {};
          MANAGEMENT_REVIEW_AGENDAS.forEach((agenda) => {
            initialNotes[agenda.key] = '';
            initialDiscussed[agenda.key] = false;
          });
          setAgendaNotes(initialNotes);
          setDiscussedAgendasMR(initialDiscussed);
        } else {
          setDiscussedAgendas(new Set()); // Reset agenda progress
          // Load attendees from tenant for new meeting if we don't have them
          if (attendees.length === 0) {
            await loadAttendees();
          }
        }
        
        console.log(`📝 No existing ${meetingTypeUpper} meeting found - state reset`);
      }
    } catch (error) {
      console.error('❌ Failed to check existing meeting:', error);
      // Reset state on error
      setExistingMeeting(null);
      setMeetingStarted(false);
      setMeetingSaved(false);
      
      if (meetingType === 'management-review') {
        setAgendaNotes({});
        setDiscussedAgendasMR({});
      } else {
        setDiscussedAgendas(new Set());
        // Try to load attendees as fallback if we don't have them
        if (attendees.length === 0) {
          await loadAttendees();
        }
      }
    }
  };

  // Management Review specific functions
  const handleAgendaNoteChange = (agendaKey: string, value: string) => {
    setAgendaNotes(prev => ({ ...prev, [agendaKey]: value }));
    
    // Save to backend if meeting exists
    if (existingMeeting && !meetingSaved) {
      saveManagementReviewData();
    }
  };

  const saveManagementReviewData = async () => {
    if (!existingMeeting || meetingSaved || !token) return;
    
    try {
      // If meeting has existing agendas, update them; otherwise create new ones
      let agendaUpdates;
      
      if (existingMeeting.agendas && existingMeeting.agendas.length > 0) {
        // Update existing agendas
        agendaUpdates = {
          update: existingMeeting.agendas.map((agenda: any) => {
            // Find the corresponding management review agenda by text
            const mrAgenda = MANAGEMENT_REVIEW_AGENDAS.find(mr => mr.label === agenda.agendaText);
            const agendaKey = mrAgenda?.key;
            
            return {
              agendaId: agenda.id,
              discussed: agendaKey ? (discussedAgendasMR[agendaKey] || false) : agenda.discussed
            };
          })
        };
      } else {
        // Create new agendas
        agendaUpdates = {
          add: MANAGEMENT_REVIEW_AGENDAS.map((agenda, idx) => ({
            agendaText: agenda.label,
            order: idx + 1,
            discussed: discussedAgendasMR[agenda.key] || false,
            notes: agendaNotes[agenda.key] || ''
          }))
        };
      }
      
      await updateMeeting(existingMeeting.id, {
        agendaUpdates,
        notesUpdate: `Management Review Meeting Notes\n\n${MANAGEMENT_REVIEW_AGENDAS.map(agenda => 
          `${agenda.label}:\n${agendaNotes[agenda.key] || 'No notes'}\n`
        ).join('\n')}`
      }, token);
      
      console.log('✅ Management Review data saved to backend');
    } catch (error) {
      console.error('❌ Failed to save Management Review data:', error);
    }
  };

  const handleDiscussedChange = (agendaKey: string, discussed: boolean) => {
    setDiscussedAgendasMR(prev => ({ ...prev, [agendaKey]: discussed }));
    
    // Save to backend if meeting exists
    if (existingMeeting && !meetingSaved) {
      saveManagementReviewData();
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
          const meetingTypeUpper = meetingType === 'management-review' ? 'MANAGEMENT_REVIEW' : 
                                   meetingType.toUpperCase() as 'OPENING' | 'CLOSING';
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
    
    // For Management Review meetings, show invitation first
    if (meetingType === 'management-review' && !existingMeeting) {
      setShowInvitation(true);
      return;
    }
    
    setLoading(true);
    try {
      let meeting = existingMeeting;
      
      // If no existing meeting, create one first
      if (!meeting) {
        const meetingTypeUpper = meetingType === 'management-review' ? 'MANAGEMENT_REVIEW' : 
                                 meetingType.toUpperCase() as 'OPENING' | 'CLOSING';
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
      }
      
      // Start the meeting (set status to ACTIVE)
      if (meeting && meeting.status !== 'ACTIVE') {
        console.log('🎯 Starting meeting...');
        await startMeeting(meeting.id, token);
        console.log('✅ Meeting started successfully');
      }
      
      setMeetingStarted(true);
      toast.success(`${meetingType === 'opening' ? 'Opening' : meetingType === 'closing' ? 'Closing' : 'Management Review'} meeting started successfully`);
      
    } catch (error) {
      console.error('❌ Failed to start meeting:', error);
      toast.error('Failed to start meeting. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateInvitation = async () => {
    if (!invitationData.startTime || !invitationData.endTime || !invitationData.venue) {
      toast.error('Please fill in all invitation details');
      return;
    }
    
    if (!hasManagementReviewDates) {
      toast.error('Management review dates must be set in the audit before creating the meeting');
      return;
    }
    
    setLoading(true);
    try {
      // Debug the date values
      console.log('🔍 [INVITATION] Date debugging:', {
        managementReviewDateFrom,
        managementReviewDateTo,
        invitationData,
        hasManagementReviewDates
      });
      
      // Validate the date before creating
      if (!managementReviewDateFrom || !invitationData.startTime) {
        throw new Error('Management review date and start time are required');
      }
      
      // Create the meeting with invitation data
      let scheduledAt: string;
      try {
        // Extract just the date part (YYYY-MM-DD) from the ISO string
        const dateOnly = managementReviewDateFrom.split('T')[0];
        const dateTimeString = `${dateOnly}T${invitationData.startTime}`;
        console.log('🔍 [INVITATION] Creating date from:', dateTimeString);
        scheduledAt = new Date(dateTimeString).toISOString();
        console.log('✅ [INVITATION] Created scheduledAt:', scheduledAt);
      } catch (dateError) {
        console.error('❌ [INVITATION] Date creation failed:', dateError);
        throw new Error(`Invalid date/time format: ${managementReviewDateFrom} ${invitationData.startTime}`);
      }
      
      const meetingData: MeetingData = {
        type: 'MANAGEMENT_REVIEW',
        scheduledAt,
        venue: invitationData.venue,
        notes: `Management Review Meeting\nDate: ${format(new Date(managementReviewDateFrom), 'EEEE, MMMM dd, yyyy')}\nTime: ${invitationData.startTime} - ${invitationData.endTime}\nVenue: ${invitationData.venue}`,
        agendas: currentAgenda, // Uses the dynamically selected agenda
        attendance: [] // Management Review meetings don't track attendance
      };
      
      console.log('🚀 Creating Management Review meeting with invitation:', meetingData);
      const meeting = await createMeeting(audit.id, meetingData, token);
      setExistingMeeting(meeting);
      setShowInvitation(false);
      setMeetingStarted(true);
      
      // Send invitation messages to attendees
      console.log('📧 Sending invitation messages to attendees');
      const invitationResponse = await fetch(buildApiUrl('/messages/management-review-invitation'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          auditId: audit.id,
          meetingId: meeting.id,
          programTitle: program?.title,
          auditType: formatAuditType(audit?.type || ''),
          meetingDate: format(new Date(managementReviewDateFrom), 'EEEE, MMMM dd, yyyy'),
          startTime: invitationData.startTime,
          endTime: invitationData.endTime,
          venue: invitationData.venue,
          attendeeIds: attendees.map(attendee => attendee.id)
        }),
      });
      
      if (invitationResponse.ok) {
        const invitationResult = await invitationResponse.json();
        console.log('✅ Invitation messages sent successfully:', invitationResult);
        toast.success(`Management Review meeting created and ${invitationResult.data.summary.totalSent} invitations sent successfully`);
      } else {
        console.error('❌ Failed to send invitation messages:', invitationResponse.statusText);
        toast.success('Management Review meeting created successfully, but invitation messages failed to send');
      }
      
    } catch (error) {
      console.error('❌ Failed to create invitation:', error);
      toast.error('Failed to create invitation. Please try again.');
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
      meetingSaved,
      meetingType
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
      // For Management Review meetings, save agenda notes and discussed state first
      if (meetingType === 'management-review') {
        console.log('📝 Saving Management Review meeting data...');
        
        // Prepare agenda updates for Management Review
        let agendaUpdates;
        
        if (existingMeeting.agendas && existingMeeting.agendas.length > 0) {
          // Update existing agendas
          agendaUpdates = {
            update: existingMeeting.agendas.map((agenda: any) => {
              // Find the corresponding management review agenda by text
              const mrAgenda = MANAGEMENT_REVIEW_AGENDAS.find(mr => mr.label === agenda.agendaText);
              const agendaKey = mrAgenda?.key;
              
              return {
                agendaId: agenda.id,
                discussed: agendaKey ? (discussedAgendasMR[agendaKey] || false) : agenda.discussed
              };
            })
          };
        } else {
          // Create new agendas
          agendaUpdates = {
            add: MANAGEMENT_REVIEW_AGENDAS.map((agenda, idx) => ({
              agendaText: agenda.label,
              order: idx + 1,
              discussed: discussedAgendasMR[agenda.key] || false,
              notes: agendaNotes[agenda.key] || ''
            }))
          };
        }
        
        console.log('🔍 [MR_SAVE] Agenda updates:', agendaUpdates);
        
        // Save the meeting data
        await updateMeeting(existingMeeting.id, {
          agendaUpdates,
          notesUpdate: `Management Review Meeting Notes\n\n${MANAGEMENT_REVIEW_AGENDAS.map(agenda => 
            `${agenda.label}:\n${agendaNotes[agenda.key] || 'No notes'}\n`
          ).join('\n')}`
        }, token);
        
        console.log('✅ Management Review meeting data saved successfully');
      }
      
      // Complete the meeting
      console.log('🎯 Completing meeting...');
      await completeMeeting(existingMeeting.id, token);
      console.log('✅ Meeting completed successfully');
      
      setMeetingSaved(true);
      
      // Generate appropriate success message based on meeting type
      let successMessage = '';
      switch (meetingType) {
        case 'opening':
          successMessage = 'Opening meeting completed successfully';
          break;
        case 'closing':
          successMessage = 'Closing meeting completed successfully';
          break;
        case 'management-review':
          successMessage = 'Management Review meeting completed successfully';
          break;
        default:
          successMessage = 'Meeting completed successfully';
      }
      
      toast.success(successMessage);
      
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
            Only team leaders and auditors can manage opening, closing, and management review meetings.
          </p>
        </CardContent>
      </Card>
    );
  }

  // Render Management Review meeting differently
  if (meetingType === 'management-review') {
    return (
      <div className="space-y-6">
        {/* Management Review Invitation Modal */}
        {showInvitation && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white dark:bg-slate-900 rounded-lg p-6 w-full max-w-md mx-4">
              <div className="flex items-center gap-3 mb-6">
                <div className="bg-[#00A79D]/10 p-2 rounded-lg">
                  <Calendar className="h-6 w-6 text-[#00A79D]" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                    Management Review Meeting Invitation
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Schedule and send invitation
                  </p>
                </div>
              </div>
              
              {/* Meeting Information */}
              <div className="space-y-4 mb-6">
                <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-4">
                  <h4 className="font-medium text-slate-900 dark:text-slate-100 mb-2">Meeting Details</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-600 dark:text-slate-400">Program:</span>
                      <span className="font-medium">{program?.title}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600 dark:text-slate-400">Audit Type:</span>
                      <span className="font-medium">{formatAuditType(audit?.type || '')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600 dark:text-slate-400">Management Review Dates:</span>
                      <span className="font-medium">
                        {hasManagementReviewDates 
                          ? `${format(new Date(managementReviewDateFrom), 'MMM dd, yyyy')} - ${format(new Date(managementReviewDateTo), 'MMM dd, yyyy')}`
                          : 'Not set'
                        }
                      </span>
                    </div>
                  </div>
                </div>
                
                {!hasManagementReviewDates && (
                  <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                      <span className="text-sm font-medium text-yellow-800 dark:text-yellow-200">
                        Management Review Dates Required
                      </span>
                    </div>
                    <p className="text-sm text-yellow-700 dark:text-yellow-300 mt-1">
                      Please set the management review dates in the audit settings before creating the meeting.
                    </p>
                  </div>
                )}
              </div>
              
              {/* Invitation Form */}
              <div className="space-y-4">
                {hasManagementReviewDates ? (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Meeting Date
                    </label>
                    <input
                      type="text"
                      value={`${format(new Date(managementReviewDateFrom), 'EEEE, MMMM dd, yyyy')}`}
                      className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 cursor-not-allowed"
                      disabled
                    />
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      Date is set from audit management review dates
                    </p>
                  </div>
                ) : (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Meeting Date
                    </label>
                    <input
                      type="text"
                      value="Management review dates not set"
                      className="w-full px-3 py-2 border border-red-300 dark:border-red-600 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 cursor-not-allowed"
                      disabled
                    />
                  </div>
                )}
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Start Time
                    </label>
                    <input
                      type="time"
                      value={invitationData.startTime}
                      onChange={(e) => setInvitationData(prev => ({ ...prev, startTime: e.target.value }))}
                      className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-[#00A79D] focus:border-transparent dark:bg-slate-800 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                      End Time
                    </label>
                    <input
                      type="time"
                      value={invitationData.endTime}
                      onChange={(e) => setInvitationData(prev => ({ ...prev, endTime: e.target.value }))}
                      className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-[#00A79D] focus:border-transparent dark:bg-slate-800 dark:text-slate-100"
                    />
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Venue
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., Conference Room A, Board Room"
                    value={invitationData.venue}
                    onChange={(e) => setInvitationData(prev => ({ ...prev, venue: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-[#00A79D] focus:border-transparent dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
              </div>
              
              {/* Action Buttons */}
              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => setShowInvitation(false)}
                  className="flex-1 px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateInvitation}
                  disabled={loading || !hasManagementReviewDates}
                  className="flex-1 px-4 py-2 bg-[#00A79D] text-white rounded-lg hover:bg-[#00A79D]/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin inline" />
                      Creating...
                    </>
                  ) : (
                    'Create & Send Invitation'
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Management Review Meeting UI */}
        <div className="space-y-6">
          {/* Meeting Header */}
          <Card className="border-slate-200/60 dark:border-slate-800/60 shadow-sm overflow-hidden">
            <div className="bg-gradient-to-r from-[#6C63FF] to-[#8B7FFF] p-6 text-white">
              <div className="flex items-center gap-3 mb-4">
                <div className="bg-white/20 p-2 rounded-lg">
                  <Calendar className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold">Management Review Meeting</h2>
                  <p className="text-white/80">Manage management review meeting with rich text notes</p>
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
                {hasManagementReviewDates && (
                  <div className="flex items-center gap-2">
                    <CalendarDays className="h-4 w-4 text-white/70" />
                    <span className="text-white/90">Management Review:</span>
                    <span className="font-medium">
                      {format(new Date(managementReviewDateFrom), 'MMM dd')} - {format(new Date(managementReviewDateTo), 'MMM dd')}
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
                    className="px-4 py-2 rounded-lg text-sm font-medium transition-all bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                  >
                    Opening Meeting
                  </button>
                  <button
                    onClick={() => setMeetingType('closing')}
                    className="px-4 py-2 rounded-lg text-sm font-medium transition-all bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                  >
                    Closing Meeting
                  </button>
                  <button
                    onClick={() => setMeetingType('management-review')}
                    className="px-4 py-2 rounded-lg text-sm font-medium transition-all bg-[#6C63FF] text-white shadow-sm"
                  >
                    Management Review
                  </button>
                </div>
                {!meetingSaved && !existingMeeting && (
                  <Button 
                    onClick={() => setShowInvitation(true)}
                    disabled={loading}
                    className="ml-auto bg-[#6C63FF] hover:bg-[#6C63FF]/90 text-white"
                  >
                    {loading ? (
                      <Clock className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Play className="h-4 w-4 mr-2" />
                    )}
                    Create Meeting
                  </Button>
                )}
                {existingMeeting && (
                  <Badge className="ml-auto bg-blue-100 text-blue-800 border-blue-200">
                    {existingMeeting.status === 'COMPLETED' ? 'Completed' : 
                     existingMeeting.status === 'ACTIVE' ? 'Active' : 'Scheduled'}
                  </Badge>
                )}
              </div>
            </div>
          </Card>

          {/* Management Review Agenda Section */}
          <div className="flex-1 flex flex-col gap-6">
            <div className="flex items-center gap-2 mb-2">
              <FileText className="h-5 w-5" />
              <h2 className="text-lg font-semibold">Agenda & Minutes</h2>
            </div>
            <div className="space-y-4">
              {MANAGEMENT_REVIEW_AGENDAS.map((agenda) => {
                const agendaKey = agenda.key;
                const discussed = discussedAgendasMR[agendaKey] || false;
                return (
                  <div key={agendaKey} className="bg-white rounded-xl shadow p-6">
                    <div className="flex items-center justify-between mb-3">
                      <div className="font-semibold text-gray-800">
                        {agenda.label}
                      </div>
                      <div className="flex items-center gap-3">
                        {agenda.isRequired && (
                          <span className="text-xs text-red-500 bg-red-50 px-2 py-1 rounded">
                            Required
                          </span>
                        )}
                        <label className="flex items-center gap-1 text-xs font-medium">
                          <input
                            type="checkbox"
                            checked={discussed}
                            disabled={!canManageMeeting || meetingSaved}
                            onChange={e => handleDiscussedChange(agendaKey, e.target.checked)}
                            className="accent-[#6C63FF]"
                          />
                          Discussed
                        </label>
                      </div>
                    </div>
                    <RichTextEditor
                      value={agendaNotes[agendaKey] || ''}
                      onChange={(value) => handleAgendaNoteChange(agendaKey, value)}
                      placeholder={`Enter notes for ${agenda.label.toLowerCase()}...`}
                      editable={canManageMeeting && !meetingSaved}
                      className="mt-2"
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Action Buttons */}
          {existingMeeting && !meetingSaved && (
            <div className="sticky bottom-0 left-0 w-full bg-white border-t border-gray-200 shadow-lg flex justify-end px-8 py-4 z-20">
              <Button 
                onClick={handleSaveMeeting}
                disabled={loading}
                size="lg"
                className="bg-[#6C63FF] hover:bg-[#6C63FF]/90 text-white border-0 shadow-md"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Saving Meeting...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="mr-2 h-5 w-5" />
                    Complete Meeting
                  </>
                )}
              </Button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Management Review Invitation Modal */}
      {showInvitation && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-slate-900 rounded-lg p-6 w-full max-w-md mx-4">
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-[#00A79D]/10 p-2 rounded-lg">
                <Calendar className="h-6 w-6 text-[#00A79D]" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                  Management Review Meeting Invitation
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Schedule and send invitation
                </p>
              </div>
            </div>
            
            {/* Meeting Information */}
            <div className="space-y-4 mb-6">
              <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-4">
                <h4 className="font-medium text-slate-900 dark:text-slate-100 mb-2">Meeting Details</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-400">Program:</span>
                    <span className="font-medium">{program?.title}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-400">Audit Type:</span>
                    <span className="font-medium">{formatAuditType(audit?.type || '')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-400">Audit Dates:</span>
                    <span className="font-medium">
                      {hasManagementReviewDates 
                        ? `${format(new Date(managementReviewDateFrom), 'MMM dd')} - ${format(new Date(managementReviewDateTo), 'MMM dd')}`
                        : 'N/A'
                      }
                    </span>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Invitation Form */}
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Meeting Date
                </label>
                <input
                  type="date"
                  value={managementReviewDateFrom}
                  onChange={(e) => {
                    const date = new Date(e.target.value);
                    setInvitationData(prev => ({ ...prev, date: date.toISOString().split('T')[0] }));
                  }}
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-[#00A79D] focus:border-transparent dark:bg-slate-800 dark:text-slate-100"
                  disabled
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Start Time
                  </label>
                  <input
                    type="time"
                    value={invitationData.startTime}
                    onChange={(e) => setInvitationData(prev => ({ ...prev, startTime: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-[#00A79D] focus:border-transparent dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    End Time
                  </label>
                  <input
                    type="time"
                    value={invitationData.endTime}
                    onChange={(e) => setInvitationData(prev => ({ ...prev, endTime: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-[#00A79D] focus:border-transparent dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Venue
                </label>
                <input
                  type="text"
                  placeholder="e.g., Conference Room A, Board Room"
                  value={invitationData.venue}
                  onChange={(e) => setInvitationData(prev => ({ ...prev, venue: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-[#00A79D] focus:border-transparent dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>
            
            {/* Action Buttons */}
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowInvitation(false)}
                className="flex-1 px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateInvitation}
                disabled={loading}
                className="flex-1 px-4 py-2 bg-[#00A79D] text-white rounded-lg hover:bg-[#00A79D]/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin inline" />
                    Creating...
                  </>
                ) : (
                  'Create & Send Invitation'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Meeting Header with Context */}
      <Card className="border-slate-200/60 dark:border-slate-800/60 shadow-sm overflow-hidden">
        <div className="bg-gradient-to-r from-[#00A79D] to-[#00B5A3] p-6 text-white">
          <div className="flex items-center gap-3 mb-4">
            <div className="bg-white/20 p-2 rounded-lg">
              <Calendar className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-2xl font-bold">Meeting Management</h2>
              <p className="text-white/80">Manage opening, closing, and management review meetings</p>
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
            {hasManagementReviewDates && (
              <div className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-white/70" />
                <span className="text-white/90">Dates:</span>
                <span className="font-medium">
                  {format(new Date(managementReviewDateFrom), 'MMM dd')} - {format(new Date(managementReviewDateTo), 'MMM dd')}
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
              <button
                onClick={() => setMeetingType('management-review')}
                disabled={meetingStarted && (meetingType === 'opening' || meetingType === 'closing') && existingMeeting?.status !== 'COMPLETED'}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                } ${(meetingStarted && (meetingType === 'opening' || meetingType === 'closing') && existingMeeting?.status !== 'COMPLETED') ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                Management Review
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
