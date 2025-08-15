import { useState, useCallback } from 'react';
import { openingMeetingService, OpeningMeeting, CreateOpeningMeetingData, UpdateAttendanceData, UpdateAgendaData } from '@/api/openingMeetingService';

export function useOpeningMeeting(accessToken: string) {
  const [meeting, setMeeting] = useState<OpeningMeeting | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Create a new opening meeting
   */
  const createOpeningMeeting = useCallback(async (auditId: string, data: CreateOpeningMeetingData) => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await openingMeetingService.createOpeningMeeting(auditId, data, accessToken);
      setMeeting(result.meeting);
      return result;
    } catch (err: any) {
      setError(err.message || 'Failed to create opening meeting');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  /**
   * Get opening meeting by ID
   */
  const getOpeningMeetingById = useCallback(async (meetingId: string) => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await openingMeetingService.getOpeningMeetingById(meetingId, accessToken);
      setMeeting(result.meeting);
      return result;
    } catch (err: any) {
      setError(err.message || 'Failed to fetch opening meeting');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  /**
   * Get opening meeting for a specific audit
   */
  const getOpeningMeetingByAudit = useCallback(async (auditId: string) => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await openingMeetingService.getOpeningMeetingByAudit(auditId, accessToken);
      if (result) {
        setMeeting(result.meeting);
      } else {
        setMeeting(null);
      }
      return result;
    } catch (err: any) {
      setError(err.message || 'Failed to fetch opening meeting');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  /**
   * Update attendance
   */
  const updateAttendance = useCallback(async (meetingId: string, data: UpdateAttendanceData) => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await openingMeetingService.updateAttendance(meetingId, data, accessToken);
      
      // Update the meeting state with new attendance data
      if (meeting) {
        const updatedAttendances = meeting.attendances.map(att => 
          att.userId === data.userId 
            ? { ...att, present: data.present, remarks: data.remarks }
            : att
        );
        setMeeting({ ...meeting, attendances: updatedAttendances });
      }
      
      return result;
    } catch (err: any) {
      setError(err.message || 'Failed to update attendance');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [accessToken, meeting]);

  /**
   * Update agenda item discussion status
   */
  const updateAgendaDiscussed = useCallback(async (agendaId: string, data: UpdateAgendaData) => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await openingMeetingService.updateAgendaDiscussed(agendaId, data, accessToken);
      
      // Update the meeting state with new agenda data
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
    } finally {
      setLoading(false);
    }
  }, [accessToken, meeting]);

  /**
   * Start meeting
   */
  const startMeeting = useCallback(async (meetingId: string) => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await openingMeetingService.startMeeting(meetingId, accessToken);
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
      const result = await openingMeetingService.completeMeeting(meetingId, accessToken);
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
   * Update meeting notes
   */
  const updateMeetingNotes = useCallback(async (meetingId: string, notes: string) => {
    setError(null);
    
    try {
      const result = await openingMeetingService.updateMeetingNotes(meetingId, notes, accessToken);
      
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
   * Get opening meeting attendees
   */
  const getOpeningMeetingAttendees = useCallback(async (auditId: string) => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await openingMeetingService.getOpeningMeetingAttendees(auditId, accessToken);
      return result;
    } catch (err: any) {
      setError(err.message || 'Failed to fetch opening meeting attendees');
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
      const result = await openingMeetingService.archiveMeeting(meetingId, accessToken);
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
    createOpeningMeeting,
    getOpeningMeetingById,
    getOpeningMeetingByAudit,
    updateAttendance,
    updateAgendaDiscussed,
    updateMeetingNotes,
    startMeeting,
    completeMeeting,
    archiveMeeting,
    getOpeningMeetingAttendees,
    clearError,
    reset
  };
} 