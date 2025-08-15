import { buildApiUrl } from '@/config/api';

export interface ClosingMeeting {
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

export interface CreateClosingMeetingData {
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

class ClosingMeetingService {
  /**
   * Create a new closing meeting
   */
  async createClosingMeeting(auditId: string, data: CreateClosingMeetingData, accessToken: string): Promise<{ message: string; meeting: ClosingMeeting }> {
    try {
      const response = await fetch(
        buildApiUrl(`/audits/${auditId}/closing-meetings`),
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
        throw new Error(errorData.message || 'Failed to create closing meeting');
      }

      return await response.json();
    } catch (error) {
      console.error('Error creating closing meeting:', error);
      throw error;
    }
  }

  /**
   * Get closing meeting by ID
   */
  async getClosingMeetingById(meetingId: string, accessToken: string): Promise<{ message: string; meeting: ClosingMeeting }> {
    try {
      const response = await fetch(
        buildApiUrl(`/audits/closing-meetings/${meetingId}`),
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
        throw new Error(errorData.message || 'Failed to get closing meeting');
      }

      return await response.json();
    } catch (error) {
      console.error('Error getting closing meeting:', error);
      throw error;
    }
  }

  /**
   * Get closing meeting by audit ID
   */
  async getClosingMeetingByAudit(auditId: string, accessToken: string): Promise<{ message: string; meeting: ClosingMeeting } | null> {
    try {
      const response = await fetch(
        buildApiUrl(`/audits/${auditId}/closing-meeting`),
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.status === 404) {
        // No meeting found - this is normal for new audits
        return null;
      }

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to get closing meeting');
      }

      return await response.json();
    } catch (error) {
      console.error('Error getting closing meeting by audit:', error);
      throw error;
    }
  }

  /**
   * Get closing meeting attendees
   */
  async getClosingMeetingAttendees(auditId: string, accessToken: string): Promise<{ message: string; attendees: any[] }> {
    try {
      const response = await fetch(
        buildApiUrl(`/audits/${auditId}/closing-meeting/attendees`),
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
        throw new Error(errorData.message || 'Failed to get closing meeting attendees');
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching closing meeting attendees:', error);
      throw error;
    }
  }

  /**
   * Update attendance for a closing meeting
   */
  async updateAttendance(meetingId: string, data: UpdateAttendanceData, accessToken: string): Promise<{ message: string; attendance: any }> {
    try {
      const response = await fetch(
        buildApiUrl(`/audits/closing-meetings/${meetingId}/attendance`),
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
        buildApiUrl(`/audits/closing-meetings/agenda/${agendaId}`),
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
   * Start a closing meeting
   */
  async startMeeting(meetingId: string, accessToken: string): Promise<{ message: string; meeting: ClosingMeeting }> {
    try {
      const response = await fetch(
        buildApiUrl(`/audits/closing-meetings/${meetingId}/start`),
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
   * Complete a closing meeting
   */
  async completeMeeting(meetingId: string, accessToken: string): Promise<{ message: string; meeting: ClosingMeeting }> {
    try {
      const response = await fetch(
        buildApiUrl(`/audits/closing-meetings/${meetingId}/complete`),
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
  async updateMeetingNotes(meetingId: string, notes: string, accessToken: string): Promise<{ message: string; meeting: ClosingMeeting }> {
    try {
      const response = await fetch(
        buildApiUrl(`/audits/closing-meetings/${meetingId}/notes`),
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
   * Archive a closing meeting
   */
  async archiveMeeting(meetingId: string, accessToken: string): Promise<{ message: string; meeting: ClosingMeeting }> {
    try {
      const response = await fetch(
        buildApiUrl(`/audits/closing-meetings/${meetingId}`),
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

export const closingMeetingService = new ClosingMeetingService(); 