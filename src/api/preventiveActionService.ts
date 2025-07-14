import { buildApiUrl } from "../config/api";

export async function getImprovementOpportunities(token: string) {
  const res = await fetch(buildApiUrl("/api/preventive-actions/opportunities"), {
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
  if (!res.ok) throw new Error((await res.json()).message || "Failed to fetch improvement opportunities");
  return res.json();
}

export async function getPreventiveActionById(id: string, token: string) {
  const res = await fetch(buildApiUrl(`/api/preventive-actions/${id}`), {
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
  if (!res.ok) throw new Error((await res.json()).message || "Failed to fetch preventive action");
  return res.json();
}

export async function commitObservationRequirement(id: string, data: any, token: string) {
  const res = await fetch(buildApiUrl(`/api/preventive-actions/${id}/observation-requirement`), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error((await res.json()).message || "Failed to save observation requirement");
  return res.json();
}

export async function commitProposedPreventiveAction(id: string, data: any, token: string) {
  const res = await fetch(buildApiUrl(`/api/preventive-actions/${id}/proposed-action`), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error((await res.json()).message || "Failed to save proposed preventive action");
  return res.json();
}

export async function submitAppropriatenessReview(id: string, data: { response: 'YES' | 'NO'; comment?: string }, token: string) {
  const res = await fetch(buildApiUrl(`/api/preventive-actions/${id}/appropriateness-review`), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error((await res.json()).message || "Failed to submit appropriateness review");
  return res.json();
}

export async function submitFollowUpAction(id: string, data: { status: 'ACTION_FULLY_COMPLETED' | 'ACTION_PARTIALLY_COMPLETED' | 'NO_ACTION_TAKEN' }, token: string) {
  const res = await fetch(buildApiUrl(`/api/preventive-actions/${id}/follow-up-action`), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error((await res.json()).message || "Failed to submit follow up action");
  return res.json();
}

export async function submitActionEffectiveness(id: string, data: { response: 'YES' | 'NO'; details: string }, token: string) {
  const res = await fetch(buildApiUrl(`/api/preventive-actions/${id}/action-effectiveness`), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error((await res.json()).message || "Failed to submit action effectiveness");
  return res.json();
}

export async function notifyMR(
  preventiveActionId: string,
  comment: string,
  token: string
) {
  const res = await fetch(buildApiUrl(`/api/preventive-actions/${preventiveActionId}/notify-mr`), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ comment }),
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to notify management representative');
  return res.json();
} 