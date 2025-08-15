import { useState, useEffect } from 'react';
import React from 'react';
import { useAuth } from '@/context/auth-context';
import { MeetingType, AttendeeData, MeetingCompletionStatus } from '../types';
import { planningMeetingService } from '@/api/planningMeetingService';
import { openingMeetingService } from '@/api/openingMeetingService';
import { closingMeetingService } from '@/api/closingMeetingService';
import { getUsersForTenant } from '@/api/tenantService';
import { toast } from 'sonner';

// Helper function to get meetings by type using the appropriate service
const getMeetingsByType = async (auditId: string, meetingType: string, token: string) => {
  try {
    switch (meetingType) {
      case 'PLANNING':
      case 'MANAGEMENT_REVIEW':
        const planningResult = await planningMeetingService.getPlanningMeetingsByAudit(auditId, meetingType);
        return planningResult.meetings || [];
      
      case 'OPENING':
        const openingResult = await openingMeetingService.getOpeningMeetingByAudit(auditId, token);
        return openingResult ? [openingResult.meeting] : [];
      
      case 'CLOSING':
        const closingResult = await closingMeetingService.getClosingMeetingByAudit(auditId, token);
        return closingResult ? [closingResult.meeting] : [];
      
      default:
        console.warn(`Unknown meeting type: ${meetingType}`);
        return [];
    }
  } catch (error) {
    console.error(`Failed to get meetings for type ${meetingType}:`, error);
    return [];
  }
};

export const useMeetingState = (audit: any, meetingType: MeetingType) => {
  const { user, token } = useAuth();
  
  // Core state
  const [allAttendees, setAllAttendees] = useState<AttendeeData[]>([]); // All available attendees
  const [attendees, setAttendees] = useState<AttendeeData[]>([]); // Meeting-specific attendance
  const [discussedAgendas, setDiscussedAgendas] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(false);
  const [meetingStarted, setMeetingStarted] = useState(false);
  const [existingMeeting, setExistingMeeting] = useState<any>(null);
  const [meetingSaved, setMeetingSaved] = useState(false);
  
  // Management Review specific state
  const [agendaNotes, setAgendaNotes] = useState<Record<string, string>>({});
  const [discussedAgendasMR, setDiscussedAgendasMR] = useState<Record<string, boolean>>({});
  
  // Completion tracking
  const [meetingCompletionStatus, setMeetingCompletionStatus] = useState<MeetingCompletionStatus>({
    opening: false,
    closing: false,
    'management-review': false
  });

  // Permission checks
  const isTeamLeader = user?.id === audit?.teamLeader?.id;
  const isAuditorInTeam = audit?.teamMembers?.some((member: any) => 
    (member.userId === user?.id || member.user?.id === user?.id) && 
    (member.role === 'AUDITOR' || member.role === 'TEAM_LEADER')
  );
  const hasAuditorRole = user?.userRoles?.some((role: any) => role.name === 'AUDITOR');
  const canManageMeeting = isTeamLeader || isAuditorInTeam || hasAuditorRole;

  // Load attendees
  const loadAttendees = async () => {
    if (!token || !user?.tenantId || allAttendees.length > 0) return;
    
    try {
      const response = await getUsersForTenant(user.tenantId, token);
      const users = response.users || response || [];
      
      const eligibleUsers = users.filter((user: any) => {
        const hasRoles = user.roles && user.roles.length > 0;
        const hasNonUserRole = user.roles && user.roles.some((role: any) => {
          const roleName = typeof role === 'string' ? role : role.name;
          return roleName && roleName.toUpperCase() !== 'USER';
        });
        return hasRoles && hasNonUserRole;
      });
      
      const attendeeData: AttendeeData[] = eligibleUsers.map((user: any) => ({
        id: user.id,
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        email: user.email || '',
        role: user.roles?.[0] || 'Unknown',
        isPresent: false
      }));
      
      setAllAttendees(attendeeData);
      setAttendees(attendeeData); // Initialize meeting-specific attendees
    } catch (error) {
      console.error('Failed to load attendees:', error);
      if (allAttendees.length === 0) {
        toast.error('Failed to load attendees');
      }
    }
  };

  // Check existing meeting
  const checkExistingMeeting = async () => {
    if (!token || !audit?.id) return;
    
    try {
      const meetingTypeUpper = meetingType === 'management-review' ? 'MANAGEMENT_REVIEW' : 
                               meetingType.toUpperCase() as 'OPENING' | 'CLOSING';
      const meetings = await getMeetingsByType(audit.id, meetingTypeUpper, token);
      
      if (meetings.length > 0) {
        const meeting = meetings[0];
        if (!meeting.id) return;
        
        setExistingMeeting(meeting);
        setMeetingStarted(meeting.status === 'ACTIVE' || meeting.status === 'COMPLETED');
        setMeetingSaved(meeting.status === 'COMPLETED');
        
        // Handle meeting-specific data loading
        if (meetingType === 'management-review') {
          // Load management review specific data
          const initialNotes: Record<string, string> = {};
          const initialDiscussed: Record<string, boolean> = {};
          
          if (meeting.agendas && meeting.agendas.length > 0) {
            meeting.agendas.forEach((agenda: any) => {
              if (agenda.agendaText) {
                initialNotes[agenda.agendaText] = agenda.notes || '';
                initialDiscussed[agenda.agendaText] = agenda.discussed || false;
              }
            });
          }
          
          setAgendaNotes(initialNotes);
          setDiscussedAgendasMR(initialDiscussed);
        } else {
          // Handle opening/closing meeting data
          if (meeting.attendances && meeting.attendances.length > 0) {
            // Map existing attendance to current attendees list
            const existingAttendees: AttendeeData[] = allAttendees.map(attendee => {
              const attendanceRecord = meeting.attendances?.find((a: any) => a.userId === attendee.id);
              return {
                ...attendee,
                isPresent: attendanceRecord ? attendanceRecord.present : false
              };
            });
            
            setAttendees(existingAttendees);
            
            const discussedSet = new Set<number>();
            if (meeting.agendas) {
              meeting.agendas.forEach((agenda: any, index: number) => {
                if (agenda.discussed) {
                  discussedSet.add(index);
                }
              });
            }
            setDiscussedAgendas(discussedSet);
          } else {
            // No existing attendance, use fresh attendees list
            setAttendees(allAttendees.map(attendee => ({ ...attendee, isPresent: false })));
          }
        }
      } else {
        // No existing meeting found - reset to initial state for this meeting type
        setExistingMeeting(null);
        setMeetingStarted(false);
        setMeetingSaved(false);
        
        // Reset meeting-specific state
        if (meetingType === 'management-review') {
          setAgendaNotes({});
          setDiscussedAgendasMR({});
        } else {
          setDiscussedAgendas(new Set());
          // Reset attendance to fresh state for opening/closing meetings
          if (allAttendees.length > 0) {
            setAttendees(allAttendees.map(attendee => ({ ...attendee, isPresent: false })));
          }
        }
      }
    } catch (error) {
      console.error('Failed to check existing meeting:', error);
      // Reset to initial state on error
      setExistingMeeting(null);
      setMeetingStarted(false);
      setMeetingSaved(false);
      
      if (meetingType === 'management-review') {
        setAgendaNotes({});
        setDiscussedAgendasMR({});
      } else {
        setDiscussedAgendas(new Set());
        if (allAttendees.length > 0) {
          setAttendees(allAttendees.map(attendee => ({ ...attendee, isPresent: false })));
        }
      }
    }
  };

  // Check completion status
  const checkCompletionStatus = async () => {
    if (!token || !audit?.id) return;
    
    const statuses = {
      opening: await isMeetingCompleted('opening'),
      closing: await isMeetingCompleted('closing'),
      'management-review': await isMeetingCompleted('management-review')
    };
    
    console.log('Setting completion status:', statuses);
    setMeetingCompletionStatus(statuses);
  };

  const isMeetingCompleted = async (meetingTypeToCheck: string) => {
    if (!token || !audit?.id) return false;
    
    try {
      const meetingTypeUpper = meetingTypeToCheck === 'management-review' ? 'MANAGEMENT_REVIEW' : 
                               meetingTypeToCheck.toUpperCase() as 'OPENING' | 'CLOSING';
      const meetings = await getMeetingsByType(audit.id, meetingTypeUpper, token);
      const isCompleted = meetings.length > 0 && meetings[0].status === 'COMPLETED';
      console.log(`Meeting ${meetingTypeToCheck} completion status:`, isCompleted, meetings[0]?.status);
      return isCompleted;
    } catch (error) {
      console.error(`Error checking ${meetingTypeToCheck} meeting status:`, error);
      return false;
    }
  };

  // Effects
  useEffect(() => {
    // Check for existing meeting when meeting type changes
    checkExistingMeeting();
  }, [meetingType]);

  // Load attendees once on mount
  useEffect(() => {
    if (allAttendees.length === 0) {
      loadAttendees();
    }
  }, []);

  // Initialize attendees when allAttendees are loaded
  useEffect(() => {
    if (allAttendees.length > 0 && attendees.length === 0) {
      setAttendees(allAttendees.map(attendee => ({ ...attendee, isPresent: false })));
    }
  }, [allAttendees, attendees.length]);

  useEffect(() => {
    checkCompletionStatus();
  }, [audit?.id, token]);

  // Refresh completion status when a meeting is saved
  useEffect(() => {
    if (meetingSaved && existingMeeting) {
      // Refresh completion status from backend to ensure accuracy
      checkCompletionStatus();
    }
  }, [meetingSaved, existingMeeting]);

  return {
    // State
    attendees,
    setAttendees: setAttendees as React.Dispatch<React.SetStateAction<any[]>>,
    discussedAgendas,
    setDiscussedAgendas: setDiscussedAgendas as React.Dispatch<React.SetStateAction<Set<number>>>,
    loading,
    setLoading,
    meetingStarted,
    setMeetingStarted,
    existingMeeting,
    setExistingMeeting,
    meetingSaved,
    setMeetingSaved,
    agendaNotes,
    setAgendaNotes,
    discussedAgendasMR,
    setDiscussedAgendasMR,
    meetingCompletionStatus,
    
    // Permissions
    canManageMeeting,
    
    // Actions
    loadAttendees,
    checkExistingMeeting,
    checkCompletionStatus
  };
}; 