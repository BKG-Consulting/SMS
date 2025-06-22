import { api } from './authService';

export interface User {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    tenantId?: string;
    campusId?: string;
    departmentId?: string;
}

class UserService {
    private baseUrl = '/users';

    async getUsers(): Promise<{ users: User[], count: number }> {
        try {
            const response = await api.get(`${this.baseUrl}/all`);
            return response.data;
        } catch (error) {
            console.error('Error fetching all users:', error);
            throw error;
        }
    }
}

export const userService = new UserService(); 