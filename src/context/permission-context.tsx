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

export const PermissionProvider: React.FC<{ 
  children: React.ReactNode;
  skipOnAuthPages?: boolean;
}> = ({ children, skipOnAuthPages = false }) => {
  const { user } = useAuth();
  const accessToken = useAuthStore.getState().accessToken;
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [rolePermissions, setRolePermissions] = useState<RolePermission[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Extract role IDs from user data
  const userRoleIds = useMemo(() => {
    if (!user) {
      return [];
    }
    
    const roleIds: string[] = [];
    
    console.log('PermissionContext - Extracting role IDs from user:', {
      userRoles: user.userRoles,
      userDepartmentRoles: user.userDepartmentRoles,
      userRolesLength: user.userRoles?.length,
      userDepartmentRolesLength: user.userDepartmentRoles?.length
    });
    
    // From userRoles
    if (user.userRoles && Array.isArray(user.userRoles)) {
      user.userRoles.forEach((userRole: any, index: number) => {
        console.log(`PermissionContext - Processing userRole[${index}]:`, userRole);
        if (userRole.roleId) {
          roleIds.push(userRole.roleId);
          console.log(`PermissionContext - Added roleId: ${userRole.roleId}`);
        } else {
          console.log(`PermissionContext - userRole[${index}] missing roleId:`, userRole);
        }
      });
    }
    
    // From userDepartmentRoles
    if (user.userDepartmentRoles && Array.isArray(user.userDepartmentRoles)) {
      user.userDepartmentRoles.forEach((userDeptRole: any, index: number) => {
        console.log(`PermissionContext - Processing userDepartmentRole[${index}]:`, userDeptRole);
        if (userDeptRole.roleId) {
          roleIds.push(userDeptRole.roleId);
          console.log(`PermissionContext - Added roleId: ${userDeptRole.roleId}`);
        } else {
          console.log(`PermissionContext - userDepartmentRole[${index}] missing roleId:`, userDeptRole);
        }
      });
    }
    
    // Remove duplicates
    const uniqueRoleIds = [...new Set(roleIds)];
    console.log('PermissionContext - Final roleIds:', uniqueRoleIds);
    return uniqueRoleIds;
  }, [user]);

  const fetchPermissions = async () => {
    console.log('PermissionContext - fetchPermissions called', {
      hasUser: !!user,
      userRoleIds: userRoleIds,
      hasAccessToken: !!accessToken,
      userRoles: user?.userRoles,
      userDepartmentRoles: user?.userDepartmentRoles
    });

    // Skip if we're on an auth page or don't have required data
    if (!user || userRoleIds.length === 0 || !accessToken) {
      console.log('PermissionContext - Skipping fetch, missing required data');
      setPermissions([]);
      setRolePermissions([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      console.log('PermissionContext - Making API request with:', {
        roleIds: userRoleIds,
        tenantId: user.tenantId
      });

      // Fetch permissions for all user roles using the correct endpoint
      const requestBody = {
        roleIds: userRoleIds,
        tenantId: user.tenantId
      };
      
      console.log('PermissionContext - Making API request to /api/roles/role-permissions/permissions-for-roles', {
        requestBody,
        accessTokenLength: accessToken?.length
      });
      
      const response = await fetch('/api/roles/role-permissions/permissions-for-roles', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify(requestBody)
      });

      console.log('PermissionContext - API response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('PermissionContext - API error response:', errorText);
        throw new Error(`Failed to fetch permissions: ${response.status} - ${errorText}`);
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
    } catch (err) {
      console.error('Error fetching permissions:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch permissions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Only fetch permissions if we have a valid user and access token
    // Skip on auth pages or when user is not authenticated
    console.log('PermissionContext - useEffect triggered', {
      hasUser: !!user,
      hasAccessToken: !!accessToken,
      userRoleIdsLength: userRoleIds.length,
      userRoleIds: userRoleIds,
      userRoles: user?.userRoles,
      userDepartmentRoles: user?.userDepartmentRoles,
      tenantId: user?.tenantId
    });

    if (user && accessToken && userRoleIds.length > 0) {
      console.log('PermissionContext - Conditions met, calling fetchPermissions');
      fetchPermissions();
    } else {
      console.log('PermissionContext - Conditions not met, clearing permissions', {
        missingUser: !user,
        missingToken: !accessToken,
        noRoleIds: userRoleIds.length === 0
      });
      // Clear permissions when no user or token
      setPermissions([]);
      setRolePermissions([]);
      setLoading(false);
    }
  }, [userRoleIds, accessToken, user]);

  const hasPermission = (permission: string): boolean => {
    // If still loading or there's an error, return false to be safe
    if (loading || error) {
      return false;
    }
    
    // If no user or no permissions loaded, return false
    if (!user || permissions.length === 0) {
      return false;
    }
    
    // Check if the permission string matches any permission in the format "module:action"
    const hasPerm = permissions.some(p => `${p.module}:${p.action}` === permission);
    return hasPerm;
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