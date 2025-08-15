import { buildApiUrl } from '@/config/api';

export interface OpeningMeeting {
  id: string;
  auditId: string;
  scheduledAt: string;
  createdById: string;
  notes?: string;
  status: 'UPCOMING' | 'ACTIVE' | 'COMPLETED';
  archived: boolean;
  venue?: string;
  createdAt: string;
  updatedAt: string;
  audit: {
    id: string;
    auditNo: number;
    type: string;
    auditProgram: {
      id: string;
      title: string;
      status: string;
    };
    teamMembers: Array<{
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
  createdBy: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  agendas: Array<{
    id: string;
    agendaText: string;
    order: number;
    discussed: boolean;
    notes?: string;
  }>;
  attendances: Array<{
    id: string;
    userId: string;
    present: boolean;
    remarks?: string;
    user: {
      id: string;
      firstName: string;
      lastName: string;
      email: string;
    };
  }>;
}

export interface CreateOpeningMeetingData {
  scheduledAtLocal: string;
  timeZone: string;
  venue?: string;
  notes?: string;
}

export interface UpdateAttendanceData {
  userId: string;
  present: boolean;
  remarks?: string;
}

export interface UpdateAgendaData {
  discussed: boolean;
  notes?: string;
}

class OpeningMeetingService {
  /**
   * Create a new opening meeting
   */
  async createOpeningMeeting(auditId: string, data: CreateOpeningMeetingData, accessToken: string): Promise<{ message: string; meeting: OpeningMeeting }> {
    try {
      const response = await fetch(
        buildApiUrl(`/audits/${auditId}/opening-meetings`),
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(data),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to create opening meeting');
      }

      const result = await response.json();
      return result;
    } catch (error) {
      console.error('Error creating opening meeting:', error);
      throw error;
    }
  }

  /**
   * Get opening meeting by ID
   */
  async getOpeningMeetingById(meetingId: string, accessToken: string): Promise<{ message: string; meeting: OpeningMeeting }> {
    try {
      const response = await fetch(
        buildApiUrl(`/audits/opening-meetings/${meetingId}`),
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to fetch opening meeting');
      }

      const result = await response.json();
      return result;
    } catch (error) {
      console.error('Error fetching opening meeting:', error);
      throw error;
    }
  }

  /**
   * Get opening meeting for a specific audit
   */
  async getOpeningMeetingByAudit(auditId: string, accessToken: string): Promise<{ message: string; meeting: OpeningMeeting } | null> {
    try {
      const response = await fetch(
        buildApiUrl(`/audits/${auditId}/opening-meeting`),
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.status === 404) {
        return null;
      }

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to fetch opening meeting');
      }

      const result = await response.json();
      return result;
    } catch (error) {
      console.error('Error fetching opening meeting by audit:', error);
      throw error;
    }
  }

  async getOpeningMeetingAttendees(auditId: string, accessToken: string): Promise<{ message: string; attendees: any[] }> {
    try {
      const response = await fetch(
        buildApiUrl(`/audits/${auditId}/opening-meeting/attendees`),
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to get opening meeting attendees');
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching opening meeting attendees:', error);
      throw error;
    }
  }

  /**
   * Update attendance for an opening meeting
   */
  async updateAttendance(meetingId: string, data: UpdateAttendanceData, accessToken: string): Promise<{ message: string; attendance: any }> {
    try {
      const response = await fetch(
        buildApiUrl(`/audits/opening-meetings/${meetingId}/attendance`),
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(data),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to update attendance');
      }

      const result = await response.json();
      return result;
    } catch (error) {
      console.error('Error updating attendance:', error);
      throw error;
    }
  }

  /**
   * Update agenda item discussion status
   */
  async updateAgendaDiscussed(agendaId: string, data: UpdateAgendaData, accessToken: string): Promise<{ message: string; agenda: any }> {
    try {
      const response = await fetch(
        buildApiUrl(`/audits/opening-meetings/agenda/${agendaId}`),
        {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(data),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to update agenda item');
      }

      const result = await response.json();
      return result;
    } catch (error) {
      console.error('Error updating agenda item:', error);
      throw error;
    }
  }

  /**
   * Start an opening meeting
   */
  async startMeeting(meetingId: string, accessToken: string): Promise<{ message: string; meeting: OpeningMeeting }> {
    try {
      const response = await fetch(
        buildApiUrl(`/audits/opening-meetings/${meetingId}/start`),
        {
          method: 'PATCH',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to start meeting');
      }

      const result = await response.json();
      return result;
    } catch (error) {
      console.error('Error starting meeting:', error);
      throw error;
    }
  }

  /**
   * Complete an opening meeting
   */
  async completeMeeting(meetingId: string, accessToken: string): Promise<{ message: string; meeting: OpeningMeeting }> {
    try {
      const response = await fetch(
        buildApiUrl(`/audits/opening-meetings/${meetingId}/complete`),
        {
          method: 'PATCH',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to complete meeting');
      }

      const result = await response.json();
      return result;
    } catch (error) {
      console.error('Error completing meeting:', error);
      throw error;
    }
  }

  /**
   * Update meeting notes
   */
  async updateMeetingNotes(meetingId: string, notes: string, accessToken: string): Promise<{ message: string; meeting: OpeningMeeting }> {
    try {
      const response = await fetch(
        buildApiUrl(`/audits/opening-meetings/${meetingId}/notes`),
        {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ notes }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to update meeting notes');
      }

      const result = await response.json();
      return result;
    } catch (error) {
      console.error('Error updating meeting notes:', error);
      throw error;
    }
  }

  /**
   * Archive an opening meeting
   */
  async archiveMeeting(meetingId: string, accessToken: string): Promise<{ message: string; meeting: OpeningMeeting }> {
    try {
      const response = await fetch(
        buildApiUrl(`/audits/opening-meetings/${meetingId}`),
        {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to archive meeting');
      }

      const result = await response.json();
      return result;
    } catch (error) {
      console.error('Error archiving meeting:', error);
      throw error;
    }
  }
}

export const openingMeetingService = new OpeningMeetingService(); 