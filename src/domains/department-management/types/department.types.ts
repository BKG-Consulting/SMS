export interface Department {
  id: string;
  name: string;
  code?: string;
  description?: string;
  tenantId: string;
  hodId?: string;
  hod?: User;
  userCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateDepartmentData {
  name: string;
  code?: string;
  description?: string;
  hodId?: string;
}

export interface UpdateDepartmentData {
  id: string;
  name?: string;
  code?: string;
  description?: string;
  hodId?: string;
}

export interface DepartmentFilters {
  search?: string;
  hasHOD?: boolean;
}

export interface DepartmentStats {
  totalDepartments: number;
  departmentsWithHOD: number;
  departmentsWithoutHOD: number;
  averageUsersPerDepartment: number;
}

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  verified: boolean;
}

export interface HODAssignment {
  departmentId: string;
  userId: string;
  roleId: string; // HOD or HOD_AUDITOR
} 