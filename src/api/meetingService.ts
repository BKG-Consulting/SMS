import { API_CONFIG } from '../config/api';

const API_BASE_URL = API_CONFIG.BASE_URL;

export interface MeetingData {
  type: 'OPENING' | 'CLOSING' | 'PLANNING' | 'MANAGEMENT_REVIEW';
  scheduledAt: string;
  venue?: string;
  notes?: string;
  agendas: string[];
  attendance: Array<{
    userId: string;
    present: boolean;
    remarks?: string;
  }>;
}

export interface MeetingUpdateData {
  attendanceUpdates?:
    | {
        update: Array<{
          userId: string;
          present: boolean;
          remarks?: string;
        }>;
      }
    | {
        [userId: string]: {
          present: boolean;
          remarks?: string;
        };
      };
  agendaUpdates?: {
    add?: Array<{
      agendaText: string;
      order: number;
      discussed?: boolean;
      notes?: string;
    }>;
    update?: Array<{
      agendaId: string;
      discussed: boolean;
    }>;
    remove?: string[];
  };
  statusUpdate?: 'UPCOMING' | 'ACTIVE' | 'COMPLETED';
  notesUpdate?: string;
}

export interface Meeting {
  id: string;
  auditId: string;
  type: string;
  status: string;
  scheduledAt: string;
  venue?: string;
  notes?: string;
  agendas: Array<{
    id: string;
    agendaText: string;
    order: number;
    discussed: boolean;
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
  createdAt: string;
  updatedAt: string;
}

// Check if a meeting of specific type already exists for an audit
export const getMeetingsByType = async (auditId: string, type: string, token: string): Promise<Meeting[]> => {
  const response = await fetch(`${API_BASE_URL}/audits/${auditId}/planning-meetings?type=${type}`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch ${type} meetings: ${response.statusText}`);
  }

  const data = await response.json();
  // Backend returns { message, meetings } structure
  return data.meetings || [];
};

// Create a new meeting
export const createMeeting = async (auditId: string, meetingData: MeetingData, token: string): Promise<Meeting> => {
  const response = await fetch(`${API_BASE_URL}/audits/${auditId}/planning-meetings`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(meetingData)
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `Failed to create meeting: ${response.statusText}`);
  }

  const data = await response.json();
  // Backend returns { message, meeting, action } structure
  return data.meeting;
};

// Update meeting with batch updates (attendance, agenda, status, notes)
export const updateMeeting = async (meetingId: string, updates: MeetingUpdateData, token: string): Promise<Meeting> => {
  const response = await fetch(`${API_BASE_URL}/audits/planning-meetings/${meetingId}/batch`, {
    method: 'PUT',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(updates)
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `Failed to update meeting: ${response.statusText}`);
  }

  const data = await response.json();
  // Backend returns { message, result: { meeting } } structure for batch updates
  return data.result?.meeting || data.meeting;
};

// Get specific meeting details
export const getMeetingById = async (meetingId: string, token: string): Promise<Meeting> => {
  const response = await fetch(`${API_BASE_URL}/audits/planning-meetings/${meetingId}`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch meeting: ${response.statusText}`);
  }

  const data = await response.json();
  // Backend returns { message, meeting } structure
  return data.meeting;
};

// Start a meeting (change status to ACTIVE)
export const startMeeting = async (meetingId: string, token: string): Promise<Meeting> => {
  const response = await fetch(`${API_BASE_URL}/audits/planning-meetings/${meetingId}/start`, {
    method: 'PATCH',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `Failed to start meeting: ${response.statusText}`);
  }

  const data = await response.json();
  // Backend returns { message, meeting } structure
  return data.meeting;
};

// Complete a meeting (change status to COMPLETED)
export const completeMeeting = async (meetingId: string, token: string): Promise<Meeting> => {
  const response = await fetch(`${API_BASE_URL}/audits/planning-meetings/${meetingId}/complete`, {
    method: 'PATCH',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `Failed to complete meeting: ${response.statusText}`);
  }

  const data = await response.json();
  // Backend returns { message, meeting } structure
  return data.meeting;
};

export async function updateAgendaDiscussed(agendaId: string, discussed: boolean, token: string) {
  const res = await fetch(`${API_BASE_URL}/audits/planning-meetings/agenda/${agendaId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify({ discussed }),
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to update agenda');
  return res.json();
}

export async function updateAttendancePresent(attendanceId: string, present: boolean, token: string) {
  const res = await fetch(`${API_BASE_URL}/audits/planning-meetings/attendance/${attendanceId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ present }),
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to update attendance');
  return res.json();
}
