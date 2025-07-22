import { api } from './authService';
import { 
  PlanningMeeting, 
  CreatePlanningMeetingData, 
  UpdatePlanningMeetingData,
  AttendanceData,
  AgendaData,
  PlanningMeetingStats,
  BatchMeetingUpdate,
  BatchMeetingResponse
} from '@/types/planningMeeting';

class PlanningMeetingService {
  private baseUrl = '/audits';

  // Create planning meeting
  async createPlanningMeeting(auditId: string, data: CreatePlanningMeetingData): Promise<{ message: string; meeting: PlanningMeeting }> {
    try {
      const response = await api.post(`${this.baseUrl}/${auditId}/planning-meetings`, data);
      return response.data;
    } catch (error: any) {
      console.error('Error creating planning meeting:', error);
      throw new Error(error.response?.data?.message || 'Failed to create planning meeting');
    }
  }

  // Get planning meetings by audit
  async getPlanningMeetingsByAudit(auditId: string, type?: string): Promise<{ message: string; meetings: PlanningMeeting[] }> {
    try {
      const params = type ? `?type=${type}` : '';
      const response = await api.get(`${this.baseUrl}/${auditId}/planning-meetings${params}`);
      return response.data;
    } catch (error: any) {
      console.error('Error fetching planning meetings by audit:', error);
      throw new Error(error.response?.data?.message || 'Failed to fetch planning meetings');
    }
  }

  // Get planning meeting by ID
  async getPlanningMeetingById(meetingId: string): Promise<{ message: string; meeting: PlanningMeeting }> {
    try {
      const response = await api.get(`${this.baseUrl}/planning-meetings/${meetingId}`);
      return response.data;
    } catch (error: any) {
      console.error('Error fetching planning meeting:', error);
      throw new Error(error.response?.data?.message || 'Failed to fetch planning meeting');
    }
  }

  // Get planning meeting full details
  async getPlanningMeetingFullDetails(meetingId: string): Promise<{ message: string; meeting: PlanningMeeting }> {
    try {
      const response = await api.get(`${this.baseUrl}/planning-meetings/${meetingId}/full`);
      return response.data;
    } catch (error: any) {
      console.error('Error fetching planning meeting full details:', error);
      throw new Error(error.response?.data?.message || 'Failed to fetch planning meeting details');
    }
  }

  // Update planning meeting
  async updatePlanningMeeting(meetingId: string, data: UpdatePlanningMeetingData): Promise<{ message: string; meeting: PlanningMeeting }> {
    try {
      const response = await api.put(`${this.baseUrl}/planning-meetings/${meetingId}`, data);
      return response.data;
    } catch (error: any) {
      console.error('Error updating planning meeting:', error);
      throw new Error(error.response?.data?.message || 'Failed to update planning meeting');
    }
  }

  // Delete planning meeting
  async deletePlanningMeeting(meetingId: string): Promise<{ message: string }> {
    try {
      const response = await api.delete(`${this.baseUrl}/planning-meetings/${meetingId}`);
      return response.data;
    } catch (error: any) {
      console.error('Error deleting planning meeting:', error);
      throw new Error(error.response?.data?.message || 'Failed to delete planning meeting');
    }
  }

  // Start planning meeting
  async startPlanningMeeting(meetingId: string): Promise<{ message: string; meeting: PlanningMeeting }> {
    try {
      const response = await api.patch(`${this.baseUrl}/planning-meetings/${meetingId}/start`);
      return response.data;
    } catch (error: any) {
      console.error('Error starting planning meeting:', error);
      throw new Error(error.response?.data?.message || 'Failed to start planning meeting');
    }
  }

  // Complete planning meeting
  async completePlanningMeeting(meetingId: string): Promise<{ message: string; meeting: PlanningMeeting }> {
    try {
      const response = await api.patch(`${this.baseUrl}/planning-meetings/${meetingId}/complete`);
      return response.data;
    } catch (error: any) {
      console.error('Error completing planning meeting:', error);
      throw new Error(error.response?.data?.message || 'Failed to complete planning meeting');
    }
  }

  // Join planning meeting
  async joinPlanningMeeting(meetingId: string): Promise<{ message: string; meeting: PlanningMeeting }> {
    try {
      const response = await api.patch(`${this.baseUrl}/planning-meetings/${meetingId}/join`);
      return response.data;
    } catch (error: any) {
      console.error('Error joining planning meeting:', error);
      throw new Error(error.response?.data?.message || 'Failed to join planning meeting');
    }
  }

  // Add or update attendance
  async addOrUpdateAttendance(meetingId: string, data: AttendanceData): Promise<{ message: string; attendance: any }> {
    try {
      const response = await api.post(`${this.baseUrl}/planning-meetings/${meetingId}/attendance`, data);
      return response.data;
    } catch (error: any) {
      console.error('Error adding/updating attendance:', error);
      throw new Error(error.response?.data?.message || 'Failed to record attendance');
    }
  }

  // Get attendances by meeting
  async getAttendancesByMeeting(meetingId: string): Promise<{ message: string; attendances: any[] }> {
    try {
      const response = await api.get(`${this.baseUrl}/planning-meetings/${meetingId}/attendance`);
      return response.data;
    } catch (error: any) {
      console.error('Error fetching attendances:', error);
      throw new Error(error.response?.data?.message || 'Failed to fetch attendances');
    }
  }

  // Add agenda item
  async addAgendaItem(meetingId: string, data: AgendaData): Promise<{ message: string; agenda: any }> {
    try {
      const response = await api.post(`${this.baseUrl}/planning-meetings/${meetingId}/agenda`, data);
      return response.data;
    } catch (error: any) {
      console.error('Error adding agenda item:', error);
      throw new Error(error.response?.data?.message || 'Failed to add agenda item');
    }
  }

  // Get agendas by meeting
  async getAgendasByMeeting(meetingId: string): Promise<{ message: string; agendas: any[] }> {
    try {
      const response = await api.get(`${this.baseUrl}/planning-meetings/${meetingId}/agenda`);
      return response.data;
    } catch (error: any) {
      console.error('Error fetching agendas:', error);
      throw new Error(error.response?.data?.message || 'Failed to fetch agendas');
    }
  }

  // Delete agenda item
  async deleteAgendaItem(agendaId: string): Promise<{ message: string }> {
    try {
      const response = await api.delete(`${this.baseUrl}/planning-meetings/agenda/${agendaId}`);
      return response.data;
    } catch (error: any) {
      console.error('Error deleting agenda item:', error);
      throw new Error(error.response?.data?.message || 'Failed to delete agenda item');
    }
  }

  // NEW: Batch update meeting with all changes
  async batchUpdateMeeting(data: BatchMeetingUpdate): Promise<{ message: string; result: BatchMeetingResponse }> {
    try {
      const response = await api.put(`${this.baseUrl}/planning-meetings/${data.meetingId}/batch`, data);
      return response.data;
    } catch (error: any) {
      console.error('Error batch updating meeting:', error);
      throw new Error(error.response?.data?.message || 'Failed to batch update meeting');
    }
  }

  // Get planning meeting statistics
  async getPlanningMeetingStats(): Promise<{ message: string; stats: PlanningMeetingStats }> {
    try {
      // This would need to be implemented on the backend
      // For now, we'll calculate stats from the meetings data
      const response = await api.get('/dashboard/auditor');
      const meetings = response.data.planningMeetings || [];
      
      const now = new Date();
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const stats: PlanningMeetingStats = {
        total: meetings.length,
        active: meetings.filter((m: PlanningMeeting) => m.status === 'ACTIVE').length,
        completed: meetings.filter((m: PlanningMeeting) => m.status === 'COMPLETED').length,
        cancelled: meetings.filter((m: PlanningMeeting) => m.status === 'CANCELLED').length,
        upcoming: meetings.filter((m: PlanningMeeting) => {
          const meetingDate = new Date(m.scheduledAt);
          return meetingDate > now && m.status === 'ACTIVE';
        }).length,
        today: meetings.filter((m: PlanningMeeting) => {
          const meetingDate = new Date(m.scheduledAt);
          const meetingDay = new Date(meetingDate);
          meetingDay.setHours(0, 0, 0, 0);
          return meetingDay.getTime() === today.getTime();
        }).length,
      };
      
      return { message: 'Statistics calculated successfully', stats };
    } catch (error: any) {
      console.error('Error fetching planning meeting stats:', error);
      throw new Error(error.response?.data?.message || 'Failed to fetch planning meeting statistics');
    }
  }

  // Real-time updates via WebSocket (if available)
  subscribeToMeetingUpdates(meetingId: string, callback: (data: any) => void): () => void {
    // This would integrate with your WebSocket service
    // For now, we'll return a no-op unsubscribe function
    return () => {};
  }

  // Get the first planning meeting of type PLANNING for a given audit
  async getPlanningMeetingForAudit(auditId: string): Promise<{ meeting: PlanningMeeting | null }> {
    try {
      const response = await api.get(`${this.baseUrl}/${auditId}/planning-meeting`);
      return response.data;
    } catch (error: any) {
      console.error('Error fetching planning meeting for audit:', error);
      throw new Error(error.response?.data?.message || 'Failed to fetch planning meeting for audit');
    }
  }
}

export const planningMeetingService = new PlanningMeetingService(); 