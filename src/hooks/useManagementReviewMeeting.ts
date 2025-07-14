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

// TODO: Replace with actual API service
const mockApiService = {
  fetchMeeting: async (meetingId: string): Promise<ManagementReviewMeeting> => {
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    return {
      id: meetingId,
      auditId: 'mock-audit-id',
      programId: 'mock-program-id',
      scheduledAt: new Date(),
      status: 'ACTIVE',
      createdBy: 'mock-user-id',
      createdAt: new Date(),
      updatedAt: new Date(),
      audit: {
        id: 'mock-audit-id',
        auditNo: '001',
        type: 'INTERNAL_AUDIT',
        auditProgram: {
          id: 'mock-program-id',
          title: 'Mock Audit Program'
        }
      }
    };
  },
  
  updateAttendance: async (meetingId: string, attendance: ManagementReviewAttendance): Promise<void> => {
    await new Promise(resolve => setTimeout(resolve, 500));
    console.log('Updating attendance:', attendance);
  },
  
  updateAgendaNote: async (meetingId: string, agendaNote: ManagementReviewAgendaNote): Promise<void> => {
    await new Promise(resolve => setTimeout(resolve, 500));
    console.log('Updating agenda note:', agendaNote);
  },
  
  saveMeeting: async (meetingId: string, data: any): Promise<void> => {
    await new Promise(resolve => setTimeout(resolve, 1000));
    console.log('Saving meeting:', data);
  }
};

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
      const meeting = await mockApiService.fetchMeeting(meetingId);
      setState(prev => ({ 
        ...prev, 
        meeting, 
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
    
    try {
      await mockApiService.updateAttendance(state.meeting.id, {
        userId,
        present,
        remarks,
        joinedAt: present ? new Date() : undefined
      });
      
      setState(prev => ({
        ...prev,
        attendances: { ...prev.attendances, [userId]: present }
      }));
      
      toast.success(`Attendance updated: ${present ? 'Present' : 'Absent'}`);
    } catch (error) {
      toast.error('Failed to update attendance');
    }
  }, [state.meeting]);

  const updateAgendaNote = useCallback(async (agendaKey: string, content: string) => {
    if (!state.meeting || !user) return;
    
    try {
      await mockApiService.updateAgendaNote(state.meeting.id, {
        agendaKey,
        content,
        updatedAt: new Date(),
        updatedBy: user.id
      });
      
      setState(prev => ({
        ...prev,
        agendaNotes: { ...prev.agendaNotes, [agendaKey]: content }
      }));
    } catch (error) {
      toast.error('Failed to update agenda note');
    }
  }, [state.meeting, user]);

  const saveMeeting = useCallback(async () => {
    if (!state.meeting) return;
    
    try {
      setState(prev => ({ ...prev, saving: true }));
      await mockApiService.saveMeeting(state.meeting.id, {
        attendances: state.attendances,
        agendaNotes: state.agendaNotes
      });
      setState(prev => ({ ...prev, saving: false }));
      toast.success('Meeting saved successfully');
    } catch (error) {
      setState(prev => ({ ...prev, saving: false }));
      toast.error('Failed to save meeting');
    }
  }, [state.meeting, state.attendances, state.agendaNotes]);

  const startMeeting = useCallback(async () => {
    if (!state.meeting) return;
    
    try {
      // TODO: Implement start meeting logic
      toast.success('Meeting started successfully');
    } catch (error) {
      toast.error('Failed to start meeting');
    }
  }, [state.meeting]);

  const completeMeeting = useCallback(async () => {
    if (!state.meeting) return;
    
    try {
      // TODO: Implement complete meeting logic
      toast.success('Meeting completed successfully');
    } catch (error) {
      toast.error('Failed to complete meeting');
    }
  }, [state.meeting]);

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
    saveMeeting,
    startMeeting,
    completeMeeting
  };
} 