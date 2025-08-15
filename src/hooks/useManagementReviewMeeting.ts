"use client";

import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import { useAuthStore } from '@/store/authStore';
import { 
  ManagementReviewMeetingState, 
  ManagementReviewMeetingActions,
  ManagementReviewMeeting,
  ManagementReviewAttendance,
  ManagementReviewAgendaNote 
} from '@/types/managementReviewMeeting';
import { MANAGEMENT_REVIEW_AGENDAS } from '@/constants/managementReviewAgendas';
import { planningMeetingService } from '@/api/planningMeetingService';

export function useManagementReviewMeeting(meetingId: string): ManagementReviewMeetingState & ManagementReviewMeetingActions {
  const { user, accessToken } = useAuthStore();
  
  const [state, setState] = useState<ManagementReviewMeetingState>({
    meeting: null,
    attendances: {},
    agendaNotes: Object.fromEntries(MANAGEMENT_REVIEW_AGENDAS.map(agenda => [agenda.key, ''])),
    loading: true,
    error: null,
    saving: false
  });

  const fetchMeeting = useCallback(async (meetingId: string) => {
    try {
      setState(prev => ({ ...prev, loading: true, error: null }));
      const { meeting: planningMeeting } = await planningMeetingService.getPlanningMeetingById(meetingId);
      // Convert attendances to ManagementReviewAttendance[]
      let convertedAttendances = undefined;
      if (Array.isArray(planningMeeting.attendances)) {
        convertedAttendances = planningMeeting.attendances.map(a => ({
          ...a,
          joinedAt: a.joinedAt ? new Date(a.joinedAt) : undefined,
        }));
      }
      // Convert agendaNotes if needed (not present in PlanningMeeting, so skip for now)
      const managementReviewMeeting = {
        ...planningMeeting,
        programId: planningMeeting.audit?.auditProgram?.id || '',
        createdBy: planningMeeting.createdBy?.id || '',
        createdAt: planningMeeting.createdAt ? new Date(planningMeeting.createdAt) : new Date(),
        updatedAt: planningMeeting.updatedAt ? new Date(planningMeeting.updatedAt) : new Date(),
        scheduledAt: planningMeeting.scheduledAt ? new Date(planningMeeting.scheduledAt) : new Date(),
        attendances: convertedAttendances,
      };
      setState(prev => ({ 
        ...prev, 
        meeting: managementReviewMeeting, 
        loading: false 
      }));
    } catch (error) {
      setState(prev => ({ 
        ...prev, 
        error: error instanceof Error ? error.message : 'Failed to fetch meeting',
        loading: false 
      }));
      toast.error('Failed to fetch meeting details');
    }
  }, []);

  const updateAttendance = useCallback(async (userId: string, present: boolean, remarks?: string) => {
    if (!state.meeting) return;
    // Optimistically update local state
    setState(prev => ({
      ...prev,
      attendances: { ...prev.attendances, [userId]: present }
    }));
    try {
      await planningMeetingService.addOrUpdateAttendance(state.meeting.id, { userId, present, remarks });
      toast.success(`Attendance updated: ${present ? 'Present' : 'Absent'}`);
    } catch (error) {
      // Revert local state on error
      setState(prev => ({
        ...prev,
        attendances: { ...prev.attendances, [userId]: !present }
      }));
      toast.error('Failed to update attendance');
    }
  }, [state.meeting]);

  const updateAgendaNote = useCallback(async (agendaKey: string, content: string) => {
    if (!state.meeting || !user) return;
    // TODO: Implement real API call for agenda note update
    setState(prev => ({
      ...prev,
      agendaNotes: { ...prev.agendaNotes, [agendaKey]: content }
    }));
  }, [state.meeting, user]);

  const saveMeeting = useCallback(async (agendaNotesArg?: Record<string, string>, discussedAgendasArg?: Record<string, boolean>) => {
    if (!state.meeting) return;
    setState(prev => ({ ...prev, saving: true }));
    try {
      // Save agenda minutes as JSON in notesUpdate for now
      const notesUpdate = JSON.stringify(agendaNotesArg || state.agendaNotes);
      let agendaUpdates: any = undefined;
      if (discussedAgendasArg) {
        const update = Object.entries(discussedAgendasArg).map(([id, discussed]) => ({ id, discussed }));
        agendaUpdates = { update };
      }
      await planningMeetingService.batchUpdateMeeting(state.meeting.id, {
        notes: notesUpdate,
        ...(agendaUpdates ? { agendas: agendaUpdates.update } : {}),
      });
      setState(prev => ({ ...prev, saving: false }));
      toast.success('Meeting saved successfully');
    } catch (error) {
      setState(prev => ({ ...prev, saving: false }));
      toast.error('Failed to save meeting');
    }
  }, [state.meeting, state.agendaNotes]);

  const startMeeting = useCallback(async () => {
    if (!state.meeting) return;
    
    try {
      // TODO: Implement start meeting logic
      toast.success('Meeting started successfully');
    } catch (error) {
      toast.error('Failed to start meeting');
    }
  }, [state.meeting]);

  const completeMeeting = useCallback(async (agendaNotesArg?: Record<string, string>, discussedAgendasArg?: Record<string, boolean>) => {
    if (!state.meeting) return;
    setState(prev => ({ ...prev, saving: true }));
    try {
      // Save first
      await saveMeeting(agendaNotesArg, discussedAgendasArg);
      // Then complete
      await planningMeetingService.completePlanningMeeting(state.meeting.id);
      setState(prev => ({ ...prev, saving: false }));
      toast.success('Meeting completed successfully');
    } catch (error) {
      setState(prev => ({ ...prev, saving: false }));
      toast.error('Failed to complete meeting');
    }
  }, [state.meeting, saveMeeting]);

  // Overloads for saveMeeting and completeMeeting for backward compatibility
  const saveMeetingWrapper = (agendaNotesArg?: Record<string, string>, discussedAgendasArg?: Record<string, boolean>) => saveMeeting(agendaNotesArg, discussedAgendasArg);
  const completeMeetingWrapper = (agendaNotesArg?: Record<string, string>, discussedAgendasArg?: Record<string, boolean>) => completeMeeting(agendaNotesArg, discussedAgendasArg);

  // Fetch meeting on mount
  useEffect(() => {
    if (meetingId) {
      fetchMeeting(meetingId);
    }
  }, [meetingId, fetchMeeting]);

  return {
    ...state,
    fetchMeeting,
    updateAttendance,
    updateAgendaNote,
    saveMeeting: saveMeetingWrapper,
    startMeeting,
    completeMeeting: completeMeetingWrapper
  };
} 