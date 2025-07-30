import { API_CONFIG } from '../config/api';

const API_BASE_URL = "https://dualdauth.onrender.com/api";

export interface MeetingAttendee {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  isPresent: boolean;
  remarks?: string;
}

export interface MeetingAgenda {
  id: string;
  agendaText: string;
  order: number;
  discussed: boolean;
}

export interface Meeting {
  id: string;
  auditId: string;
  type: 'PLANNING' | 'OPENING' | 'CLOSING' | 'MANAGEMENT_REVIEW';
  status: 'UPCOMING' | 'ACTIVE' | 'COMPLETED';
  venue?: string;
  notes?: string;
  scheduledAt: string;
  createdAt: string;
  updatedAt: string;
  createdBy: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  agendas: MeetingAgenda[];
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

export interface CreateMeetingData {
  type: 'PLANNING' | 'OPENING' | 'CLOSING' | 'MANAGEMENT_REVIEW';
  venue?: string;
  notes?: string;
  attendance?: Array<{
    userId: string;
    present: boolean;
    remarks?: string;
  }>;
  customAgendas?: string[];
}

/**
 * Get all meetings for an audit
 */
export async function getAuditMeetings(auditId: string, token: string): Promise<{
  planning: Meeting[];
  opening: Meeting[];
  closing: Meeting[];
  management_review: Meeting[];
}> {
  const response = await fetch(`${API_BASE_URL}/audits/${auditId}/meetings`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) throw new Error('Failed to fetch audit meetings');
  const data = await response.json();
  return data.data;
}

/**
 * Create a meeting of any type
 */
export async function createMeeting(
  auditId: string,
  data: CreateMeetingData,
  token: string
): Promise<Meeting> {
  const response = await fetch(`${API_BASE_URL}/audits/${auditId}/meetings`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || 'Failed to create meeting');
  }
  const result = await response.json();
  return result.data;
}

/**
 * Get meetings by type
 */
export async function getMeetingsByType(
  auditId: string,
  type: string,
  token: string
): Promise<Meeting[]> {
  const response = await fetch(`${API_BASE_URL}/audits/${auditId}/meetings/${type}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) throw new Error(`Failed to fetch ${type} meetings`);
  const data = await response.json();
  return data.data;
}

/**
 * Get meeting by ID
 */
export async function getMeetingById(meetingId: string, token: string): Promise<Meeting> {
  const response = await fetch(`${API_BASE_URL}/audits/meetings/${meetingId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) throw new Error('Failed to fetch meeting');
  const data = await response.json();
  return data.data;
}

/**
 * Start a meeting
 */
export async function startMeeting(meetingId: string, token: string): Promise<Meeting> {
  const response = await fetch(`${API_BASE_URL}/audits/meetings/${meetingId}/start`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || 'Failed to start meeting');
  }
  const result = await response.json();
  return result.data;
}

/**
 * Complete a meeting
 */
export async function completeMeeting(meetingId: string, token: string): Promise<Meeting> {
  const response = await fetch(`${API_BASE_URL}/audits/meetings/${meetingId}/complete`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || 'Failed to complete meeting');
  }
  const result = await response.json();
  return result.data;
}

/**
 * Update attendance for a meeting
 */
export async function updateAttendance(
  meetingId: string,
  data: { userId: string; present: boolean; remarks?: string },
  token: string
): Promise<any> {
  const response = await fetch(`${API_BASE_URL}/audits/meetings/${meetingId}/attendance`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || 'Failed to update attendance');
  }
  const result = await response.json();
  return result.data;
}

/**
 * Update agenda item discussed status
 */
export async function updateAgendaDiscussed(
  agendaId: string,
  discussed: boolean,
  token: string
): Promise<MeetingAgenda> {
  const response = await fetch(`${API_BASE_URL}/audits/meetings/agenda/${agendaId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ discussed }),
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || 'Failed to update agenda item');
  }
  const result = await response.json();
  return result.data;
}

/**
 * Update meeting notes
 */
export async function updateMeetingNotes(
  meetingId: string,
  notes: string,
  token: string
): Promise<Meeting> {
  const response = await fetch(`${API_BASE_URL}/audits/meetings/${meetingId}/notes`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ notes }),
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || 'Failed to update meeting notes');
  }
  const result = await response.json();
  return result.data;
}

/**
 * Batch update meeting (for complex updates like Management Review)
 */
export async function batchUpdateMeeting(
  meetingId: string,
  data: {
    agendaUpdates?: {
      add?: Array<{
        agendaText: string;
        order: number;
        discussed: boolean;
        notes?: string;
      }>;
      update?: Array<{
        agendaId: string;
        discussed: boolean;
      }>;
    };
    attendanceUpdates?: Array<{
      userId: string;
      present: boolean;
      remarks?: string;
    }>;
    notesUpdate?: string;
    statusUpdate?: string;
  },
  token: string
): Promise<Meeting> {
  const response = await fetch(`${API_BASE_URL}/audits/meetings/${meetingId}/batch`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || 'Failed to batch update meeting');
  }
  const result = await response.json();
  return result.data;
}
