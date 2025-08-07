export interface Role {
  id: string;
  name: string;
  description?: string;
  tenantId?: string;
  roleScope: 'tenant' | 'department' | 'hybrid';
  createdAt: string;
  updatedAt: string;
  defaultContext: string;
  isDefault: boolean;
  isRemovable: boolean;
  loginDestination: string;
  permissions?: RolePermission[];
}

export interface CreateRoleData {
  name: string;
  description?: string;
  tenantId?: string;
  roleScope: 'tenant' | 'department' | 'hybrid';
  defaultContext?: string;
  isDefault?: boolean;
  isRemovable?: boolean;
  loginDestination?: string;
}

export interface UpdateRoleData extends Partial<CreateRoleData> {
  id: string;
}

export interface RolePermission {
  id: string;
  roleId: string;
  permissionId: string;
  allowed: boolean;
  permission: Permission;
}

export interface Permission {
  id: string;
  module: string;
  action: string;
  description?: string;
}

export interface PermissionCategory {
  id: string;
  name: string;
  description: string;
  permissions: Permission[];
  count?: number;
  icon?: React.ReactNode;
}

export interface PermissionUpdate {
  permissionId: string;
  allowed: boolean;
}

export interface RoleFilters {
  search?: string;
  scope?: 'tenant' | 'department' | 'hybrid';
  isDefault?: boolean;
} 