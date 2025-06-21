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
