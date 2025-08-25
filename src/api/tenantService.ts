import { api } from "./authService";

const API_BASE_URL = "https://dualdauth.onrender.com/api";

export async function createInstitution(data: any, token: string) {
  const res = await fetch(`${API_BASE_URL}/tenants`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || "Failed to create institution");
  }
  return res.json();
}

export async function getInstitutions(token: string, page: number = 1, search?: string) {
  const params = new URLSearchParams();
  params.append('page', page.toString());
  params.append('limit', '10');
  if (search) {
    params.append('search', search);
  }

  const res = await fetch(`${API_BASE_URL}/tenants?${params}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || "Failed to fetch institutions");
  }
  return res.json();
}

export async function getInstitutionById(tenantId: string, token: string) {
  const res = await fetch(
    `${API_BASE_URL}/tenants/${tenantId}/details`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || "Failed to fetch institution details");
  }
  return res.json();
}

export async function fetchInstitutionDetails(tenantId: string, token: string) {
  const response = await fetch(`${API_BASE_URL}/tenants/${tenantId}/details`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || "Failed to fetch institution details");
  }
  return response.json();
}

export async function fetchUsers(tenantId: string, token: string) {
  const response = await fetch(`${API_BASE_URL}/tenants/${tenantId}/users`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || "Failed to fetch users");
  }
  return response.json();
}

export async function addDepartment(tenantId: string, data: any, token: string) {
  const response = await fetch(`${API_BASE_URL}/departments/${tenantId}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || "Failed to add department");
  }
  return response.json();
}

export async function updateDepartment(departmentId: string, data: any, token: string) {
  const response = await fetch(`${API_BASE_URL}/departments/${departmentId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || "Failed to update department");
  }
  return response.json();
}

export async function deleteDepartment(tenantId: string, id: string, token: string) {
  const response = await fetch(`${API_BASE_URL}/tenant/api/tenants/${tenantId}/departments/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || "Failed to delete department");
  }
  return response.json();
}

export async function addRole(tenantId: string, data: any, token: string) {
  const response = await fetch(`${API_BASE_URL}/roles/roles`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ ...data, tenantId }),
  });
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || "Failed to add role");
  }
  return response.json();
}

export async function updateRole(tenantId: string, id: string, data: any, token: string) {
  const response = await fetch(`${API_BASE_URL}/tenant/api/tenants/${tenantId}/roles/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || "Failed to update role");
  }
  return response.json();
}

export async function deleteRole(tenantId: string, id: string, token: string) {
  const response = await fetch(`${API_BASE_URL}/tenant/api/tenants/${tenantId}/roles/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || "Failed to delete role");
  }
  return response.json();
}

export async function addUser(tenantId: string, data: any, token: string) {
  const response = await fetch(`${API_BASE_URL}/tenants/${tenantId}/users`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || "Failed to add user");
  }
  return response.json();
}

export async function updateUser(tenantId: string, id: string, data: any, token: string) {
  const response = await fetch(`${API_BASE_URL}/tenants/${tenantId}/users/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || "Failed to update user");
  }
  return response.json();
}

export async function deleteUser(tenantId: string, id: string, token: string) {
  const response = await fetch(`${API_BASE_URL}/tenant/api/tenants/${tenantId}/users/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || "Failed to delete user");
  }
  return response.json();
}

export async function suspendInstitution(tenantId: string, token: string) {
  const res = await fetch(`${API_BASE_URL}/tenants/${tenantId}/suspend`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || "Failed to suspend institution");
  }
  return res.json();
}

export async function deleteInstitution(tenantId: string, token: string) {
  const res = await fetch(`${API_BASE_URL}/tenants/${tenantId}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || "Failed to delete institution");
  }
  return res.json();
}

export async function updateInstitution(id: string, data: any, token: string) {
  const res = await fetch(`${API_BASE_URL}/tenants/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || "Failed to update institution");
  }
  return res.json();
}

export async function updateInstitutionBranding(tenantId: string, brandingData: any, token: string) {
  try {
    const response = await fetch(`${API_BASE_URL}/tenants/${tenantId}/branding`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        logoUrl: brandingData.logoUrl || null,
        faviconUrl: brandingData.faviconUrl || null,
        primaryColor: brandingData.primaryColor || '#00A79D',
        secondaryColor: brandingData.secondaryColor || '#EF8201',
        tagline: brandingData.tagline || '',
        description: brandingData.description || '',
        metaTitle: brandingData.metaTitle || '',
        metaDescription: brandingData.metaDescription || '',
        metaKeywords: brandingData.metaKeywords || '',
        isActive: true
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to update institution branding');
    }

    const data = await response.json();
    return data.data.branding;
  } catch (error) {
    console.error('Error updating institution branding:', error);
    throw error;
  }
}

export async function getTenantDistribution() {
  const response = await api.get("/tenants/distribution");
  return response.data;
}

export async function fetchInstitutionAnalytics(tenantId: string, token?: string) {
  const res = await fetch(`${API_BASE_URL}/tenants/${tenantId}/analytics`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || 'Failed to fetch analytics');
  }
  const result = await res.json();
  // If backend returns { success: true, data: analytics }, return result.data
  return result.data || result.analytics || result;
}

export async function getUsersForTenant(tenantId: string, token: string) {
  const res = await fetch(`${API_BASE_URL}/tenants/${tenantId}/users`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || 'Failed to fetch users');
  }
  const result = await res.json();
  return result.users || result;
}