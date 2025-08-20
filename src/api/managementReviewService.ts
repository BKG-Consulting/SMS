import { api } from './authService';

export interface ManagementReviewInvitationData {
  auditId: string;
  meetingDate: string;
  startTime: string;
  endTime: string;
  venue: string;
}

export interface ManagementReviewInvitationStatus {
  invitationSent: boolean;
  invitationSentAt: string | null;
  invitationSentBy: {
    id: string;
    firstName: string;
    lastName: string;
  } | null;
}

export interface ManagementReviewMinute {
  id?: string;
  title: string;
  order: number;
  notes: string;
  discussed?: boolean;
}

export interface Attendance {
  userId: string;
  present: boolean;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
}

export interface ManagementReviewMeeting {
  id: string;
  auditId: string;
  notes: string;
  minutes?: ManagementReviewMinute[];
  attendances?: Attendance[];
  createdAt: string;
  createdBy: {
    id: string;
    firstName: string;
    lastName: string;
  };
}

export interface CreateManagementReviewMeetingData {
  auditId: string;
  notes: string;
  attendances?: Record<string, boolean>;
  minutes?: ManagementReviewMinute[];
}

export interface UpdateManagementReviewMeetingData {
  notes?: string;
  attendances?: Record<string, boolean>;
  minutes?: ManagementReviewMinute[];
}

export interface CreateMinuteData {
  title: string;
  order: number;
  notes: string;
}

export interface UpdateMinuteData {
  notes: string;
}

class ManagementReviewService {
  // Send management review invitation
  async sendInvitation(data: ManagementReviewInvitationData): Promise<{ success: boolean; message: string; data: any }> {
    try {
      console.log('🌐 Sending invitation to endpoint:', `/management-review/${data.auditId}/management-review/invitation`);
      const response = await api.post(`/management-review/${data.auditId}/management-review/invitation`, {
        meetingDate: data.meetingDate,
        startTime: data.startTime,
        endTime: data.endTime,
        venue: data.venue
      });
      console.log('✅ Invitation response:', response.data);
      return response.data;
    } catch (error: any) {
      console.error('❌ Error sending management review invitation:', error);
      if (error.response?.status === 403) {
        throw new Error('You don\'t have permission to create management review invitations');
      }
      throw new Error(error.response?.data?.message || 'Failed to send management review invitation');
    }
  }

  // Check management review invitation status
  async checkInvitationStatus(auditId: string): Promise<{ data: ManagementReviewInvitationStatus }> {
    try {
      console.log('🔍 Checking invitation status for auditId:', auditId);
      const url = `/management-review/${auditId}/management-review/invitation`;
      console.log('🌐 Making request to:', url);
      const response = await api.get(url);
      console.log('✅ Invitation status response:', response.data);
      // The API returns { status: "success", data: { ... } }
      return response.data.data;
    } catch (error: any) {
      console.error('❌ Error checking management review invitation status:', error);
      console.error('❌ Error response:', error.response?.data);
      throw new Error(error.response?.data?.message || 'Failed to check invitation status');
    }
  }

  // Create management review meeting
  async createManagementReviewMeeting(data: CreateManagementReviewMeetingData): Promise<{ meeting: ManagementReviewMeeting }> {
    try {
      console.log('🔍 Frontend service sending data:', {
        auditId: data.auditId,
        notes: data.notes,
        attendancesCount: data.attendances ? Object.keys(data.attendances).length : 0,
        minutesCount: data.minutes ? data.minutes.length : 0
      });

      const response = await api.post(`/management-review/${data.auditId}/management-review`, {
        notes: data.notes,
        attendances: data.attendances,
        minutes: data.minutes
      });
      console.log('🔍 Create meeting response:', response.data);
      // The API returns { status: "success", data: { meeting: ... } }
      return response.data.data;
    } catch (error: any) {
      console.error('Error creating management review meeting:', error);
      throw new Error(error.response?.data?.message || 'Failed to create management review meeting');
    }
  }

  // Get management review meeting for audit
  async getManagementReviewMeetingForAudit(auditId: string): Promise<{ meeting: ManagementReviewMeeting | null }> {
    try {
      const response = await api.get(`/management-review/${auditId}/management-review`);
      console.log('🔍 Raw meeting response:', response.data);
      // The API returns { status: "success", data: { meeting: ... } }
      return response.data.data;
    } catch (error: any) {
      console.error('Error fetching management review meeting:', error);
      if (error.response?.status === 404) {
        return { meeting: null };
      }
      throw new Error(error.response?.data?.message || 'Failed to fetch management review meeting');
    }
  }

  // Update management review meeting
  async updateManagementReviewMeeting(meetingId: string, data: UpdateManagementReviewMeetingData): Promise<{ meeting: ManagementReviewMeeting }> {
    try {
      const response = await api.patch(`/management-review/meetings/${meetingId}`, data);
      console.log('🔍 Update meeting response:', response.data);
      // The API returns { status: "success", data: { meeting: ... } }
      return response.data.data;
    } catch (error: any) {
      console.error('Error updating management review meeting:', error);
      throw new Error(error.response?.data?.message || 'Failed to update management review meeting');
    }
  }

  // Create minute item
  async createMinuteItem(meetingId: string, data: CreateMinuteData): Promise<{ minute: ManagementReviewMinute }> {
    try {
      const response = await api.post(`/management-review/meetings/${meetingId}/minutes`, data);
      return response.data;
    } catch (error: any) {
      console.error('Error creating minute item:', error);
      throw new Error(error.response?.data?.message || 'Failed to create minute item');
    }
  }

  // Update minute item
  async updateMinuteItem(minuteId: string, data: UpdateMinuteData): Promise<{ minute: ManagementReviewMinute }> {
    try {
      const response = await api.patch(`/management-review/minutes/${minuteId}`, data);
      return response.data;
    } catch (error: any) {
      console.error('Error updating minute item:', error);
      throw new Error(error.response?.data?.message || 'Failed to update minute item');
    }
  }

  // Delete minute item
  async deleteMinuteItem(minuteId: string): Promise<{ success: boolean }> {
    try {
      const response = await api.delete(`/management-review/minutes/${minuteId}`);
      return response.data;
    } catch (error: any) {
      console.error('Error deleting minute item:', error);
      throw new Error(error.response?.data?.message || 'Failed to delete minute item');
    }
  }

  // Create attendance record
  async createAttendance(meetingId: string, userId: string, present: boolean): Promise<{ attendance: Attendance }> {
    try {
      const response = await api.patch(`/management-review/meetings/${meetingId}/attendance/${userId}`, {
        present
      });
      return response.data;
    } catch (error: any) {
      console.error('Error creating attendance record:', error);
      throw new Error(error.response?.data?.message || 'Failed to create attendance record');
    }
  }

  // Update attendance record
  async updateAttendance(meetingId: string, userId: string, present: boolean): Promise<{ attendance: Attendance }> {
    try {
      const response = await api.patch(`/management-review/meetings/${meetingId}/attendance/${userId}`, {
        present
      });
      return response.data;
    } catch (error: any) {
      console.error('Error updating attendance record:', error);
      throw new Error(error.response?.data?.message || 'Failed to update attendance record');
    }
  }

  // Delete management review meeting
  async deleteManagementReviewMeeting(meetingId: string): Promise<{ success: boolean }> {
    try {
      const response = await api.delete(`/management-review/meetings/${meetingId}`);
      return response.data;
    } catch (error: any) {
      console.error('Error deleting management review meeting:', error);
      throw new Error(error.response?.data?.message || 'Failed to delete management review meeting');
    }
  }

  // Get users with management review permission
  async getUsersWithPermission(): Promise<{ users: any[] }> {
    try {
      const response = await api.get('/management-review/users-with-permission');
      console.log('🔍 Raw API response:', response.data);
      // The API returns { status: "success", data: { users: [...] } }
      return response.data.data;
    } catch (error: any) {
      console.error('Error fetching users with management review permission:', error);
      throw new Error(error.response?.data?.message || 'Failed to fetch users with permission');
    }
  }
}

export const managementReviewService = new ManagementReviewService(); 