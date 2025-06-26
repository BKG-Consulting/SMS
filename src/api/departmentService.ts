import { api } from './authService';

export interface Department {
  id: string;
  name: string;
  code?: string;
  tenantId: string;
  campusId?: string;
  hodId?: string;
  createdAt: string;
  updatedAt: string;
  hod?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  campus?: {
    id: string;
    name: string;
  };
}

export interface GetDepartmentsResponse {
  message: string;
  departments: Department[];
  count: number;
}

class DepartmentService {
  private baseUrl = '/departments';

  // Get all departments for current tenant
  async getDepartments(): Promise<GetDepartmentsResponse> {
    try {
      const response = await api.get(this.baseUrl);
      return response.data;
    } catch (error) {
      console.error('Error fetching departments:', error);
      throw error;
    }
  }

  // Get departments as options for select components
  async getDepartmentOptions(): Promise<Array<{ value: string; label: string }>> {
    try {
      const response = await this.getDepartments();
      return response.departments.map(dept => ({
        value: dept.id,
        label: dept.name
      }));
    } catch (error) {
      console.error('Error fetching department options:', error);
      throw error;
    }
  }

  // Get departments with additional info for audit scope
  async getDepartmentsForAuditScope(): Promise<Array<{ 
    value: string; 
    label: string; 
    department: Department;
  }>> {
    try {
      const response = await this.getDepartments();
      return response.departments.map(dept => ({
        value: dept.id,
        label: dept.name,
        department: dept
      }));
    } catch (error) {
      console.error('Error fetching departments for audit scope:', error);
      throw error;
    }
  }

  // Set HOD for a department
  async setDepartmentHOD(departmentId: string, hodId: string, token: string) {
    try {
      const response = await api.patch(
        `${this.baseUrl}/${departmentId}/hod`,
        { hodId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      return response.data;
    } catch (error) {
      console.error('Error setting department HOD:', error);
      throw error;
    }
  }
}

export const departmentService = new DepartmentService(); 