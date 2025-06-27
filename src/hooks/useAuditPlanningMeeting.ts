import { useState, useCallback } from 'react';
import * as api from '@/api/auditService';

export function useAuditPlanningMeeting(token: string) {
  const [meetings, setMeetings] = useState<any[]>([]);
  const [meeting, setMeeting] = useState<any | null>(null);
  const [attendances, setAttendances] = useState<any[]>([]);
  const [agendas, setAgendas] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch all meetings for an audit
  const fetchMeetings = useCallback(async (auditId: string) => {
    setLoading(true); setError(null);
    try {
      const res = await api.getPlanningMeetingsByAudit(auditId, token);
      setMeetings(res.meetings || []);
    } catch (e: any) {
      setError(e.message || 'Failed to fetch meetings');
    } finally {
      setLoading(false);
    }
  }, [token]);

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
  }, [token]);

  // Create a new planning meeting
  const createMeeting = useCallback(async (auditId: string, data: { scheduledAt?: string; notes?: string }) => {
    setLoading(true); setError(null);
    try {
      const res = await api.createPlanningMeeting(auditId, data, token);
      setMeeting(res.meeting);
      return res.meeting;
    } catch (e: any) {
      setError(e.message || 'Failed to create meeting');
      throw e;
    } finally {
      setLoading(false);
    }
  }, [token]);

  // Update a planning meeting
  const updateMeeting = useCallback(async (meetingId: string, data: { scheduledAt?: string; notes?: string }) => {
    setLoading(true); setError(null);
    try {
      const res = await api.updatePlanningMeeting(meetingId, data, token);
      setMeeting(res.meeting);
      return res.meeting;
    } catch (e: any) {
      setError(e.message || 'Failed to update meeting');
      throw e;
    } finally {
      setLoading(false);
    }
  }, [token]);

  // Delete a planning meeting
  const deleteMeeting = useCallback(async (meetingId: string) => {
    setLoading(true); setError(null);
    try {
      await api.deletePlanningMeeting(meetingId, token);
      setMeeting(null);
    } catch (e: any) {
      setError(e.message || 'Failed to delete meeting');
      throw e;
    } finally {
      setLoading(false);
    }
  }, [token]);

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
  }, [token]);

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
  }, [token, fetchAttendances]);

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
  }, [token]);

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
  }, [token, fetchAgendas]);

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
  }, [token, fetchAgendas]);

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