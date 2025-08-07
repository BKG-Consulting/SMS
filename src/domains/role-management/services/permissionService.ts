import { buildApiUrl } from '@/config/api';
import { Permission, PermissionCategory, PermissionUpdate, RolePermission } from '../types/role.types';
import { useAuthStore } from '@/store/authStore';

class PermissionService {
  private getAuthHeaders(): HeadersInit {
    const token = useAuthStore.getState().accessToken;
    return {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    };
  }

  async getPermissions(): Promise<Permission[]> {
    const response = await fetch(buildApiUrl('/api/permissions'), {
      method: 'GET',
      headers: this.getAuthHeaders()
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to fetch permissions');
    }

    const data = await response.json();
    return data.permissions || [];
  }

  async getRolePermissions(roleId: string): Promise<RolePermission[]> {
    const response = await fetch(buildApiUrl(`/api/roles/${roleId}/permissions`), {
      method: 'GET',
      headers: this.getAuthHeaders()
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to fetch role permissions');
    }

    const data = await response.json();
    return data.rolePermissions || data || [];
  }

  async updateRolePermissions(
    roleId: string, 
    permissions: PermissionUpdate[]
  ): Promise<void> {
    console.log('Updating role permissions:', {
      roleId,
      permissionsCount: permissions.length,
      permissions: permissions
    });

    const response = await fetch(buildApiUrl(`/api/roles/${roleId}/permissions`), {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ permissions })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to update role permissions');
    }

    const result = await response.json();
    console.log('Role permissions update response:', result);
  }

  async getPermissionCategories(): Promise<PermissionCategory[]> {
    const response = await fetch(buildApiUrl('/api/permissions/categories/list'), {
      method: 'GET',
      headers: this.getAuthHeaders()
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to fetch permission categories');
    }

    const data = await response.json();
    return data.categories || [];
  }

  async assignPermissionsToRole(
    roleId: string, 
    permissionIds: string[]
  ): Promise<void> {
    const response = await fetch(buildApiUrl(`/api/roles/${roleId}/permissions/assign`), {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ permissionIds })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to assign permissions to role');
    }
  }

  async removePermissionsFromRole(
    roleId: string, 
    permissionIds: string[]
  ): Promise<void> {
    const response = await fetch(buildApiUrl(`/api/roles/${roleId}/permissions/remove`), {
      method: 'DELETE',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ permissionIds })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to remove permissions from role');
    }
  }
}

export const permissionService = new PermissionService(); 