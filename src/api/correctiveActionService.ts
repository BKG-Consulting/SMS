import { buildApiUrl } from "../config/api";

export async function commitCorrectionRequirement(correctiveActionId: string, data: any, token: string) {
  const res = await fetch(buildApiUrl(`/api/corrective-actions/${correctiveActionId}/commit-correction-requirement`), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to commit correction requirement');
  return res.json();
}

export async function getOrCreateCorrectiveActionForNonConformity(nonConformityId: string, token: string, data?: Partial<{ title: string; description: string; actionType: string; priority: string }>) {
  const res = await fetch(buildApiUrl(`/api/corrective-actions/non-conformities/${nonConformityId}/corrective-actions`), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data || {}),
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to get or create corrective action');
  return res.json();
}

export async function getCorrectiveActionById(id: string, token: string) {
  const res = await fetch(buildApiUrl(`/api/corrective-actions/${id}`), {
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to fetch corrective action');
  return res.json();
}

export async function updateCorrectiveAction(id: string, data: any, token: string) {
  const res = await fetch(buildApiUrl(`/api/corrective-actions/${id}`), {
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

export async function submitAppropriatenessReview(id: string, data: { response: 'YES' | 'NO'; comment?: string; commit?: boolean }, token: string) {
  const res = await fetch(buildApiUrl(`/api/corrective-actions/${id}/appropriateness-review`), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to submit appropriateness review');
  return res.json();
}

export async function submitFollowUpAction(id: string, data: { status: 'ACTION_FULLY_COMPLETED' | 'ACTION_PARTIALLY_COMPLETED' | 'NO_ACTION_TAKEN' }, token: string) {
  const res = await fetch(buildApiUrl(`/api/corrective-actions/${id}/follow-up-action`), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to submit follow up action');
  return res.json();
}

export async function submitActionEffectiveness(id: string, data: { response: 'YES' | 'NO'; details: string; status: string }, token: string) {
  const res = await fetch(buildApiUrl(`/api/corrective-actions/${id}/action-effectiveness`), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to submit action effectiveness');
  return res.json();
}

export async function notifyMR(correctiveActionId: string, comment: string, token: string) {
  const res = await fetch(buildApiUrl(`/api/corrective-actions/${correctiveActionId}/notify-mr`), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ comment }),
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to notify MR');
  return res.json();
} 