import { useCallback, useEffect, useMemo, useRef } from 'react';
import { usePlanningMeetingStore } from '@/store/planningMeetingStore';
import { planningMeetingService } from '@/api/planningMeetingService';
import { 
  PlanningMeeting, 
  CreatePlanningMeetingData, 
  UpdatePlanningMeetingData,
  AttendanceData,
  AgendaData,
  MeetingFilters
} from '@/types/planningMeeting';
import { useAuthStore } from '@/store/authStore';
import { toast } from 'sonner';

interface UsePlanningMeetingOptions {
  enableAutoRefresh?: boolean;
  refreshInterval?: number;
  enableRealTime?: boolean;
}

export function usePlanningMeeting(options: UsePlanningMeetingOptions = {}) {
  const {
    enableAutoRefresh = true,
    refreshInterval = 30000, // 30 seconds
    enableRealTime = true,
  } = options;

  const { accessToken } = useAuthStore();
  const {
    meetings,
    currentMeeting,
    loading,
    error,
    filters,
    stats,
    setLoading,
    setError,
    setMeetings,
    addMeeting,
    updateMeeting,
    removeMeeting,
    setCurrentMeeting,
    updateAttendance,
    addAgendaItem,
    removeAgendaItem,
    setFilters,
    setStats,
    getFilteredMeetings,
    getMeetingById,
    getUpcomingMeetings,
    getTodayMeetings,
  } = usePlanningMeetingStore();

  const refreshTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const unsubscribeRef = useRef<(() => void) | null>(null);

  // Memoized computed values
  const filteredMeetings = useMemo(() => getFilteredMeetings(), [getFilteredMeetings]);
  const upcomingMeetings = useMemo(() => getUpcomingMeetings(), [getUpcomingMeetings]);
  const todayMeetings = useMemo(() => getTodayMeetings(), [getTodayMeetings]);

  // Fetch all meetings for the current user
  const fetchMeetings = useCallback(async () => {
    if (!accessToken) return;

    setLoading(true);
    setError(null);

    try {
      // Fetch from dashboard endpoint which includes planning meetings
      const response = await fetch('/api/auditor-dashboard', {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch meetings');
      }

      const data = await response.json();
      const meetingsData = data.planningMeetings?.map((meeting: any) => ({
        id: meeting.id,
        auditId: meeting.auditId,
        scheduledAt: meeting.scheduledAt,
        scheduledAtLocal: meeting.scheduledAtLocal,
        timeZone: meeting.timeZone,
        notes: meeting.notes,
        status: meeting.status,
        type: meeting.type,
        archived: meeting.archived,
        createdAt: meeting.createdAt,
        updatedAt: meeting.updatedAt,
        audit: meeting.audit,
        createdBy: meeting.createdBy,
        attendances: meeting.attendances || [],
        agendas: meeting.agendas || [],
      })) || [];

      setMeetings(meetingsData);

      // Update stats
      const statsResponse = await planningMeetingService.getPlanningMeetingStats();
      setStats(statsResponse.stats);

    } catch (error: any) {
      setError(error.message);
      toast.error('Failed to fetch planning meetings');
    } finally {
      setLoading(false);
    }
  }, [accessToken, setLoading, setError, setMeetings, setStats]);

  // Fetch a single meeting with full details
  const fetchMeeting = useCallback(async (meetingId: string) => {
    if (!accessToken) return;

    setLoading(true);
    setError(null);

    try {
      const response = await planningMeetingService.getPlanningMeetingFullDetails(meetingId);
      setCurrentMeeting(response.meeting);
      return response.meeting;
    } catch (error: any) {
      setError(error.message);
      toast.error('Failed to fetch meeting details');
      throw error;
    } finally {
      setLoading(false);
    }
  }, [accessToken, setLoading, setError, setCurrentMeeting]);

  // Create a new planning meeting
  const createMeeting = useCallback(async (auditId: string, data: CreatePlanningMeetingData) => {
    if (!accessToken) throw new Error('No access token');

    setLoading(true);
    setError(null);

    try {
      const response = await planningMeetingService.createPlanningMeeting(auditId, data);
      addMeeting(response.meeting);
      toast.success('Planning meeting created successfully');
      return response.meeting;
    } catch (error: any) {
      setError(error.message);
      toast.error('Failed to create planning meeting');
      throw error;
    } finally {
      setLoading(false);
    }
  }, [accessToken, setLoading, setError, addMeeting]);

  // Update a planning meeting
  const updateMeetingData = useCallback(async (meetingId: string, data: UpdatePlanningMeetingData) => {
    if (!accessToken) throw new Error('No access token');

    setLoading(true);
    setError(null);

    try {
      const response = await planningMeetingService.updatePlanningMeeting(meetingId, data);
      updateMeeting(response.meeting);
      toast.success('Meeting updated successfully');
      return response.meeting;
    } catch (error: any) {
      setError(error.message);
      toast.error('Failed to update meeting');
      throw error;
    } finally {
      setLoading(false);
    }
  }, [accessToken, setLoading, setError, updateMeeting]);

  // Delete a planning meeting
  const deleteMeeting = useCallback(async (meetingId: string) => {
    if (!accessToken) throw new Error('No access token');

    setLoading(true);
    setError(null);

    try {
      await planningMeetingService.deletePlanningMeeting(meetingId);
      removeMeeting(meetingId);
      toast.success('Meeting deleted successfully');
    } catch (error: any) {
      setError(error.message);
      toast.error('Failed to delete meeting');
      throw error;
    } finally {
      setLoading(false);
    }
  }, [accessToken, setLoading, setError, removeMeeting]);

  // Start a planning meeting
  const startMeeting = useCallback(async (meetingId: string) => {
    if (!accessToken) throw new Error('No access token');

    setLoading(true);
    setError(null);

    try {
      const response = await planningMeetingService.startPlanningMeeting(meetingId);
      updateMeeting(response.meeting);
      toast.success('Meeting started successfully');
      return response.meeting;
    } catch (error: any) {
      setError(error.message);
      toast.error('Failed to start meeting');
      throw error;
    } finally {
      setLoading(false);
    }
  }, [accessToken, setLoading, setError, updateMeeting]);

  // Complete a planning meeting
  const completeMeeting = useCallback(async (meetingId: string) => {
    if (!accessToken) throw new Error('No access token');

    setLoading(true);
    setError(null);

    try {
      const response = await planningMeetingService.completePlanningMeeting(meetingId);
      updateMeeting(response.meeting);
      toast.success('Meeting completed successfully');
      return response.meeting;
    } catch (error: any) {
      setError(error.message);
      toast.error('Failed to complete meeting');
      throw error;
    } finally {
      setLoading(false);
    }
  }, [accessToken, setLoading, setError, updateMeeting]);

  // Join a planning meeting
  const joinMeeting = useCallback(async (meetingId: string) => {
    if (!accessToken) throw new Error('No access token');

    setLoading(true);
    setError(null);

    try {
      const response = await planningMeetingService.joinPlanningMeeting(meetingId);
      updateMeeting(response.meeting);
      toast.success('Joined meeting successfully');
      return response.meeting;
    } catch (error: any) {
      setError(error.message);
      toast.error('Failed to join meeting');
      throw error;
    } finally {
      setLoading(false);
    }
  }, [accessToken, setLoading, setError, updateMeeting]);

  // Add or update attendance
  const addOrUpdateAttendance = useCallback(async (meetingId: string, data: AttendanceData) => {
    if (!accessToken) throw new Error('No access token');

    setLoading(true);
    setError(null);

    try {
      const response = await planningMeetingService.addOrUpdateAttendance(meetingId, data);
      updateAttendance(meetingId, response.attendance);
      toast.success('Attendance recorded successfully');
      return response.attendance;
    } catch (error: any) {
      setError(error.message);
      toast.error('Failed to record attendance');
      throw error;
    } finally {
      setLoading(false);
    }
  }, [accessToken, setLoading, setError, updateAttendance]);

  // Add agenda item
  const addAgenda = useCallback(async (meetingId: string, data: AgendaData) => {
    if (!accessToken) throw new Error('No access token');

    setLoading(true);
    setError(null);

    try {
      const response = await planningMeetingService.addAgendaItem(meetingId, data);
      addAgendaItem(meetingId, response.agenda);
      toast.success('Agenda item added successfully');
      return response.agenda;
    } catch (error: any) {
      setError(error.message);
      toast.error('Failed to add agenda item');
      throw error;
    } finally {
      setLoading(false);
    }
  }, [accessToken, setLoading, setError, addAgendaItem]);

  // Delete agenda item
  const deleteAgenda = useCallback(async (agendaId: string, meetingId: string) => {
    if (!accessToken) throw new Error('No access token');

    setLoading(true);
    setError(null);

    try {
      await planningMeetingService.deleteAgendaItem(agendaId);
      removeAgendaItem(meetingId, agendaId);
      toast.success('Agenda item deleted successfully');
    } catch (error: any) {
      setError(error.message);
      toast.error('Failed to delete agenda item');
      throw error;
    } finally {
      setLoading(false);
    }
  }, [accessToken, setLoading, setError, removeAgendaItem]);

  // Update filters
  const updateFilters = useCallback((newFilters: Partial<MeetingFilters>) => {
    setFilters(newFilters);
  }, [setFilters]);

  // Clear error
  const clearError = useCallback(() => {
    setError(null);
  }, [setError]);

  // Auto-refresh setup
  useEffect(() => {
    if (enableAutoRefresh && accessToken) {
      const scheduleRefresh = () => {
        refreshTimeoutRef.current = setTimeout(() => {
          fetchMeetings();
          scheduleRefresh();
        }, refreshInterval);
      };

      scheduleRefresh();

      return () => {
        if (refreshTimeoutRef.current) {
          clearTimeout(refreshTimeoutRef.current);
        }
      };
    }
  }, [enableAutoRefresh, refreshInterval, accessToken, fetchMeetings]);

  // Real-time updates setup
  useEffect(() => {
    if (enableRealTime && currentMeeting) {
      unsubscribeRef.current = planningMeetingService.subscribeToMeetingUpdates(
        currentMeeting.id,
        (data) => {
          // Handle real-time updates
          if (data.type === 'ATTENDANCE_UPDATE') {
            updateAttendance(currentMeeting.id, data.attendance);
          } else if (data.type === 'AGENDA_UPDATE') {
            if (data.action === 'ADD') {
              addAgendaItem(currentMeeting.id, data.agenda);
            } else if (data.action === 'REMOVE') {
              removeAgendaItem(currentMeeting.id, data.agendaId);
            }
          } else if (data.type === 'MEETING_UPDATE') {
            updateMeeting(data.meeting);
          }
        }
      );

      return () => {
        if (unsubscribeRef.current) {
          unsubscribeRef.current();
        }
      };
    }
  }, [enableRealTime, currentMeeting, updateAttendance, addAgendaItem, removeAgendaItem, updateMeeting]);

  // Initial data fetch
  useEffect(() => {
    if (accessToken) {
      fetchMeetings();
    }
  }, [accessToken, fetchMeetings]);

  return {
    // State
    meetings,
    currentMeeting,
    loading,
    error,
    filters,
    stats,
    
    // Computed values
    filteredMeetings,
    upcomingMeetings,
    todayMeetings,
    
    // Actions
    fetchMeetings,
    fetchMeeting,
    createMeeting,
    updateMeeting: updateMeetingData,
    deleteMeeting,
    startMeeting,
    completeMeeting,
    joinMeeting,
    addOrUpdateAttendance,
    addAgenda,
    deleteAgenda,
    updateFilters,
    clearError,
    setCurrentMeeting,
    
    // Utilities
    getMeetingById,
  };
} 