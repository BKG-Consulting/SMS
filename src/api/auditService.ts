const API_BASE_URL = "http://localhost:4000/api";

export interface UserOption {
  id: string;
  label: string;
}

export async function fetchAllUsers(token: string): Promise<UserOption[]> {
  const response = await fetch(`${API_BASE_URL}/users`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) throw new Error("Failed to fetch users");
  const data = await response.json();
  return data.map((user: any) => ({
    id: user.id,
    label: user.firstName && user.lastName ? `${user.firstName} ${user.lastName}` : user.email,
  }));
}

export async function fetchAuditPrograms(token: string) {
  const res = await fetch(`${API_BASE_URL}/audit-programs`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error("Failed to fetch audit programs");
  return res.json();
}

export async function createAuditProgram(token: string, data: { title: string; objectives: string }) {
  const res = await fetch(`${API_BASE_URL}/audit-programs`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to create audit program");
  }
  return res.json();
}

export async function submitAuditProgramForApproval(token: string, id: string) {
  const res = await fetch(`${API_BASE_URL}/audit-programs/${id}/commit`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || 'Failed to submit for approval');
  }
  return res.json();
}

export async function archiveAuditProgram(token: string, id: string) {
  const res = await fetch(`${API_BASE_URL}/audit-programs/${id}/archive`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || 'Failed to archive program');
  }
  return res.json();
}

export async function getAuditProgramById(programId: string, token: string) {
  const res = await fetch(`${API_BASE_URL}/audit-programs/${programId}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Failed to fetch audit program details");
  return res.json();
}

// --- AUDIT PLANNING MEETING API ---

export async function createPlanningMeeting(auditId: string, data: { scheduledAt?: string; notes?: string }, token: string) {
  const res = await fetch(`${API_BASE_URL}/audits/${auditId}/planning-meetings`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to create planning meeting');
  return res.json();
}

export async function getPlanningMeetingsByAudit(auditId: string, token: string) {
  const res = await fetch(`${API_BASE_URL}/audits/${auditId}/planning-meetings`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to fetch planning meetings');
  return res.json();
}

export async function getPlanningMeetingById(meetingId: string, token: string) {
  const res = await fetch(`${API_BASE_URL}/audits/planning-meetings/${meetingId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to fetch planning meeting');
  return res.json();
}

export async function updatePlanningMeeting(meetingId: string, data: { scheduledAt?: string; notes?: string }, token: string) {
  const res = await fetch(`${API_BASE_URL}/audits/planning-meetings/${meetingId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to update planning meeting');
  return res.json();
}

export async function deletePlanningMeeting(meetingId: string, token: string) {
  const res = await fetch(`${API_BASE_URL}/audits/planning-meetings/${meetingId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to delete planning meeting');
  return res.json();
}

export async function addOrUpdateAttendance(meetingId: string, data: { userId: string; present: boolean; remarks?: string }, token: string) {
  const res = await fetch(`${API_BASE_URL}/audits/planning-meetings/${meetingId}/attendance`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to record attendance');
  return res.json();
}

export async function getAttendancesByMeeting(meetingId: string, token: string) {
  const res = await fetch(`${API_BASE_URL}/audits/planning-meetings/${meetingId}/attendance`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to fetch attendances');
  return res.json();
}

export async function addAgendaItem(meetingId: string, data: { agendaText: string; order: number }, token: string) {
  const res = await fetch(`${API_BASE_URL}/audits/planning-meetings/${meetingId}/agenda`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to add agenda item');
  return res.json();
}

export async function getAgendasByMeeting(meetingId: string, token: string) {
  const res = await fetch(`${API_BASE_URL}/audits/planning-meetings/${meetingId}/agenda`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to fetch agendas');
  return res.json();
}

export async function deleteAgendaItem(agendaId: string, token: string) {
  const res = await fetch(`${API_BASE_URL}/audits/planning-meetings/agenda/${agendaId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to delete agenda item');
  return res.json();
}
