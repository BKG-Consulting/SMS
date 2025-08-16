"use client";

import React, { createContext, useContext, useEffect, useMemo } from 'react';
import { useAuth } from './auth-context';
import { useAuthStore } from '@/store/authStore';
import { usePermissionStore, validatePermissionsForUser } from '@/store/permissionStore';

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
  
  // Use Zustand store for permissions
  const {
    permissions,
    rolePermissions,
    loading,
    error,
    userId: storedUserId,
    userRoleIds: storedUserRoleIds,
    setPermissions,
    setRolePermissions,
    setLoading,
    setError,
    setLastFetched,
    setUserContext,
    clearPermissions,
    hasPermission: storeHasPermission,
    hasAnyPermission: storeHasAnyPermission,
    hasAllPermissions: storeHasAllPermissions,
    getPermissionsForModule: storeGetPermissionsForModule
  } = usePermissionStore();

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
    
    // From userRoles - extract roleId from the userRole object
    if (user.userRoles && Array.isArray(user.userRoles)) {
      user.userRoles.forEach((userRole: any, index: number) => {
        console.log(`PermissionContext - Processing userRole[${index}]:`, userRole);
        if (userRole.roleId) {
          roleIds.push(userRole.roleId);
          console.log(`PermissionContext - Added userRole.roleId: ${userRole.roleId} (${userRole.role?.name})`);
        } else {
          console.log(`PermissionContext - userRole[${index}] missing roleId:`, userRole);
        }
      });
    }
    
    // From userDepartmentRoles - extract roleId from the userDepartmentRole object
    if (user.userDepartmentRoles && Array.isArray(user.userDepartmentRoles)) {
      user.userDepartmentRoles.forEach((userDeptRole: any, index: number) => {
        console.log(`PermissionContext - Processing userDepartmentRole[${index}]:`, userDeptRole);
        if (userDeptRole.roleId) {
          roleIds.push(userDeptRole.roleId);
          console.log(`PermissionContext - Added userDepartmentRole.roleId: ${userDeptRole.roleId} (${userDeptRole.role?.name})`);
        } else {
          console.log(`PermissionContext - userDepartmentRole[${index}] missing roleId:`, userDeptRole);
        }
      });
    }
    
    // Remove duplicates
    const uniqueRoleIds = [...new Set(roleIds)];
    console.log('PermissionContext - Final roleIds:', uniqueRoleIds);
    
    // Log the roles for debugging
    const roles = uniqueRoleIds.map(roleId => {
      const userRole = user.userRoles?.find((ur: any) => ur.roleId === roleId);
      const userDeptRole = user.userDepartmentRoles?.find((udr: any) => udr.roleId === roleId);
      return {
        roleId,
        name: userRole?.role?.name || userDeptRole?.role?.name,
        scope: (userRole?.role as any)?.roleScope || (userDeptRole?.role as any)?.roleScope
      };
    });
    
    console.log('PermissionContext - Extracted roles:', roles);
    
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
      
      const permissionsArray = Array.from(uniquePermissions.values());
      setPermissions(permissionsArray);
      setRolePermissions(rolePermissionsList);
      setLastFetched(Date.now());
      setUserContext(user.id, userRoleIds);
      
      console.log('PermissionContext - Permissions fetched and stored successfully');
      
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
      tenantId: user?.tenantId,
      storedUserId,
      storedUserRoleIds
    });

    if (user && accessToken && userRoleIds.length > 0) {
      // Check if we have valid cached permissions for this user
      const permissionsValid = validatePermissionsForUser(
        storedUserId,
        storedUserRoleIds,
        user.id,
        userRoleIds
      );
      
      if (permissionsValid && permissions.length > 0) {
        console.log('PermissionContext - Using cached permissions for user');
        return;
      }
      
      console.log('PermissionContext - Conditions met, calling fetchPermissions');
      fetchPermissions();
    } else {
      console.log('PermissionContext - Conditions not met, clearing permissions', {
        missingUser: !user,
        missingToken: !accessToken,
        noRoleIds: userRoleIds.length === 0
      });
      // Clear permissions when no user or token
      clearPermissions();
    }
  }, [userRoleIds, accessToken, user]);

  // Cleanup effect when user changes
  useEffect(() => {
    if (user && storedUserId && user.id !== storedUserId) {
      console.log('PermissionContext - User changed, clearing old permissions');
      clearPermissions();
    }
  }, [user?.id, storedUserId]);

  // Enhanced hasPermission function with better debugging
  const hasPermission = (permission: string): boolean => {
    // If still loading, return false to be safe
    if (loading) {
      console.log(`PermissionContext - hasPermission(${permission}): Still loading, returning false`);
      return false;
    }
    
    // If there's an error, log it but still try to check permissions
    if (error) {
      console.warn(`PermissionContext - hasPermission(${permission}): Error state, but checking permissions anyway:`, error);
    }
    
    // If no user or no permissions loaded, return false
    if (!user) {
      console.log(`PermissionContext - hasPermission(${permission}): No user, returning false`);
      return false;
    }
    
    if (permissions.length === 0) {
      console.log(`PermissionContext - hasPermission(${permission}): No permissions loaded (${permissions.length}), returning false`);
      return false;
    }
    
    // Use the store's hasPermission function
    const hasPerm = storeHasPermission(permission);
    
    console.log(`PermissionContext - hasPermission(${permission}): ${hasPerm ? 'GRANTED' : 'DENIED'}`, {
      totalPermissions: permissions.length,
      availablePermissions: permissions.map(p => `${p.module}:${p.action}`),
      userRoleIds: userRoleIds,
      userRoles: user.userRoles?.map((r: any) => r.name || r.role?.name),
      userDepartmentRoles: user.userDepartmentRoles?.map((r: any) => r.name || r.role?.name)
    });
    
    return hasPerm;
  };

  const hasAnyPermission = (permissions: string[]): boolean => {
    return storeHasAnyPermission(permissions);
  };

  const hasAllPermissions = (permissions: string[]): boolean => {
    return storeHasAllPermissions(permissions);
  };

  const hasPermissionForModule = (module: string, action: string): boolean => {
    return permissions.some(p => p.module === module && p.action === action);
  };

  const getPermissionsForModule = (module: string): Permission[] => {
    return storeGetPermissionsForModule(module);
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