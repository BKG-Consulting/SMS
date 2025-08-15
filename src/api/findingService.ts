import { buildApiUrl } from "../config/api";
import { findingsSecurityService } from "../services/findingsSecurityService";

export async function createFinding(auditId: string, data: any, token: string) {
  // Get current user ID from token or data
  const userId = data.createdById || data.userId;
  
  if (!userId) {
    throw new Error('User ID is required to create findings');
  }
  
  // Validate user can create findings for this department
  const canCreate = await findingsSecurityService.canCreateFindingsForDepartment(
    auditId, 
    userId, 
    data.department
  );
  
  if (!canCreate) {
    throw new Error('You do not have permission to create findings for this department');
  }

  const res = await fetch(buildApiUrl(`/api/findings/audits/${auditId}/findings`), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to create finding');
  return res.json();
}

export async function getFindingsByAudit(auditId: string, token: string, userId?: string) {
  // If userId is provided, filter by user's checklist scope
  const url = userId 
    ? buildApiUrl(`/api/findings/audits/${auditId}/findings?userId=${userId}`)
    : buildApiUrl(`/api/findings/audits/${auditId}/findings`);
    
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to fetch findings');
  return res.json();
}

export async function getFindingsByChecklist(checklistId: string, token: string) {
  const res = await fetch(buildApiUrl(`/api/findings/checklists/${checklistId}/findings`), {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to fetch findings');
  return res.json();
}

export async function getFindingById(findingId: string, token: string, userId?: string) {
  // Validate user access to this specific finding
  if (userId) {
    const validation = await findingsSecurityService.validateFindingAccess(findingId, userId);
    if (!validation.isValid) {
      throw new Error(validation.error || 'You do not have access to this finding');
    }
  }

  const res = await fetch(buildApiUrl(`/api/findings/findings/${findingId}`), {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to fetch finding');
  return res.json();
}

export async function updateFinding(findingId: string, data: any, token: string, userId?: string) {
  // Validate user access to this specific finding
  if (userId) {
    const validation = await findingsSecurityService.validateFindingAccess(findingId, userId);
    if (!validation.isValid) {
      throw new Error(validation.error || 'You do not have access to this finding');
    }
  }

  const res = await fetch(buildApiUrl(`/api/findings/findings/${findingId}`), {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to update finding');
  return res.json();
}

export async function deleteFinding(findingId: string, token: string, userId?: string) {
  // Validate user access to this specific finding
  if (userId) {
    const validation = await findingsSecurityService.validateFindingAccess(findingId, userId);
    if (!validation.isValid) {
      throw new Error(validation.error || 'You do not have access to this finding');
    }
  }

  const res = await fetch(buildApiUrl(`/api/findings/findings/${findingId}`), {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to delete finding');
  return res.json();
}

export async function commitFindings(auditId: string, token: string, department?: string, userId?: string) {
  // Validate user can commit findings for this department
  if (userId && department) {
    const canView = await findingsSecurityService.canViewFindingsForDepartment(auditId, userId, department);
    if (!canView) {
      throw new Error('You do not have permission to commit findings for this department');
    }
  }

  const res = await fetch(buildApiUrl(`/api/findings/audits/${auditId}/commit`), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(department ? { department } : {}),
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to commit findings');
  return res.json();
}

export async function hodReviewFinding(findingId: string, status: 'ACCEPTED' | 'REFUSED', hodFeedback: string | undefined, token: string) {
  const res = await fetch(buildApiUrl(`/api/findings/findings/${findingId}/hod-review`), {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ status, hodFeedback }),
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to review finding');
  return res.json();
}

export async function finishFindingsReview(auditId: string, department: string, token: string) {
  const res = await fetch(buildApiUrl('/api/findings/finish-review'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ auditId, department }),
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to finish findings review');
  return res.json();
}

export async function updateFindingCategory(findingId: string, category: string, token: string) {
  const res = await fetch(buildApiUrl(`/api/findings/findings/${findingId}`), {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ category }),
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to update finding category');
  return res.json();
}

export async function updateNonConformityClassification(nonConformityId: string, data: { type?: string; severity?: string }, token: string) {
  const res = await fetch(buildApiUrl(`/api/findings/non-conformities/${nonConformityId}`), {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to update non-conformity classification');
  return res.json();
}

export async function finishCategorization(auditId: string, department: string, token: string) {
  const res = await fetch(buildApiUrl('/api/findings/finish-categorization'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ auditId, department }),
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to finish categorization');
  return res.json();
}

export async function getGlobalFindings(filters: Record<string, any>, token: string) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      params.append(key, value);
    }
  });
  const res = await fetch(buildApiUrl(`/api/findings/global?${params.toString()}`), {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to fetch global findings');
  return res.json(); // Return the full paginated response
}

export async function getNonConformities(token: string, filters: Record<string, any> = {}) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      params.append(key, value);
    }
  });
  
  const res = await fetch(buildApiUrl(`/api/findings/non-conformities?${params.toString()}`), {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to fetch non-conformities');
  const data = await res.json();
  return data;
}
export async function getNonConformityById(id: string, token: string) {
  const res = await fetch(buildApiUrl(`/api/findings/non-conformities/${id}`), {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!res.ok) throw new Error('Failed to fetch non-conformity');
  return (await res.json()).nonConformity;
}