import { CreateDepartmentData, UpdateDepartmentData, Department, DepartmentFilters, DepartmentStats } from '../types/department.types';
import { useAuthStore } from '@/store/authStore';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://dualdauth.onrender.com/api';

class DepartmentService {
  private getAuthHeaders(): HeadersInit {
    const token = useAuthStore.getState().accessToken;
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    };
  }

  async createDepartment(departmentData: CreateDepartmentData): Promise<Department> {
    console.log('Creating department with data:', departmentData);
    const response = await fetch(`${API_BASE_URL}/api/departments`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(departmentData),
    });

    if (!response.ok) {
      const error = await response.json();
      console.error('Department creation error:', error);
      throw new Error(error.message || 'Failed to create department');
    }

    const result = await response.json();
    console.log('Department created successfully:', result);
    return result;
  }

  async getDepartments(filters?: DepartmentFilters): Promise<Department[]> {
    const params = new URLSearchParams();
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          params.append(key, value.toString());
        }
      });
    }

    const response = await fetch(`${API_BASE_URL}/api/departments?${params}`, {
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to fetch departments');
    }

    const result = await response.json();
    // Extract departments array from the response
    return result.departments || result;
  }

  async getDepartment(departmentId: string): Promise<Department> {
    const response = await fetch(`${API_BASE_URL}/api/departments/${departmentId}`, {
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to fetch department');
    }

    return response.json();
  }

  async updateDepartment(departmentData: UpdateDepartmentData): Promise<Department> {
    const response = await fetch(`${API_BASE_URL}/api/departments/${departmentData.id}`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(departmentData),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to update department');
    }

    return response.json();
  }

  async deleteDepartment(departmentId: string): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/api/departments/${departmentId}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to delete department');
    }
  }

  async assignHOD(departmentId: string, userId: string, roleId: string): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/api/departments/${departmentId}/hod`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ userId, roleId }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to assign HOD');
    }
  }

  async removeHOD(departmentId: string): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/api/departments/${departmentId}/hod`, {
      method: 'DELETE',
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to remove HOD');
    }
  }

  async getDepartmentStats(): Promise<DepartmentStats> {
    const response = await fetch(`${API_BASE_URL}/api/departments/stats`, {
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to fetch department stats');
    }

    return response.json();
  }

  async getDepartmentUsers(departmentId: string): Promise<any[]> {
    const response = await fetch(`${API_BASE_URL}/api/departments/${departmentId}/users`, {
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to fetch department users');
    }

    return response.json();
  }
}

export const departmentService = new DepartmentService(); 