import { buildApiUrl } from '@/config/api';
import { Role, CreateRoleData, UpdateRoleData, RoleFilters } from '../types/role.types';
import { useAuthStore } from '@/store/authStore';

class RoleService {
  private getAuthHeaders(): HeadersInit {
    const token = useAuthStore.getState().accessToken;
    console.log('Auth token from Zustand:', token ? 'Present' : 'Missing');
    return {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    };
  }

  async createRole(roleData: CreateRoleData): Promise<Role> {
    console.log('Creating role with data:', roleData);
    const apiUrl = buildApiUrl('/api/roles');
    console.log('API URL:', apiUrl);
    console.log('Full URL:', apiUrl);
    
    const headers = this.getAuthHeaders();
    console.log('Request headers:', headers);
    
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(roleData)
    });

    console.log('Response status:', response.status);
    console.log('Response headers:', response.headers);

    if (!response.ok) {
      const error = await response.json();
      console.error('Role creation error:', error);
      throw new Error(error.message || 'Failed to create role');
    }

    const result = await response.json();
    console.log('Role created successfully:', result);
    // Handle the nested response structure
    return result.role || result;
  }

  async getRole(id: string): Promise<Role> {
    const response = await fetch(buildApiUrl(`/api/roles/${id}`), {
      method: 'GET',
      headers: this.getAuthHeaders()
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to fetch role');
    }

    const result = await response.json();
    console.log('Role fetch response:', result);
    // Handle the nested response structure
    return result.role || result;
  }

  async updateRole(id: string, updates: Partial<UpdateRoleData>): Promise<Role> {
    const response = await fetch(buildApiUrl(`/api/roles/${id}`), {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(updates)
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to update role');
    }

    return response.json();
  }

  async deleteRole(id: string): Promise<void> {
    const response = await fetch(buildApiUrl(`/api/roles/${id}`), {
      method: 'DELETE',
      headers: this.getAuthHeaders()
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to delete role');
    }
  }

  async getRoles(tenantId: string, filters?: RoleFilters): Promise<Role[]> {
    console.log('Fetching roles for tenant:', tenantId);
    const params = new URLSearchParams();
    params.append('tenantId', tenantId);
    
    if (filters?.search) params.append('search', filters.search);
    if (filters?.scope) params.append('scope', filters.scope);
    if (filters?.isDefault !== undefined) params.append('isDefault', filters.isDefault.toString());

    const apiUrl = buildApiUrl(`/api/roles?${params.toString()}`);
    console.log('Fetching roles from:', apiUrl);

    const response = await fetch(apiUrl, {
      method: 'GET',
      headers: this.getAuthHeaders()
    });

    console.log('Roles fetch response status:', response.status);

    if (!response.ok) {
      const error = await response.json();
      console.error('Failed to fetch roles:', error);
      throw new Error(error.message || 'Failed to fetch roles');
    }

    const result = await response.json();
    console.log('Roles fetched successfully:', result);
    // Handle the nested response structure
    return result.roles || result;
  }

  async getAvailableRoles(): Promise<string[]> {
    const response = await fetch(buildApiUrl('/api/roles/available-roles'), {
      method: 'GET',
      headers: this.getAuthHeaders()
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to fetch available roles');
    }

    const data = await response.json();
    return data.roles || [];
  }
}

export const roleService = new RoleService(); 