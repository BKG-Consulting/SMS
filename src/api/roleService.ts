const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "https://dualdauth.onrender.com/api";

export async function fetchRolePermissions(tenantId: string, token: string) {
  const res = await fetch(`${API_BASE_URL}/roles/role-permissions?tenantId=${tenantId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('Failed to fetch role-permissions');
  return res.json();
}

export async function fetchPermissions(token: string) {
  const res = await fetch(`${API_BASE_URL}/roles/roles/permissions`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('Failed to fetch permissions');
  return res.json();
}

export async function updateRolePermission(roleId: string, permissionId: string, allowed: boolean, token: string) {
  const res = await fetch(`${API_BASE_URL}/roles/role-permissions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ roleId, permissionId, allowed }),
  });
  if (!res.ok) throw new Error('Failed to update role-permission');
  return res.json();
}

export async function getRolesForTenant(tenantId: string) {
  const res = await fetch(`${API_BASE_URL}/roles/roles/tenants/${tenantId}/roles`);
  if (!res.ok) throw new Error('Failed to fetch roles');
  return res.json();
}

export async function getRoles(accessToken?: string) {
  const headers: Record<string, string> = {};
  if (accessToken) {
    headers['Authorization'] = `Bearer ${accessToken}`;
  }
  const res = await fetch(`${API_BASE_URL}/roles/roles`, { headers });
  if (!res.ok) throw new Error('Failed to fetch roles');
  return res.json();
}

export async function getTenantRoles(accessToken: string) {
  const res = await fetch(`${API_BASE_URL}/roles/tenant-roles`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error('Failed to fetch tenant roles');
  return res.json();
} 