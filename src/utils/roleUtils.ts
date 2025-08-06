import { User } from '@/types/common';

// Predefined role types for type safety
export type PredefinedRoleName = 
  | 'SUPER_ADMIN' 
  | 'SYSTEM_ADMIN' 
  | 'PRINCIPAL' 
  | 'MR' 
  | 'HOD' 
  | 'HOD_AUDITOR' 
  | 'AUDITOR' 
  | 'STAFF';

export type RoleScope = 'tenant' | 'department' | 'hybrid';

// Interface for role checking
export interface RoleCheck {
  hasRole: (roleName: string | string[]) => boolean;
  hasAnyRole: (roleNames: string[]) => boolean;
  hasAllRoles: (roleNames: string[]) => boolean;
  hasPermission: (permission: string) => boolean;
  hasAnyPermission: (permissions: string[]) => boolean;
  hasAllPermissions: (permissions: string[]) => boolean;
  getRoles: () => string[];
  getRoleObjects: () => any[];
  getDefaultRole: () => any | null;
  getPrimaryDepartment: () => any | null;
  isSuperAdmin: () => boolean;
  isSystemAdmin: () => boolean;
  isPrincipal: () => boolean;
  isMR: () => boolean;
  isHOD: () => boolean;
  isHODAuditor: () => boolean;
  isAuditor: () => boolean;
  isStaff: () => boolean;
  getAllPermissions: () => string[];
  debug: () => void;
}

/**
 * Centralized role utility class
 * Handles all role-related operations for a user
 * Supports both predefined and custom roles
 */
export class RoleManager implements RoleCheck {
  private user: any;
  private roles: string[] = [];
  private roleObjects: any[] = [];
  private permissions: Set<string> = new Set();

  constructor(user: any) {
    this.user = user;
    this.extractRoles();
    this.extractPermissions();
  }

  /**
   * Extract all roles from user data structure
   * Handles both userRoles and userDepartmentRoles
   * Supports both predefined and custom roles
   */
  private extractRoles(): void {
    if (!this.user) return;

    const extractedRoles: string[] = [];
    const extractedRoleObjects: any[] = [];

    // Extract from userRoles (tenant-wide roles)
    if (this.user.userRoles && Array.isArray(this.user.userRoles)) {
      this.user.userRoles.forEach((userRole: any) => {
        if (userRole.role && userRole.role.name) {
          const roleName = userRole.role.name.toUpperCase();
          extractedRoles.push(roleName);
          extractedRoleObjects.push(userRole.role);
        }
      });
    }

    // Extract from userDepartmentRoles (department-specific roles)
    if (this.user.userDepartmentRoles && Array.isArray(this.user.userDepartmentRoles)) {
      this.user.userDepartmentRoles.forEach((userDeptRole: any) => {
        if (userDeptRole.role && userDeptRole.role.name) {
          const roleName = userDeptRole.role.name.toUpperCase();
          // Avoid duplicates
          if (!extractedRoles.includes(roleName)) {
            extractedRoles.push(roleName);
            extractedRoleObjects.push(userDeptRole.role);
          }
        }
      });
    }

    // Fallback: check if roles are directly on user object
    if (this.user.roles && Array.isArray(this.user.roles)) {
      this.user.roles.forEach((role: any) => {
        if (typeof role === 'string') {
          const roleName = role.toUpperCase();
          if (!extractedRoles.includes(roleName)) {
            extractedRoles.push(roleName);
          }
        } else if (role && role.name) {
          const roleName = role.name.toUpperCase();
          if (!extractedRoles.includes(roleName)) {
            extractedRoles.push(roleName);
            extractedRoleObjects.push(role);
          }
        }
      });
    }

    this.roles = extractedRoles;
    this.roleObjects = extractedRoleObjects;
  }

  /**
   * Extract permissions from all user roles
   * Aggregates permissions from all assigned roles
   * Permissions are stored as "module:action" format
   */
  private extractPermissions(): void {
    if (!this.user) return;

    const allPermissions = new Set<string>();

    // Extract permissions from role objects
    this.roleObjects.forEach(role => {
      if (role.rolePermissions && Array.isArray(role.rolePermissions)) {
        role.rolePermissions.forEach((rolePerm: any) => {
          if (rolePerm.permission) {
            const permissionKey = `${rolePerm.permission.module}:${rolePerm.permission.action}`;
            allPermissions.add(permissionKey);
          }
        });
      }
    });

    // Also check for permissions directly on user object (fallback)
    if (this.user.permissions && Array.isArray(this.user.permissions)) {
      this.user.permissions.forEach((permission: any) => {
        if (typeof permission === 'string') {
          allPermissions.add(permission);
        } else if (permission && permission.module && permission.action) {
          const permissionKey = `${permission.module}:${permission.action}`;
          allPermissions.add(permissionKey);
        }
      });
    }

    this.permissions = allPermissions;
  }

  /**
   * Check if user has a specific role (supports both predefined and custom roles)
   */
  hasRole(roleName: string | string[]): boolean {
    if (Array.isArray(roleName)) {
      return roleName.some(role => this.roles.includes(role.toUpperCase()));
    }
    return this.roles.includes(roleName.toUpperCase());
  }

  /**
   * Check if user has any of the specified roles
   */
  hasAnyRole(roleNames: string[]): boolean {
    return roleNames.some(role => this.roles.includes(role.toUpperCase()));
  }

  /**
   * Check if user has all of the specified roles
   */
  hasAllRoles(roleNames: string[]): boolean {
    return roleNames.every(role => this.roles.includes(role.toUpperCase()));
  }

  /**
   * Check if user has a specific permission
   */
  hasPermission(permission: string): boolean {
    return this.permissions.has(permission);
  }

  /**
   * Check if user has any of the specified permissions
   */
  hasAnyPermission(permissions: string[]): boolean {
    return permissions.some(permission => this.permissions.has(permission));
  }

  /**
   * Check if user has all of the specified permissions
   */
  hasAllPermissions(permissions: string[]): boolean {
    return permissions.every(permission => this.permissions.has(permission));
  }

  /**
   * Get all role names for the user
   */
  getRoles(): string[] {
    return [...this.roles];
  }

  /**
   * Get all role objects for the user
   */
  getRoleObjects(): any[] {
    return [...this.roleObjects];
  }

  /**
   * Get the default role for the user
   */
  getDefaultRole(): any | null {
    if (!this.user) return null;

    // Check userRoles for default role
    const defaultUserRole = this.user.userRoles?.find((ur: any) => ur.isDefault);
    if (defaultUserRole?.role) {
      return defaultUserRole.role;
    }

    // Check userDepartmentRoles for default role
    const defaultDeptRole = this.user.userDepartmentRoles?.find((udr: any) => udr.isDefault);
    if (defaultDeptRole?.role) {
      return defaultDeptRole.role;
    }

    // Fallback to first role
    return this.roleObjects[0] || null;
  }

  /**
   * Get the primary department for the user
   */
  getPrimaryDepartment(): any | null {
    if (!this.user) return null;

    const primaryDeptRole = this.user.userDepartmentRoles?.find((udr: any) => udr.isPrimaryDepartment);
    return primaryDeptRole?.department || null;
  }

  /**
   * Convenience methods for predefined roles
   */
  isSuperAdmin(): boolean {
    return this.hasRole('SUPER_ADMIN');
  }

  isSystemAdmin(): boolean {
    return this.hasRole('SYSTEM_ADMIN');
  }

  isPrincipal(): boolean {
    return this.hasRole('PRINCIPAL');
  }

  isMR(): boolean {
    return this.hasRole('MR');
  }

  isHOD(): boolean {
    return this.hasRole('HOD');
  }

  isHODAuditor(): boolean {
    return this.hasRole('HOD_AUDITOR');
  }

  isAuditor(): boolean {
    return this.hasRole('AUDITOR');
  }

  isStaff(): boolean {
    return this.hasRole('STAFF');
  }

  /**
   * Get all permissions for the user
   */
  getAllPermissions(): string[] {
    return Array.from(this.permissions);
  }

  /**
   * Debug method to log role information
   */
  debug(): void {
    console.log('RoleManager Debug:', {
      user: this.user?.email,
      roles: this.roles,
      roleObjects: this.roleObjects.map(r => ({ id: r.id, name: r.name, scope: r.roleScope })),
      permissions: this.getAllPermissions(),
      defaultRole: this.getDefaultRole()?.name,
      primaryDepartment: this.getPrimaryDepartment()?.name
    });
  }
}

/**
 * Create a role manager instance for a user
 */
export function createRoleManager(user: any): RoleManager {
  return new RoleManager(user);
}

/**
 * Hook for using role manager in React components
 */
export function useRoleManager(user: any): RoleManager {
  return new RoleManager(user);
}

/**
 * Legacy functions for backward compatibility
 */
export function isSuperAdmin(user: any): boolean {
  return createRoleManager(user).isSuperAdmin();
}

export function isSystemAdmin(user: any): boolean {
  return createRoleManager(user).isSystemAdmin();
}

export function hasRole(user: any, roleName: string | string[]): boolean {
  return createRoleManager(user).hasRole(roleName);
}

export function hasPermission(user: any, permission: string): boolean {
  return createRoleManager(user).hasPermission(permission);
}

/**
 * Legacy hasDefaultRole function for backward compatibility
 * This function checks if the user has a specific role as their default role
 */
export function hasDefaultRole(user: any, roleName: string): boolean {
  const roleManager = createRoleManager(user);
  const defaultRole = roleManager.getDefaultRole();
  
  if (!defaultRole) {
    // If no default role is set, check if user has the role at all
    return roleManager.hasRole(roleName);
  }
  
  return defaultRole.name?.toUpperCase() === roleName.toUpperCase();
}

/**
 * Legacy roleCheck function for backward compatibility
 * This function checks if the user has a specific role
 */
export function roleCheck(user: any, roleName: string): boolean {
  return createRoleManager(user).hasRole(roleName);
}

/**
 * Legacy isHOD function for backward compatibility
 * This function checks if the user is an HOD
 */
export function isHOD(user: any): boolean {
  return createRoleManager(user).isHOD();
}

/**
 * Navigation access control helper
 */
export function canAccessNavigation(user: any, requiredRoles?: string[]): boolean {
  if (!requiredRoles || requiredRoles.length === 0) return true;
  
  const roleManager = createRoleManager(user);
  return roleManager.hasAnyRole(requiredRoles);
}

/**
 * Component access control helper
 */
export function canAccessComponent(user: any, requiredRoles?: string[], requiredPermissions?: string[]): boolean {
  const roleManager = createRoleManager(user);
  
  // Check roles if required
  if (requiredRoles && requiredRoles.length > 0) {
    if (!roleManager.hasAnyRole(requiredRoles)) {
      return false;
    }
  }
  
  // Check permissions if required
  if (requiredPermissions && requiredPermissions.length > 0) {
    if (!roleManager.hasAnyPermission(requiredPermissions)) {
      return false;
    }
  }
  
  return true;
} 