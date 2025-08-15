const API_BASE_URL = "https://dualdauth.onrender.com/api";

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

export async function createPlanningMeeting(
  auditId: string,
  data: { scheduledAtLocal: string; timeZone: string; notes?: string; type?: string },
  token: string
) {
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

// --- AUDIT EXECUTION PHASE API ---

export async function createAuditPlan(
  auditId: string,
  data: {
    title: string;
    description?: string;
    objectives?: string[];
    scope?: string[];
    criteria?: string[];
    methods?: string[];
    plannedStartDate?: string;
    plannedEndDate?: string;
    notes?: string;
    requirements?: string;
    timetable?: any;
  },
  token: string
) {
  const res = await fetch(`${API_BASE_URL}/audits/${auditId}/plans`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    let msg = 'Failed to create audit plan';
    try {
      const body = await res.json();
      msg = body?.message || body?.error?.message || msg;
    } catch {}
    throw new Error(msg);
  }
  return res.json();
}

export async function getAuditPlansByAudit(auditId: string, token: string) {
  const res = await fetch(`${API_BASE_URL}/audits/${auditId}/plans`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to fetch audit plans');
  return res.json();
}

export async function getAuditPlanById(planId: string, token: string) {
  const res = await fetch(`${API_BASE_URL}/audits/plans/${planId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to fetch audit plan');
  return res.json();
}

export async function updateAuditPlan(planId: string, data: {
  title?: string;
  description?: string;
  objectives?: string[];
  scope?: string[];
  criteria?: string[];
  methods?: string[];
  plannedStartDate?: string;
  plannedEndDate?: string;
  status?: string;
  timetable?: any;
  notes?: string;
  requirements?: string;
}, token: string) {
  const res = await fetch(`${API_BASE_URL}/audits/plans/${planId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to update audit plan');
  return res.json();
}

export async function createAuditFinding(planId: string, data: {
  title: string;
  description: string;
  category: string;
  severity: string;
  clauseNumber?: string;
  department?: string;
  evidence?: string;
  attachments?: string[];
}, token: string) {
  const res = await fetch(`${API_BASE_URL}/audits/plans/${planId}/findings`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to create audit finding');
  return res.json();
}

export async function createNonConformity(planId: string, data: {
  findingId?: string;
  title: string;
  description: string;
  clauseNumber?: string;
  type: string;
  severity: string;
  rootCause?: string;
}, token: string) {
  const res = await fetch(`${API_BASE_URL}/audits/plans/${planId}/non-conformities`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to create non-conformity');
  return res.json();
}

export async function createCorrectiveAction(planId: string, data: {
  nonConformityId?: string;
  title: string;
  description: string;
  actionType: string;
  priority: string;
  dueDate?: string;
  assignedToId?: string;
}, token: string) {
  const res = await fetch(`${API_BASE_URL}/audits/plans/${planId}/corrective-actions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to create corrective action');
  return res.json();
}

export async function updateCorrectiveAction(actionId: string, data: {
  title?: string;
  description?: string;
  actionType?: string;
  priority?: string;
  dueDate?: string;
  assignedToId?: string;
  status?: string;
  progress?: number;
  completedDate?: string;
}, token: string) {
  const res = await fetch(`${API_BASE_URL}/audits/corrective-actions/${actionId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to update corrective action');
  return res.json();
}

// --- AUDIT CHECKLIST API (NEW LOGIC, AUDIT-CENTRIC) ---

export async function createChecklist(auditId: string, data: {
  title: string;
  description?: string;
  type: string;
  department?: string;
  assigneeIds?: string[];
  items?: Array<{
    title: string;
    description?: string;
    clauseNumber?: string;
    isRequired?: boolean;
    order?: number;
    attachments?: string[];
  }>;
}, token: string) {
  const res = await fetch(`${API_BASE_URL}/checklists/audits/${auditId}/checklists`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to create checklist');
  return res.json();
}

export async function getChecklistsByAudit(auditId: string, token: string) {
  const res = await fetch(`${API_BASE_URL}/checklists/audits/${auditId}/checklists`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to fetch checklists');
  return res.json();
}

export async function getChecklistById(checklistId: string, token: string) {
  const res = await fetch(`${API_BASE_URL}/checklists/${checklistId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to fetch checklist');
  return res.json();
}

export async function updateChecklist(auditId: string, data: any, token: string) {
  // For upsert: send POST to /checklists/audits/:auditId/checklists with id in body
  const res = await fetch(`${API_BASE_URL}/checklists/audits/${auditId}/checklists`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to update checklist');
  return res.json();
}

export async function deleteChecklist(checklistId: string, token: string) {
  const res = await fetch(`${API_BASE_URL}/checklists/${checklistId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to delete checklist');
  return res.json();
}

export async function addChecklistItem(checklistId: string, data: {
  title: string;
  description?: string;
  clauseNumber?: string;
  isRequired?: boolean;
  order?: number;
}, token: string) {
  const res = await fetch(`${API_BASE_URL}/checklists/${checklistId}/items`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to add checklist item');
  return res.json();
}

export async function updateChecklistItem(itemId: string, data: {
  title?: string;
  description?: string;
  clauseNumber?: string;
  isRequired?: boolean;
  order?: number;
}, token: string) {
  const res = await fetch(`${API_BASE_URL}/checklist-items/${itemId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to update checklist item');
  return res.json();
}

export async function completeChecklistItem(itemId: string, data: {
  completed: boolean;
  notes?: string;
  evidence?: string;
  attachments?: string[];
}, token: string) {
  const res = await fetch(`${API_BASE_URL}/checklist-items/${itemId}/complete`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to update checklist item completion');
  return res.json();
}

export async function deleteChecklistItem(itemId: string, token: string) {
  const res = await fetch(`${API_BASE_URL}/checklist-items/${itemId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to delete checklist item');
  return res.json();
}

export async function getChecklistProgress(checklistId: string, token: string) {
  const res = await fetch(`${API_BASE_URL}/checklists/${checklistId}/progress`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to fetch checklist progress');
  return res.json();
}

// --- MEETING STATUS MANAGEMENT API ---

export async function startPlanningMeeting(meetingId: string, token: string) {
  const res = await fetch(`${API_BASE_URL}/audits/planning-meetings/${meetingId}/start`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to start meeting');
  return res.json();
}

export async function completePlanningMeeting(meetingId: string, token: string) {
  const res = await fetch(`${API_BASE_URL}/audits/planning-meetings/${meetingId}/complete`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to complete meeting');
  return res.json();
}

export async function joinPlanningMeeting(meetingId: string, token: string) {
  const res = await fetch(`${API_BASE_URL}/audits/planning-meetings/${meetingId}/join`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to join meeting');
  return res.json();
}

export async function fetchGeneralAuditNotificationDate(auditId: string, token: string) {
  const res = await fetch(`${API_BASE_URL}/messages/general-audit-notification-date/${auditId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 404) {
    // No notification found - this is expected for audits without notifications
    return { date: null, message: null };
  }
  if (!res.ok) throw new Error('Failed to fetch notification date');
  return res.json();
}

export async function sendGeneralAuditNotification(auditId: string, token: string) {
  const res = await fetch(`${API_BASE_URL}/audits/${auditId}/general-notification`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || 'Failed to send general audit notification');
  }
  return res.json();
}

// Check if a general audit notification can be sent
export async function checkNotificationEligibility(auditId: string, token: string) {
  const res = await fetch(`${API_BASE_URL}/audits/${auditId}/notification-eligibility`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || 'Failed to check notification eligibility');
  }
  return res.json();
}

// Get notification status for an audit
export async function getNotificationStatus(auditId: string, token: string) {
  const res = await fetch(`${API_BASE_URL}/audits/${auditId}/notification-status`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || 'Failed to get notification status');
  }
  return res.json();
}

// Submit audit plan for approval
export async function submitAuditPlanForApproval(planId: string, token: string) {
  const res = await fetch(`${API_BASE_URL}/audits/plans/${planId}/submit`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to submit audit plan for approval');
  return res.json();
}

export async function approveAuditPlan(planId: string, token: string) {
  const res = await fetch(`${API_BASE_URL}/audits/plans/${planId}/approve`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to approve audit plan');
  return res.json();
}

export async function rejectAuditPlan(planId: string, token: string, reason: string) {
  const res = await fetch(`${API_BASE_URL}/audits/plans/${planId}/reject`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ reason }),
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to reject audit plan');
  return res.json();
}

export async function createChecklistWithAssigneesAndItems(planId: string, data: {
  title: string;
  description?: string;
  type: string;
  department?: string;
  assigneeIds: string[];
  items: Array<{
    title: string;
    description?: string;
    clauseNumber?: string;
    isRequired?: boolean;
    order?: number;
    attachments?: string[];
  }>;
}, token: string) {
  const res = await fetch(`${API_BASE_URL}/audits/plans/${planId}/checklists/full`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to create checklist");
  }
  return res.json();
}

export async function getUserChecklists(userId: string, params: { planId?: string; department?: string }, token: string) {
  const url = new URL(`${API_BASE_URL}/users/${userId}/checklists`);
  if (params.planId) url.searchParams.append("planId", params.planId);
  if (params.department) url.searchParams.append("department", params.department);
  const res = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error((await res.json()).message || "Failed to fetch user checklists");
  return res.json();
}

export async function updateChecklistWithAssigneesAndItems(checklistId: string, data: {
  title: string;
  description?: string;
  type: string;
  department?: string;
  assigneeIds: string[];
  items: Array<{
    id?: string;
    title: string;
    description?: string;
    clauseNumber?: string;
    isRequired?: boolean;
    order?: number;
    attachments?: string[];
  }>;
}, token: string) {
  const res = await fetch(`${API_BASE_URL}/audits/checklists/${checklistId}/full`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to update checklist");
  }
  return res.json();
}

export async function getAuditById(auditId: string, token: string) {
  const res = await fetch(`${API_BASE_URL}/audits/${auditId}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  if (!res.ok) throw new Error('Failed to fetch audit details');
  return res.json();
}


