export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  tenantId?: string;
  campusId?: string;
  createdAt: string;
  updatedAt: string;
  verified: boolean;
  userDepartmentRoles: UserDepartmentRole[];
  userRoles: UserRole[];
  departments: Department[];
  roles: Role[];
  effectivePermissions: Permission[];
  defaultRole?: Role;
}

export interface CreateUserData {
  email: string;
  firstName: string;
  lastName: string;
  password?: string;
  departmentId: string;
  roleIds?: string[]; // Role IDs
  defaultRoleId?: string;
  campusId?: string;
}

export interface UpdateUserData {
  id: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  departmentId?: string;
  roleIds?: string[];
  defaultRoleId?: string;
  campusId?: string;
}

export interface UserDepartmentRole {
  id: string;
  userId: string;
  departmentId: string;
  roleId: string;
  isPrimaryDepartment: boolean;
  isPrimaryRole: boolean;
  isDefault: boolean;
  department: Department;
  role: Role;
}

export interface UserRole {
  id: string;
  userId: string;
  roleId: string;
  isDefault: boolean;
  role: Role;
}

export interface Department {
  id: string;
  name: string;
  code?: string;
  tenantId: string;
  hodId?: string;
  hod?: User;
  userCount?: number;
}

export interface Role {
  id: string;
  name: string;
  description?: string;
  roleScope: 'tenant' | 'department' | 'hybrid';
  isDefault: boolean;
  isRemovable: boolean;
  permissions?: Permission[];
}

export interface Permission {
  id: string;
  module: string;
  action: string;
  description?: string;
}

export interface UserFilters {
  search?: string;
  departmentId?: string;
  roleId?: string;
  isActive?: boolean;
  verified?: boolean;
}

export interface UserStats {
  totalUsers: number;
  activeUsers: number;
  verifiedUsers: number;
  usersByDepartment: { departmentId: string; count: number }[];
  usersByRole: { roleId: string; count: number }[];
}

// Special role assignment logic
export interface RoleAssignment {
  userId: string;
  roleId: string;
  isDefault: boolean;
  departmentId?: string; // For department-specific roles
}

export interface HODAssignment {
  userId: string;
  departmentId: string;
  roleId: string; // HOD or HOD_AUDITOR
} 