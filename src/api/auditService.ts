export interface UserOption {
  id: string;
  label: string;
}

export async function fetchAllUsers(token: string): Promise<UserOption[]> {
  const url = process.env.NEXT_PUBLIC_AUTH_SERVICE_URL || "http://auth-mfby.onrender.com:4000";
  const response = await fetch(`${url}/api/users`, {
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
  const res = await fetch("http://auth-mfby.onrender.com:4000/api/audit-programs", {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error("Failed to fetch audit programs");
  return res.json();
}

export async function createAuditProgram(token: string, data: { title: string; objectives: string }) {
  const res = await fetch("http://auth-mfby.onrender.com:4000/api/audit-programs", {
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
  const res = await fetch(`http://auth-mfby.onrender.com:4000/api/audit-programs/${id}/commit`, {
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
  const res = await fetch(`http://auth-mfby.onrender.com:4000/api/audit-programs/${id}/archive`, {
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
  const res = await fetch(`http://auth-mfby.onrender.com:4000/api/audit-programs/${programId}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Failed to fetch audit program details");
  return res.json();
}
