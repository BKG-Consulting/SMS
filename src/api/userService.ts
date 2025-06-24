import { api } from './authService';

export interface User {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    tenantId?: string;
    campusId?: string;
    departmentId?: string;
    roles?: { id: string; name: string }[];
    tenant?: { id: string; name: string };
    department?: { id: string; name: string };
    createdAt?: string;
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

    async getUsersByRoleAndTenant(roleId: string, tenantId: string): Promise<User[]> {
        try {
            const response = await api.get(`/users-by-role-tenant?roleId=${roleId}&tenantId=${tenantId}`);
            return response.data;
        } catch (error) {
            console.error('Error fetching users by role and tenant:', error);
            throw error;
        }
    }
}

export const userService = new UserService(); 