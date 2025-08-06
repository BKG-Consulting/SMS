import { api } from './authService';

export interface User {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    phone?: string;
    tenantId?: string;
    campusId?: string;
    departmentId?: string;
    roles?: { id: string; name: string }[];
    tenant?: { id: string; name: string };
    department?: { id: string; name: string };
    createdAt?: string;
}

export interface UpdateProfileData {
    firstName?: string;
    lastName?: string;
    phone?: string;
}

export interface ChangePasswordData {
    currentPassword: string;
    newPassword: string;
}

export interface DepartmentHead {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  roles: Array<{
    id: string;
    name: string;
  }>;
  departments: Array<{
    id: string;
    name: string;
    code: string;
  }>;
  displayName: string;
  roleNames: string;
  departmentNames: string;
}

export interface GetDepartmentHeadsResponse {
  departmentHeads: DepartmentHead[];
}

class UserService {
    private baseUrl = '/users';

    async getUsers(): Promise<{ data: { users: User[], pagination: any }, success: boolean }> {
        try {
            const response = await api.get(`${this.baseUrl}/all`);
            return response.data;
        } catch (error) {
            console.error('Error fetching all users:', error);
            throw error;
        }
    }

    async getUsersForTenant(tenantId: string): Promise<{ users: User[] }> {
        try {
            const response = await api.get(`/tenants/${tenantId}/users`);
            return response.data;
        } catch (error) {
            console.error('Error fetching users for tenant:', error);
            throw error;
        }
    }

    async getUsersByRoleAndTenant(roleId: string, tenantId: string): Promise<User[]> {
        try {
            const response = await api.get(`/users-by-role-tenant?roleId=${roleId}&tenantId=${tenantId}`);
            return response.data;
        } catch (error) {
            console.error('Error fetching users by role and tenant:', error);
            throw error;
        }
    }

    // Get all users that should attend planning meetings (AUDITOR, HOD, MR)
    async getMeetingAttendees(tenantId: string): Promise<User[]> {
        try {
            const response = await api.get(`${this.baseUrl}/meeting-attendees?tenantId=${tenantId}`);
            return response.data.users || response.data;
        } catch (error) {
            console.error('Error fetching meeting attendees:', error);
            throw error;
        }
    }

    async updateProfile(userId: string, updateData: UpdateProfileData): Promise<User> {
        try {
            const response = await api.put('/profile', updateData);
            return response.data.data;
        } catch (error) {
            console.error('Error updating profile:', error);
            throw error;
        }
    }

    async updateUser(userId: string, updateData: Partial<User & { isActive?: boolean }>): Promise<User> {
        try {
            const response = await api.put(`${this.baseUrl}/${userId}`, updateData);
            return response.data.data || response.data;
        } catch (error) {
            console.error('Error updating user:', error);
            throw error;
        }
    }

    async changePassword(changeData: ChangePasswordData): Promise<void> {
        try {
            const response = await api.put('/users/change-password',changeData);
            return response.data;
        } catch (error) {
            console.error('Error changing password:', error);
            throw error;
        }
    }

    async setDefaultRole(userId: string, roleId: string, type: 'userRole' | 'userDepartmentRole') {
        try {
            // PATCH /users/:id/default-role
            const response = await api.patch(`/users/users/${userId}/default-role`, { roleId, type });
            return response.data;
        } catch (error) {
            console.error('Error setting default role:', error);
            throw error;
        }
    }

  // Get all department heads (HODs and HOD AUDITORs) for document ownership
  async getDepartmentHeads(): Promise<GetDepartmentHeadsResponse> {
    try {
      const response = await api.get(`${this.baseUrl}/department-heads`);
      return response.data;
    } catch (error) {
      console.error('Error fetching department heads:', error);
      throw error;
    }
  }

  // Get department heads as options for select components
  async getDepartmentHeadOptions(): Promise<Array<{ value: string; label: string; departmentHead: DepartmentHead }>> {
    try {
      const response = await this.getDepartmentHeads();
      return response.departmentHeads.map(head => ({
        value: head.id,
        label: `${head.displayName} (${head.roleNames}) - ${head.departmentNames}`,
        departmentHead: head
      }));
    } catch (error) {
      console.error('Error fetching department head options:', error);
      throw error;
    }
  }
}

export const userService = new UserService(); 