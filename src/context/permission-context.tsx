 "use client";

import React, { createContext, useContext, useEffect, useState, useMemo } from 'react';
import { useAuth } from './auth-context';
import { useAuthStore } from '@/store/authStore';

interface Permission {
  id: string;
  module: string;
  action: string;
  description?: string;
}

interface RolePermission {
  id: string;
  roleId: string;
  permissionId: string;
  permission: Permission;
}

interface PermissionContextType {
  permissions: Permission[];
  rolePermissions: RolePermission[];
  loading: boolean;
  error: string | null;
  hasPermission: (permission: string) => boolean;
  hasAnyPermission: (permissions: string[]) => boolean;
  hasAllPermissions: (permissions: string[]) => boolean;
  hasPermissionForModule: (module: string, action: string) => boolean;
  getPermissionsForModule: (module: string) => Permission[];
  refreshPermissions: () => Promise<void>;
}

const PermissionContext = createContext<PermissionContextType | undefined>(undefined);

export const PermissionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const accessToken = useAuthStore.getState().accessToken;
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [rolePermissions, setRolePermissions] = useState<RolePermission[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Extract role IDs from user data
  const userRoleIds = useMemo(() => {
    if (!user) return [];
    
    const roleIds: string[] = [];
    
    // From userRoles
    if (user.userRoles && Array.isArray(user.userRoles)) {
      user.userRoles.forEach((userRole: any) => {
        if (userRole.roleId) {
          roleIds.push(userRole.roleId);
        }
      });
    }
    
    // From userDepartmentRoles
    if (user.userDepartmentRoles && Array.isArray(user.userDepartmentRoles)) {
      user.userDepartmentRoles.forEach((userDeptRole: any) => {
        if (userDeptRole.roleId) {
          roleIds.push(userDeptRole.roleId);
        }
      });
    }
    
    // Remove duplicates
    const uniqueRoleIds = [...new Set(roleIds)];
    console.log('Permission Context - User Role IDs:', uniqueRoleIds);
    return uniqueRoleIds;
  }, [user]);

  const fetchPermissions = async () => {
    if (!user || userRoleIds.length === 0 || !accessToken) {
      setPermissions([]);
      setRolePermissions([]);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Fetch permissions for all user roles using the correct endpoint
      const response = await fetch('/api/roles/role-permissions/permissions-for-roles', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          roleIds: userRoleIds,
          tenantId: user.tenantId
        })
      });

      console.log('Permission Context - Request payload:', {
        roleIds: userRoleIds,
        tenantId: user.tenantId
      });

      if (!response.ok) {
        throw new Error('Failed to fetch permissions');
      }

      const data = await response.json();
      
      // Extract unique permissions from role permissions
      const uniquePermissions = new Map<string, Permission>();
      const rolePermissionsList: RolePermission[] = [];
      
      // Handle the backend response format
      if (data && data.success) {
        // Backend returns { success: true, permissions: [], rolePermissions: [] }
        if (data.rolePermissions && Array.isArray(data.rolePermissions)) {
          data.rolePermissions.forEach((rolePermission: any) => {
            if (rolePermission.permission) {
              const permissionKey = rolePermission.permission.id;
              uniquePermissions.set(permissionKey, rolePermission.permission);
              rolePermissionsList.push(rolePermission);
            }
          });
        }
        
        // Also add direct permissions if provided
        if (data.permissions && Array.isArray(data.permissions)) {
          data.permissions.forEach((permission: any) => {
            const permissionKey = permission.id;
            uniquePermissions.set(permissionKey, permission);
          });
        }
      } else if (data && Array.isArray(data)) {
        // Fallback: handle direct array format
        data.forEach((rolePermission: any) => {
          if (rolePermission.permission) {
            const permissionKey = rolePermission.permission.id;
            uniquePermissions.set(permissionKey, rolePermission.permission);
            rolePermissionsList.push(rolePermission);
          }
        });
      }
      
      setPermissions(Array.from(uniquePermissions.values()));
      setRolePermissions(rolePermissionsList);
      
      console.log('Permission Context - Fetched permissions:', {
        uniquePermissionsCount: uniquePermissions.size,
        rolePermissionsCount: rolePermissionsList.length,
        permissions: Array.from(uniquePermissions.values()).map(p => `${p.module}:${p.action}`)
      });
    } catch (err) {
      console.error('Error fetching permissions:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch permissions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPermissions();
  }, [userRoleIds, accessToken]);

  const hasPermission = (permission: string): boolean => {
    // Check if the permission string matches any permission in the format "module:action"
    return permissions.some(p => `${p.module}:${p.action}` === permission);
  };

  const hasAnyPermission = (permissions: string[]): boolean => {
    return permissions.some(permission => hasPermission(permission));
  };

  const hasAllPermissions = (permissions: string[]): boolean => {
    return permissions.every(permission => hasPermission(permission));
  };

  const hasPermissionForModule = (module: string, action: string): boolean => {
    return permissions.some(p => p.module === module && p.action === action);
  };

  const getPermissionsForModule = (module: string): Permission[] => {
    return permissions.filter(p => p.module === module);
  };

  const refreshPermissions = async () => {
    await fetchPermissions();
  };

  const value: PermissionContextType = {
    permissions,
    rolePermissions,
    loading,
    error,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    hasPermissionForModule,
    getPermissionsForModule,
    refreshPermissions,
  };

  return (
    <PermissionContext.Provider value={value}>
      {children}
    </PermissionContext.Provider>
  );
};

export const usePermissions = () => {
  const context = useContext(PermissionContext);
  if (context === undefined) {
    throw new Error('usePermissions must be used within a PermissionProvider');
  }
  return context;
};