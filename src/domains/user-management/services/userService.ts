import { CreateUserData, UpdateUserData, User, UserFilters, UserStats } from '../types/user.types';
import { useAuthStore } from '@/store/authStore';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'https://dualdauth.onrender.com/api';

class UserService {
  private getAuthHeaders(): HeadersInit {
    const token = useAuthStore.getState().accessToken;
    console.log('UserService - Auth token present:', !!token);
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    };
  }

  async createUser(userData: CreateUserData): Promise<User> {
    const response = await fetch(`${API_BASE_URL}/users/users`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(userData),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to create user');
    }

    return response.json();
  }

  async getUsers(filters?: UserFilters): Promise<User[]> {
    const params = new URLSearchParams();
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          params.append(key, value.toString());
        }
      });
    }

    const response = await fetch(`${API_BASE_URL}/users/tenant-users?${params}`, {
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to fetch users');
    }

    const result = await response.json();
    return result.users || result; // Return users array or fallback to result
  }

  async getUser(userId: string): Promise<User> {
    const response = await fetch(`${API_BASE_URL}/users/users/${userId}`, {
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to fetch user');
    }

    return response.json();
  }

  async updateUser(userData: UpdateUserData): Promise<User> {
    const response = await fetch(`${API_BASE_URL}/users/users/${userData.id}`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(userData),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to update user');
    }

    return response.json();
  }

  async updateUserComprehensive(userId: string, updateData: {
    basicInfo?: Partial<UpdateUserData>;
    roleUpdates?: {
      addRoles?: Array<{ roleId: string; isDefault?: boolean }>;
      removeRoles?: string[];
      setDefaultRole?: string;
    };
    departmentUpdates?: {
      addDepartments?: Array<{ departmentId: string; roleId: string; isPrimary?: boolean; isDefault?: boolean }>;
      removeDepartments?: string[];
      setPrimaryDepartment?: string;
    };
  }): Promise<User> {
    console.log('UserService - updateUserComprehensive called with:', {
      userId,
      updateData,
      url: `${API_BASE_URL}/users/users/${userId}/comprehensive-update`
    });

    const response = await fetch(`${API_BASE_URL}/users/users/${userId}/comprehensive-update`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(updateData),
    });

    console.log('UserService - API response status:', response.status);

    if (!response.ok) {
      const error = await response.json();
      console.error('UserService - API error:', error);
      throw new Error(error.message || 'Failed to update user comprehensively');
    }

    const result = await response.json();
    console.log('UserService - API success response:', result);
    return result;
  }

  async deleteUser(userId: string): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/users/${userId}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to delete user');
    }
  }

  async assignRoleToUser(userId: string, roleId: string, isDefault: boolean = false): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/users/${userId}/roles`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ roleId, isDefault }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to assign role to user');
    }
  }

  async removeRoleFromUser(userId: string, roleId: string): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/users/${userId}/roles/${roleId}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to remove role from user');
    }
  }

  async setDefaultRole(userId: string, roleId: string): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/users/${userId}/default-role`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ roleId }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to set default role');
    }
  }

  async getUserStats(): Promise<UserStats> {
    // TODO: Implement user stats endpoint in backend
    // For now, return empty stats
    return {
      totalUsers: 0,
      activeUsers: 0,
      verifiedUsers: 0,
      usersByDepartment: [],
      usersByRole: []
    };
  }

  async getUsersByDepartment(departmentId: string): Promise<User[]> {
    const response = await fetch(`${API_BASE_URL}/departments/${departmentId}/users`, {
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to fetch department users');
    }

    return response.json();
  }

  async getUsersByRole(roleId: string): Promise<User[]> {
    const response = await fetch(`${API_BASE_URL}/roles/${roleId}/users`, {
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to fetch role users');
    }

    return response.json();
  }
}

export const userService = new UserService(); 