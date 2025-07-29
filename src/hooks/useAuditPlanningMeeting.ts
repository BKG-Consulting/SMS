import { useState, useCallback } from 'react';
import * as api from '@/api/auditService';
import { getAuditorDashboardData } from '@/app/(protected)/auditors/fetch';
import { useMeetingsStore } from '@/store/meetingsStore';

export function useAuditPlanningMeeting(token: string) {
  const {
    meetings,
    setMeetings,
    addMeeting,
    updateMeeting: updateMeetingInStore,
    removeMeeting,
    loading,
    setLoading,
    error,
    setError,
  } = useMeetingsStore();
  const [meeting, setMeeting] = useState<any | null>(null);
  const [attendances, setAttendances] = useState<any[]>([]);
  const [agendas, setAgendas] = useState<any[]>([]);

  // Fetch all meetings for an audit or all meetings for the user
  const fetchMeetings = useCallback(async (auditId?: string) => {
    setLoading(true); setError(null);
    try {
      let res;
      if (auditId) {
        res = await api.getPlanningMeetingsByAudit(auditId, token);
        setMeetings(res.meetings || []);
      } else {
        // Fetch all meetings for the user from the dashboard endpoint
        const dashboardData = await getAuditorDashboardData(token);
        // Debug: log raw planningMeetings data from API
        console.log('DEBUG: RAW planningMeetings from API (planning-meetings page):', dashboardData.planningMeetings);
        const meetingsData = dashboardData.planningMeetings?.map((meeting: any) => {
          // Use audit.auditProgramId as programId
          const programId = meeting.audit?.auditProgramId || meeting.programId || meeting.audit?.auditProgram?.id;
          if (!programId) {
            console.warn('DEBUG: Missing programId for meeting', meeting);
          }
          return {
            id: meeting.id,
            scheduledAt: meeting.scheduledAt,
            auditNo: String(meeting.audit.auditNo || ''),
            programTitle: String(meeting.audit.auditProgram?.title || ''),
            attendees: meeting.attendances?.length || 0,
            agendaItems: meeting.agendas?.length || 0,
            notes: meeting.notes,
            auditId: meeting.auditId || meeting.audit?.id,
            programId, // always set
            createdBy: meeting.createdBy,
          };
        }) || [];
        setMeetings(meetingsData);
      }
    } catch (e: any) {
      setError(e.message || 'Failed to fetch meetings');
    } finally {
      setLoading(false);
    }
  }, [token, setMeetings, setLoading, setError]);

  // Fetch a single meeting by id
  const fetchMeeting = useCallback(async (meetingId: string) => {
    setLoading(true); setError(null);
    try {
      const res = await api.getPlanningMeetingById(meetingId, token);
      setMeeting(res.meeting || null);
      setAttendances(res.meeting?.attendances || []);
      setAgendas(res.meeting?.agendas || []);
    } catch (e: any) {
      setError(e.message || 'Failed to fetch meeting');
    } finally {
      setLoading(false);
    }
  }, [token, setLoading, setError]);

  // Create a new planning meeting
  const createMeeting = useCallback(async (auditId: string, data: { 
    scheduledAtLocal: string; 
    timeZone: string; 
    notes?: string;
    attendance?: Array<{ userId: string; present: boolean; remarks?: string }>;
    agendas?: string[];
  }) => {
    setLoading(true); setError(null);
    try {
      const res = await api.createPlanningMeeting(auditId, data, token);
      setMeeting(res.meeting);
      addMeeting(res.meeting);
      return res; // Return the full response including action information
    } catch (e: any) {
      setError(e.message || 'Failed to create meeting');
      throw e;
    } finally {
      setLoading(false);
    }
  }, [token, addMeeting, setLoading, setError]);

  // Update a planning meeting
  const updateMeeting = useCallback(async (meetingId: string, data: { scheduledAt?: string; notes?: string }) => {
    setLoading(true); setError(null);
    try {
      const res = await api.updatePlanningMeeting(meetingId, data, token);
      setMeeting(res.meeting);
      updateMeetingInStore(res.meeting);
      return res.meeting;
    } catch (e: any) {
      setError(e.message || 'Failed to update meeting');
      throw e;
    } finally {
      setLoading(false);
    }
  }, [token, updateMeetingInStore, setLoading, setError]);

  // Delete a planning meeting
  const deleteMeeting = useCallback(async (meetingId: string) => {
    setLoading(true); setError(null);
    try {
      await api.deletePlanningMeeting(meetingId, token);
      setMeeting(null);
      removeMeeting(meetingId);
    } catch (e: any) {
      setError(e.message || 'Failed to delete meeting');
      throw e;
    } finally {
      setLoading(false);
    }
  }, [token, removeMeeting, setLoading, setError]);

  // Attendance
  const fetchAttendances = useCallback(async (meetingId: string) => {
    setLoading(true); setError(null);
    try {
      const res = await api.getAttendancesByMeeting(meetingId, token);
      setAttendances(res.attendances || []);
    } catch (e: any) {
      setError(e.message || 'Failed to fetch attendances');
    } finally {
      setLoading(false);
    }
  }, [token, setLoading, setError]);

  const addOrUpdateAttendance = useCallback(async (meetingId: string, data: { userId: string; present: boolean; remarks?: string }) => {
    setLoading(true); setError(null);
    try {
      const res = await api.addOrUpdateAttendance(meetingId, data, token);
      await fetchAttendances(meetingId);
      return res.attendance;
    } catch (e: any) {
      setError(e.message || 'Failed to record attendance');
      throw e;
    } finally {
      setLoading(false);
    }
  }, [token, fetchAttendances, setLoading, setError]);

  // Agendas
  const fetchAgendas = useCallback(async (meetingId: string) => {
    setLoading(true); setError(null);
    try {
      const res = await api.getAgendasByMeeting(meetingId, token);
      setAgendas(res.agendas || []);
    } catch (e: any) {
      setError(e.message || 'Failed to fetch agendas');
    } finally {
      setLoading(false);
    }
  }, [token, setLoading, setError]);

  const addAgendaItem = useCallback(async (meetingId: string, data: { agendaText: string; order: number }) => {
    setLoading(true); setError(null);
    try {
      const res = await api.addAgendaItem(meetingId, data, token);
      await fetchAgendas(meetingId);
      return res.agenda;
    } catch (e: any) {
      setError(e.message || 'Failed to add agenda item');
      throw e;
    } finally {
      setLoading(false);
    }
  }, [token, fetchAgendas, setLoading, setError]);

  const deleteAgendaItem = useCallback(async (agendaId: string, meetingId: string) => {
    setLoading(true); setError(null);
    try {
      await api.deleteAgendaItem(agendaId, token);
      await fetchAgendas(meetingId);
    } catch (e: any) {
      setError(e.message || 'Failed to delete agenda item');
      throw e;
    } finally {
      setLoading(false);
    }
  }, [token, fetchAgendas, setLoading, setError]);

  return {
    meetings,
    meeting,
    attendances,
    agendas,
    loading,
    error,
    fetchMeetings,
    fetchMeeting,
    createMeeting,
    updateMeeting,
    deleteMeeting,
    fetchAttendances,
    addOrUpdateAttendance,
    fetchAgendas,
    addAgendaItem,
    deleteAgendaItem,
    setMeeting, // for manual state update if needed
  };
} 