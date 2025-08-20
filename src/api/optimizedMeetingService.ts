import { buildApiUrl } from "../config/api";
import { openingMeetingAgendas, getOpeningMeetingAgendas } from "../constants/openingMeetingAgendas";
import { closingMeetingAgendas, getClosingMeetingAgendas } from "../constants/closingMeetingAgendas";

// ===== OPTIMIZED MEETING SERVICE =====
// Uses batch operations to reduce API calls and improve performance

export interface MeetingAttendance {
  userId: string;
  present: boolean;
  remarks?: string;
}

export interface MeetingAgenda {
  agendaText: string;
  order?: number;
  discussed?: boolean;
  notes?: string;
}

export interface CreateMeetingData {
  scheduledAtLocal: string;
  timeZone: string;
  venue?: string;
  notes?: string;
  attendance?: MeetingAttendance[];
  agendas?: MeetingAgenda[];
}

export interface UpdateMeetingData {
  notes?: string;
  venue?: string;
  status?: string;
  attendance?: MeetingAttendance[];
  agendas?: MeetingAgenda[];
}

// ===== OPENING MEETING SERVICE =====

export async function createOpeningMeetingWithData(
  auditId: string, 
  data: CreateMeetingData, 
  token: string
) {
  const response = await fetch(buildApiUrl(`/api/audits/${auditId}/opening-meetings/batch`), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || 'Failed to create opening meeting');
  }

  return response.json();
}

export async function batchUpdateOpeningMeeting(
  meetingId: string, 
  data: UpdateMeetingData, 
  token: string
) {
  const response = await fetch(buildApiUrl(`/api/opening-meetings/${meetingId}/batch`), {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || 'Failed to update opening meeting');
  }

  return response.json();
}

// ===== CLOSING MEETING SERVICE =====

export async function createClosingMeetingWithData(
  auditId: string, 
  data: CreateMeetingData, 
  token: string
) {
  const response = await fetch(buildApiUrl(`/api/audits/${auditId}/closing-meetings/batch`), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || 'Failed to create closing meeting');
  }

  return response.json();
}

export async function batchUpdateClosingMeeting(
  meetingId: string, 
  data: UpdateMeetingData, 
  token: string
) {
  const response = await fetch(buildApiUrl(`/api/closing-meetings/${meetingId}/batch`), {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || 'Failed to update closing meeting');
  }

  return response.json();
}

// User-driven meeting creation (clean approach)
export async function createOpeningMeetingUserDriven(
  auditId: string, 
  data: CreateMeetingData, 
  token: string
) {
  const response = await fetch(buildApiUrl(`/api/audits/${auditId}/opening-meetings/user-driven`), {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || 'Failed to create opening meeting');
  }

  return response.json();
}

export async function createClosingMeetingUserDriven(
  auditId: string, 
  data: CreateMeetingData, 
  token: string
) {
  const response = await fetch(buildApiUrl(`/api/audits/${auditId}/closing-meetings/user-driven`), {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || 'Failed to create closing meeting');
  }

  return response.json();
}

// Get default agendas for UI suggestions
export async function getDefaultOpeningAgendas(auditId: string, token: string) {
  // For now, return the predefined agendas from constants
  // In the future, this could fetch from the backend if needed
  const agendas = getOpeningMeetingAgendas().map((agendaText, index) => ({
    agendaText,
    order: index + 1,
    discussed: false,
    notes: null
  }));

  return {
    message: 'Default opening meeting agendas retrieved successfully',
    agendas
  };
}

export async function getDefaultClosingAgendas(auditId: string, token: string) {
  // For now, return the predefined agendas from constants
  // In the future, this could fetch from the backend if needed
  const agendas = getClosingMeetingAgendas().map((agendaText, index) => ({
    agendaText,
    order: index + 1,
    discussed: false,
    notes: null
  }));

  return {
    message: 'Default closing meeting agendas retrieved successfully',
    agendas
  };
}

// ===== UTILITY FUNCTIONS =====

/**
 * Convert local attendance state to API format
 */
export function formatAttendanceForAPI(attendees: any[]): MeetingAttendance[] {
  return attendees.map(attendee => ({
    userId: attendee.userId || attendee.id,
    present: attendee.present || attendee.isPresent || false,
    remarks: attendee.remarks || (attendee.present ? 'Present' : 'Absent')
  }));
}

/**
 * Convert local agenda state to API format
 */
export function formatAgendasForAPI(agendas: any[]): MeetingAgenda[] {
  return agendas.map((agenda, index) => ({
    agendaText: agenda.agendaText || agenda.text || agenda.title,
    order: agenda.order || index + 1,
    discussed: agenda.discussed || false,
    notes: agenda.notes || null
  }));
}

/**
 * Create meeting data with current timestamp
 */
export function createMeetingData(
  venue: string = 'Conference Room',
  notes: string = '',
  attendance: MeetingAttendance[] = [],
  agendas: MeetingAgenda[] = []
): CreateMeetingData {
  return {
    scheduledAtLocal: new Date().toISOString(),
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    venue,
    notes,
    attendance,
    agendas
  };
} 