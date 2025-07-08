import { buildApiUrl } from "../config/api";

export async function createFinding(auditId: string, data: any, token: string) {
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

export async function getFindingsByAudit(auditId: string, token: string) {
  const res = await fetch(buildApiUrl(`/api/findings/audits/${auditId}/findings`), {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to fetch findings');
  return res.json();
}

export async function getFindingById(findingId: string, token: string) {
  const res = await fetch(buildApiUrl(`/api/findings/findings/${findingId}`), {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to fetch finding');
  return res.json();
}

export async function updateFinding(findingId: string, data: any, token: string) {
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

export async function deleteFinding(findingId: string, token: string) {
  const res = await fetch(buildApiUrl(`/api/findings/findings/${findingId}`), {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to delete finding');
  return res.json();
}

export async function commitFindings(auditId: string, token: string, department?: string) {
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