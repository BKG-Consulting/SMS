import { api } from './authService';

export interface PlanningMeeting {
  id: string;
  auditId: string;
  scheduledAt: string;
  createdById: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  status: 'UPCOMING' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  type: 'PLANNING' | 'OPENING' | 'CLOSING' | 'MANAGEMENT_REVIEW';
  archived: boolean;
  venue?: string;
  audit?: {
    id: string;
    auditNo: string;
    type: string;
    auditProgram?: {
      id: string;
      title: string;
      tenantId: string;
    };
    teamMembers?: Array<{
      id: string;
      userId: string;
      role: string;
      user: {
        id: string;
        firstName: string;
        lastName: string;
        email: string;
      };
    }>;
  };
  createdBy?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  attendances?: PlanningMeetingAttendance[];
  agendas?: PlanningMeetingAgenda[];
}

export interface PlanningMeetingAttendance {
  id: string;
  meetingId: string;
  userId: string;
  present: boolean;
  remarks?: string;
  joinedAt?: string;
  createdAt: string;
  updatedAt: string;
  user?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
}

export interface PlanningMeetingAgenda {
  id: string;
  meetingId: string;
  agendaText: string;
  order: number;
  discussed?: boolean;
  createdAt: string;
  updatedAt: string;
  notes?: string;
}

export interface CreatePlanningMeetingData {
  scheduledAt?: string;
  notes?: string;
  venue?: string;
  attendances?: Array<{
    userId: string;
    present: boolean;
    remarks?: string;
  }>;
  agendas?: Array<{
    agendaText: string;
    order: number;
    notes?: string;
  }>;
}

export interface UpdatePlanningMeetingData {
  notes?: string;
  status?: 'UPCOMING' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  venue?: string;
  scheduledAt?: string;
}

export interface BatchUpdateMeetingData {
  notes?: string;
  status?: 'UPCOMING' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  venue?: string;
  attendances?: Array<{
    userId: string;
    present: boolean;
    remarks?: string;
  }>;
  agendas?: Array<{
    agendaText: string;
    order: number;
    notes?: string;
    discussed?: boolean;
  }>;
}

export interface PlanningMeetingStats {
  total: number;
  upcoming: number;
  active: number;
  completed: number;
  cancelled: number;
  today: number;
}

class PlanningMeetingService {
  private baseUrl = '/planning-meetings';

  // Create a new planning meeting
  async createPlanningMeeting(auditId: string, data: CreatePlanningMeetingData): Promise<{ meeting: PlanningMeeting }> {
    try {
      const response = await api.post(`${this.baseUrl}/${auditId}`, data);
      return response.data.data;
    } catch (error: any) {
      console.error('Error creating planning meeting:', error);
      throw new Error(error.response?.data?.message || 'Failed to create planning meeting');
    }
  }

  // Get planning meeting by ID
  async getPlanningMeetingById(id: string): Promise<{ meeting: PlanningMeeting }> {
    try {
      const response = await api.get(`${this.baseUrl}/${id}`);
      return response.data.data;
    } catch (error: any) {
      console.error('Error getting planning meeting by ID:', error);
      throw new Error(error.response?.data?.message || 'Failed to get planning meeting');
    }
  }

  // Get planning meeting for a specific audit
  async getPlanningMeetingForAudit(auditId: string): Promise<{ meeting: PlanningMeeting | null }> {
    try {
      const response = await api.get(`${this.baseUrl}/audit/${auditId}`);
      return response.data.data;
    } catch (error: any) {
      console.error('Error getting planning meeting for audit:', error);
      throw new Error(error.response?.data?.message || 'Failed to get planning meeting for audit');
    }
  }

  // Get all planning meetings for an audit
  async getPlanningMeetingsByAudit(auditId: string, type?: string): Promise<{ meetings: PlanningMeeting[] }> {
    try {
      const url = type 
        ? `${this.baseUrl}/audit/${auditId}/all?type=${type}`
        : `${this.baseUrl}/audit/${auditId}/all`;
      const response = await api.get(url);
      return response.data.data;
    } catch (error: any) {
      console.error('Error getting planning meetings by audit:', error);
      throw new Error(error.response?.data?.message || 'Failed to get planning meetings by audit');
    }
  }

  // Update planning meeting
  async updatePlanningMeeting(id: string, data: UpdatePlanningMeetingData): Promise<{ meeting: PlanningMeeting }> {
    try {
      const response = await api.put(`${this.baseUrl}/${id}`, data);
      return response.data.data;
    } catch (error: any) {
      console.error('Error updating planning meeting:', error);
      throw new Error(error.response?.data?.message || 'Failed to update planning meeting');
    }
  }

  // Delete planning meeting
  async deletePlanningMeeting(id: string): Promise<{ success: boolean }> {
    try {
      const response = await api.delete(`${this.baseUrl}/${id}`);
      return response.data;
    } catch (error: any) {
      console.error('Error deleting planning meeting:', error);
      throw new Error(error.response?.data?.message || 'Failed to delete planning meeting');
    }
  }

  // Archive planning meeting
  async archivePlanningMeeting(id: string): Promise<{ meeting: PlanningMeeting }> {
    try {
      const response = await api.patch(`${this.baseUrl}/${id}/archive`);
      return response.data.data;
    } catch (error: any) {
      console.error('Error archiving planning meeting:', error);
      throw new Error(error.response?.data?.message || 'Failed to archive planning meeting');
    }
  }

  // Start planning meeting
  async startPlanningMeeting(id: string): Promise<{ meeting: PlanningMeeting }> {
    try {
      const response = await api.patch(`${this.baseUrl}/${id}/start`);
      return response.data.data;
    } catch (error: any) {
      console.error('Error starting planning meeting:', error);
      throw new Error(error.response?.data?.message || 'Failed to start planning meeting');
    }
  }

  // Complete planning meeting
  async completePlanningMeeting(id: string): Promise<{ meeting: PlanningMeeting }> {
    try {
      const response = await api.patch(`${this.baseUrl}/${id}/complete`);
      return response.data.data;
    } catch (error: any) {
      console.error('Error completing planning meeting:', error);
      throw new Error(error.response?.data?.message || 'Failed to complete planning meeting');
    }
  }

  // Cancel planning meeting
  async cancelPlanningMeeting(id: string): Promise<{ meeting: PlanningMeeting }> {
    try {
      const response = await api.patch(`${this.baseUrl}/${id}/cancel`);
      return response.data.data;
    } catch (error: any) {
      console.error('Error cancelling planning meeting:', error);
      throw new Error(error.response?.data?.message || 'Failed to cancel planning meeting');
    }
  }

  // Batch update meeting with all related data
  async batchUpdateMeeting(id: string, data: BatchUpdateMeetingData): Promise<{ meeting: PlanningMeeting }> {
    try {
      const response = await api.put(`${this.baseUrl}/${id}/batch`, data);
      return response.data.data;
    } catch (error: any) {
      console.error('Error batch updating planning meeting:', error);
      throw new Error(error.response?.data?.message || 'Failed to batch update planning meeting');
    }
  }

  // Add or update attendance
  async addOrUpdateAttendance(meetingId: string, data: { userId: string; present: boolean; remarks?: string }): Promise<{ attendance: PlanningMeetingAttendance }> {
    try {
      const response = await api.post(`${this.baseUrl}/${meetingId}/attendance`, data);
      return response.data.data;
    } catch (error: any) {
      console.error('Error adding/updating attendance:', error);
      throw new Error(error.response?.data?.message || 'Failed to add/update attendance');
    }
  }

  // Get attendance for a meeting
  async getAttendance(meetingId: string): Promise<{ attendances: PlanningMeetingAttendance[] }> {
    try {
      const response = await api.get(`${this.baseUrl}/${meetingId}/attendance`);
      return response.data.data;
    } catch (error: any) {
      console.error('Error getting attendance:', error);
      throw new Error(error.response?.data?.message || 'Failed to get attendance');
    }
  }

  // Add agenda item
  async addAgendaItem(meetingId: string, data: { agendaText: string; order: number; notes?: string }): Promise<{ agenda: PlanningMeetingAgenda }> {
    try {
      const response = await api.post(`${this.baseUrl}/${meetingId}/agenda`, data);
      return response.data.data;
    } catch (error: any) {
      console.error('Error adding agenda item:', error);
      throw new Error(error.response?.data?.message || 'Failed to add agenda item');
    }
  }

  // Update agenda item
  async updateAgendaItem(id: string, data: { agendaText?: string; order?: number; discussed?: boolean; notes?: string }): Promise<{ agenda: PlanningMeetingAgenda }> {
    try {
      const response = await api.put(`${this.baseUrl}/agenda/${id}`, data);
      return response.data.data;
    } catch (error: any) {
      console.error('Error updating agenda item:', error);
      throw new Error(error.response?.data?.message || 'Failed to update agenda item');
    }
  }

  // Delete agenda item
  async deleteAgendaItem(id: string): Promise<{ success: boolean }> {
    try {
      const response = await api.delete(`${this.baseUrl}/agenda/${id}`);
      return response.data;
    } catch (error: any) {
      console.error('Error deleting agenda item:', error);
      throw new Error(error.response?.data?.message || 'Failed to delete agenda item');
    }
  }

  // Get agenda items for a meeting
  async getAgendaItems(meetingId: string): Promise<{ agendas: PlanningMeetingAgenda[] }> {
    try {
      const response = await api.get(`${this.baseUrl}/${meetingId}/agenda`);
      return response.data.data;
    } catch (error: any) {
      console.error('Error getting agenda items:', error);
      throw new Error(error.response?.data?.message || 'Failed to get agenda items');
    }
  }

  // Get planning meeting statistics
  async getPlanningMeetingStats(): Promise<{ stats: PlanningMeetingStats }> {
    try {
      const response = await api.get(`${this.baseUrl}/stats/overview`);
      return response.data.data;
    } catch (error: any) {
      console.error('Error getting planning meeting stats:', error);
      throw new Error(error.response?.data?.message || 'Failed to get planning meeting stats');
    }
  }

  // Join planning meeting
  async joinPlanningMeeting(id: string): Promise<{ meeting: PlanningMeeting }> {
    try {
      const response = await api.post(`${this.baseUrl}/${id}/join`);
      return response.data.data;
    } catch (error: any) {
      console.error('Error joining planning meeting:', error);
      throw new Error(error.response?.data?.message || 'Failed to join planning meeting');
    }
  }
}

export const planningMeetingService = new PlanningMeetingService(); 