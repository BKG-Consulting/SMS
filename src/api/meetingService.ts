import { buildApiUrl } from '@/config/api';

export interface MeetingAttendee {
  userId: string;
  role: string;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
}

export interface CreateMeetingData {
  auditId: string;
  type: 'PLANNING' | 'OPENING' | 'CLOSING' | 'MANAGEMENT_REVIEW';
  scheduledAt: string;
  venue?: string;
  notes?: string;
  attendance?: Array<{
    userId: string;
    present: boolean;
    remarks?: string;
  }>;
  agendas?: string[];
  meetingDate?: string;
  startTime?: string;
  endTime?: string;
}

class MeetingService {
  // Get attendees for a specific meeting type
  async getMeetingAttendees(meetingType: string, auditId: string, accessToken: string): Promise<MeetingAttendee[]> {
    try {
      const response = await fetch(
        buildApiUrl(`/meetings/create/${meetingType}/${auditId}/attendees`),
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
        throw new Error(errorData.message || 'Failed to get meeting attendees');
      }

      const data = await response.json();
      return data.data || [];
    } catch (error) {
      console.error('Error getting meeting attendees:', error);
      throw error;
    }
  }

  // Create a new meeting
  async createMeeting(meetingData: CreateMeetingData, accessToken: string) {
    try {
      const { auditId, type, ...meetingPayload } = meetingData;
      
      const response = await fetch(
        buildApiUrl(`/meetings/create/${type}/${auditId}`),
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(meetingPayload),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to create meeting');
      }

      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error creating meeting:', error);
      throw error;
    }
  }

  // Get all meetings for the current user
  async getUserMeetings(accessToken: string, options: {
    type?: string;
    status?: string;
    limit?: number;
    offset?: number;
  } = {}) {
    try {
      const queryParams = new URLSearchParams();
      if (options.type) queryParams.append('type', options.type);
      if (options.status) queryParams.append('status', options.status);
      if (options.limit) queryParams.append('limit', options.limit.toString());
      if (options.offset) queryParams.append('offset', options.offset.toString());

      const response = await fetch(
        buildApiUrl(`/audits/all-meetings?${queryParams.toString()}`),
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
        throw new Error(errorData.message || 'Failed to get meetings');
      }

      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error getting meetings:', error);
      throw error;
    }
  }

  // Get meeting by ID
  async getMeetingById(meetingId: string, accessToken: string) {
    try {
      const response = await fetch(
        buildApiUrl(`/meetings/${meetingId}`),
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
        throw new Error(errorData.message || 'Failed to get meeting');
      }

      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error getting meeting:', error);
      throw error;
    }
  }

  // Update meeting attendance
  async updateAttendance(meetingId: string, userId: string, present: boolean, accessToken: string, remarks?: string) {
    try {
      const response = await fetch(
        buildApiUrl(`/meetings/${meetingId}/attendance`),
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            userId,
            present,
            remarks
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to update attendance');
      }

      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error updating attendance:', error);
      throw error;
    }
  }

  // Send meeting invitations
  async sendMeetingInvitations(meetingId: string, accessToken: string) {
    try {
      const response = await fetch(
        buildApiUrl(`/meetings/${meetingId}/send-invitations`),
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to send invitations');
      }

      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error sending invitations:', error);
      throw error;
    }
  }
}

export const meetingService = new MeetingService();
