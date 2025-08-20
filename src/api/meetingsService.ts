import { buildApiUrl } from "../config/api";

export interface Meeting {
  id: string;
  type: 'PLANNING' | 'OPENING' | 'CLOSING' | 'MANAGEMENT_REVIEW';
  status: 'UPCOMING' | 'ACTIVE' | 'COMPLETED';
  scheduledAt: string;
  notes?: string;
  venue?: string;
  audit?: {
    id: string;
    auditNo: number;
    type: string;
    auditProgram?: {
      id: string;
      title: string;
    };
  };
  createdBy?: {
    id: string;
    firstName: string;
    lastName: string;
  };
  attendances?: Array<{
    id: string;
    meetingId: string;
    userId: string;
    present: boolean;
    remarks?: string;
    createdAt: string;
    updatedAt: string;
    user?: {
      id: string;
      firstName: string;
      lastName: string;
    };
  }>;
  userRole?: string;
  isTeamLeader?: boolean;
  isTeamMember?: boolean;
}

export interface MeetingStats {
  total: number;
  upcoming: number;
  active: number;
  completed: number;
  planning: number;
  opening: number;
  closing: number;
  managementReview: number;
}

export interface MeetingsFilters {
  type?: string;
  status?: string;
  limit?: number;
  offset?: number;
}

/**
 * Get all meetings for the current user
 */
export async function getMeetings(filters: MeetingsFilters = {}, token: string): Promise<{ data: Meeting[] }> {
  const params = new URLSearchParams();
  
  if (filters.type) params.append('type', filters.type);
  if (filters.status) params.append('status', filters.status);
  if (filters.limit) params.append('limit', filters.limit.toString());
  if (filters.offset) params.append('offset', filters.offset.toString());

  const response = await fetch(buildApiUrl(`/api/audits/all-meetings?${params.toString()}`), {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || 'Failed to fetch meetings');
  }

  const responseData = await response.json();
  return { data: responseData.data.meetings };
}

/**
 * Get meeting statistics
 */
export async function getMeetingStats(token: string): Promise<MeetingStats> {
  const response = await fetch(buildApiUrl('/api/audits/all-meetings'), {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || 'Failed to fetch meeting stats');
  }

  const responseData = await response.json();
  const meetings = responseData.data.meetings;
  
  return {
    total: meetings.length,
    upcoming: meetings.filter((m: Meeting) => m.status === 'UPCOMING').length,
    active: meetings.filter((m: Meeting) => m.status === 'ACTIVE').length,
    completed: meetings.filter((m: Meeting) => m.status === 'COMPLETED').length,
    planning: meetings.filter((m: Meeting) => m.type === 'PLANNING').length,
    opening: meetings.filter((m: Meeting) => m.type === 'OPENING').length,
    closing: meetings.filter((m: Meeting) => m.type === 'CLOSING').length,
    managementReview: meetings.filter((m: Meeting) => m.type === 'MANAGEMENT_REVIEW').length
  };
}

/**
 * Get a specific meeting by ID
 */
export async function getMeetingById(meetingId: string, token: string): Promise<Meeting> {
  const response = await fetch(buildApiUrl(`/api/meetings/${meetingId}`), {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || 'Failed to fetch meeting');
  }

  return response.json();
}

/**
 * Delete a meeting
 */
export async function deleteMeeting(meetingId: string, token: string): Promise<void> {
  const response = await fetch(buildApiUrl(`/api/meetings/${meetingId}/delete`), {
    method: 'DELETE',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || 'Failed to delete meeting');
  }
} 