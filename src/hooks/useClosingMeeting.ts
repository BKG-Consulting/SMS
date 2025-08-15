import { useState, useCallback } from 'react';
import { closingMeetingService, ClosingMeeting, CreateClosingMeetingData, UpdateAttendanceData, UpdateAgendaData } from '@/api/closingMeetingService';

export function useClosingMeeting(accessToken: string) {
  const [meeting, setMeeting] = useState<ClosingMeeting | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Create a new closing meeting
   */
  const createClosingMeeting = useCallback(async (auditId: string, data: CreateClosingMeetingData) => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await closingMeetingService.createClosingMeeting(auditId, data, accessToken);
      setMeeting(result.meeting);
      return result;
    } catch (err: any) {
      setError(err.message || 'Failed to create closing meeting');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  /**
   * Get closing meeting by ID
   */
  const getClosingMeetingById = useCallback(async (meetingId: string) => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await closingMeetingService.getClosingMeetingById(meetingId, accessToken);
      setMeeting(result.meeting);
      return result;
    } catch (err: any) {
      setError(err.message || 'Failed to get closing meeting');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  /**
   * Get closing meeting by audit ID
   */
  const getClosingMeetingByAudit = useCallback(async (auditId: string) => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await closingMeetingService.getClosingMeetingByAudit(auditId, accessToken);
      if (result && result.meeting) {
        setMeeting(result.meeting);
      } else {
        // No meeting found - this is normal for new audits
        setMeeting(null);
      }
      return result;
    } catch (err: any) {
      setError(err.message || 'Failed to get closing meeting');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  /**
   * Get closing meeting attendees
   */
  const getClosingMeetingAttendees = useCallback(async (auditId: string) => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await closingMeetingService.getClosingMeetingAttendees(auditId, accessToken);
      return result;
    } catch (err: any) {
      setError(err.message || 'Failed to fetch closing meeting attendees');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  /**
   * Update attendance for a closing meeting
   */
  const updateAttendance = useCallback(async (meetingId: string, data: UpdateAttendanceData) => {
    setError(null);
    
    try {
      const result = await closingMeetingService.updateAttendance(meetingId, data, accessToken);
      
      // Update local meeting state immediately without full refresh
      if (meeting) {
        const existingAttendanceIndex = meeting.attendances.findIndex(att => att.userId === data.userId);
        
        if (existingAttendanceIndex !== -1) {
          // Update existing attendance
          const updatedAttendances = [...meeting.attendances];
          updatedAttendances[existingAttendanceIndex] = {
            ...updatedAttendances[existingAttendanceIndex],
            present: data.present,
            remarks: data.remarks
          };
          
          setMeeting({
            ...meeting,
            attendances: updatedAttendances
          });
        } else {
          // For new attendance records, refresh the meeting data to get complete user info
          // This is because the backend doesn't return user info in the update response
          await getClosingMeetingById(meeting.id);
        }
      }
      
      return result;
    } catch (err: any) {
      setError(err.message || 'Failed to update attendance');
      throw err;
    }
  }, [accessToken, meeting]);

  /**
   * Update agenda item discussion status
   */
  const updateAgendaDiscussed = useCallback(async (agendaId: string, data: UpdateAgendaData) => {
    setError(null);
    
    try {
      const result = await closingMeetingService.updateAgendaDiscussed(agendaId, data, accessToken);
      
      // Update local meeting state immediately without full refresh
      if (meeting) {
        const updatedAgendas = meeting.agendas.map(agenda => 
          agenda.id === agendaId 
            ? { ...agenda, discussed: data.discussed, notes: data.notes }
            : agenda
        );
        setMeeting({ ...meeting, agendas: updatedAgendas });
      }
      
      return result;
    } catch (err: any) {
      setError(err.message || 'Failed to update agenda item');
      throw err;
    }
  }, [accessToken, meeting]);

  /**
   * Update meeting notes
   */
  const updateMeetingNotes = useCallback(async (meetingId: string, notes: string) => {
    setError(null);
    
    try {
      const result = await closingMeetingService.updateMeetingNotes(meetingId, notes, accessToken);
      
      // Update local meeting state immediately without full refresh
      if (meeting) {
        setMeeting({ ...meeting, notes });
      }
      
      return result;
    } catch (err: any) {
      setError(err.message || 'Failed to update meeting notes');
      throw err;
    }
  }, [accessToken, meeting]);

  /**
   * Start meeting
   */
  const startMeeting = useCallback(async (meetingId: string) => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await closingMeetingService.startMeeting(meetingId, accessToken);
      setMeeting(result.meeting);
      return result;
    } catch (err: any) {
      setError(err.message || 'Failed to start meeting');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  /**
   * Complete meeting
   */
  const completeMeeting = useCallback(async (meetingId: string) => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await closingMeetingService.completeMeeting(meetingId, accessToken);
      setMeeting(result.meeting);
      return result;
    } catch (err: any) {
      setError(err.message || 'Failed to complete meeting');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  /**
   * Archive meeting
   */
  const archiveMeeting = useCallback(async (meetingId: string) => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await closingMeetingService.archiveMeeting(meetingId, accessToken);
      setMeeting(result.meeting);
      return result;
    } catch (err: any) {
      setError(err.message || 'Failed to archive meeting');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  /**
   * Clear error
   */
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  /**
   * Reset state
   */
  const reset = useCallback(() => {
    setMeeting(null);
    setLoading(false);
    setError(null);
  }, []);

  return {
    meeting,
    loading,
    error,
    createClosingMeeting,
    getClosingMeetingById,
    getClosingMeetingByAudit,
    updateAttendance,
    updateAgendaDiscussed,
    updateMeetingNotes,
    startMeeting,
    completeMeeting,
    archiveMeeting,
    getClosingMeetingAttendees,
    clearError,
    reset
  };
} 