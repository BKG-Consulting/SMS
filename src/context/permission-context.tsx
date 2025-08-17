"use client";

import React, { createContext, useContext, useEffect, useMemo, useCallback, useRef } from 'react';
import { useAuth } from './auth-context';
import { useAuthStore } from '@/store/authStore';
import { usePermissionStore, validateUserContext } from '@/store/permissionStore';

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
  role?: {
    id: string;
    name: string;
    roleScope: string;
  };
}

interface PermissionContextType {
  permissions: Permission[];
  rolePermissions: RolePermission[];
  loading: boolean;
  error: string | null;
  hydrated: boolean;
  hasPermission: (permission: string) => boolean;
  hasAnyPermission: (permissions: string[]) => boolean;
  hasAllPermissions: (permissions: string[]) => boolean;
  hasPermissionForModule: (module: string, action: string) => boolean;
  getPermissionsForModule: (module: string) => Permission[];
  refreshPermissions: () => Promise<void>;
  isReady: () => boolean;
}

const PermissionContext = createContext<PermissionContextType | undefined>(undefined);

export const PermissionProvider: React.FC<{ 
  children: React.ReactNode;
}> = ({ children }) => {
  const { user } = useAuth();
  const accessToken = useAuthStore.getState().accessToken;
  const hasInitializedRef = useRef(false);
  const lastUserIdRef = useRef<string | null>(null);
  
  // Use Zustand store
  const {
    permissions,
    rolePermissions,
    loading,
    error,
    hydrated,
    userId: storedUserId,
    userRoleIds: storedUserRoleIds,
    setPermissions,
    setRolePermissions,
    setLoading,
    setError,
    setHydrated,
    setUserContext,
    setLastFetched,
    clearPermissions,
    hasPermission: storeHasPermission,
    hasAnyPermission: storeHasAnyPermission,
    hasAllPermissions: storeHasAllPermissions,
    getPermissionsForModule: storeGetPermissionsForModule,
    isReady: storeIsReady
  } = usePermissionStore();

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
    
    const uniqueRoleIds = [...new Set(roleIds)];
    return uniqueRoleIds;
  }, [user]);

  // Fetch permissions from API
  const fetchPermissions = useCallback(async () => {
    if (!user || !accessToken || userRoleIds.length === 0) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const requestBody = {
        roleIds: userRoleIds,
        tenantId: user.tenantId
      };
      
      const response = await fetch('/api/roles/role-permissions/user-permissions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify(requestBody)
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to fetch permissions: ${response.status} - ${errorText}`);
      }

      const data = await response.json();
      
      if (data.success) {
        // Extract unique permissions from role permissions
        const uniquePermissions = new Map<string, Permission>();
        const rolePermissionsList: RolePermission[] = [];
        
        if (data.rolePermissions && Array.isArray(data.rolePermissions)) {
          data.rolePermissions.forEach((rolePermission: any) => {
            if (rolePermission.permission) {
              const permissionKey = rolePermission.permission.id;
              uniquePermissions.set(permissionKey, rolePermission.permission);
              rolePermissionsList.push(rolePermission);
            }
          });
        }
        
        if (data.permissions && Array.isArray(data.permissions)) {
          data.permissions.forEach((permission: any) => {
            const permissionKey = permission.id;
            uniquePermissions.set(permissionKey, permission);
          });
        }
        
        const permissionsArray = Array.from(uniquePermissions.values());
        
        setPermissions(permissionsArray);
        setRolePermissions(rolePermissionsList);
        setLastFetched(Date.now());
        setUserContext(user.id, userRoleIds);
        setHydrated(true);
      } else {
        throw new Error('API returned unsuccessful response');
      }
      
    } catch (err) {
      console.error('Error fetching permissions:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch permissions');
    } finally {
      setLoading(false);
    }
  }, [user?.id, user?.tenantId, accessToken, userRoleIds, setPermissions, setRolePermissions, setLoading, setError, setLastFetched, setUserContext, setHydrated]);

  // Main effect - Simplified and more reliable
  useEffect(() => {
    // Skip if no user or token
    if (!user || !accessToken) {
      // Clear permissions if we had them before
      if (permissions.length > 0 || storedUserId) {
        clearPermissions();
        hasInitializedRef.current = false;
        lastUserIdRef.current = null;
      }
      return;
    }

    // Skip if user hasn't changed and we already have permissions
    if (lastUserIdRef.current === user.id && permissions.length > 0 && hydrated) {
      return;
    }

    // Check if we have valid cached permissions for this user
    const userContextValid = validateUserContext(
      storedUserId,
      storedUserRoleIds,
      user.id,
      userRoleIds
    );

    // If we have valid cached permissions, use them
    if (userContextValid && permissions.length > 0 && hydrated) {
      lastUserIdRef.current = user.id;
      return;
    }

    // Fetch fresh permissions only once per user
    if (!hasInitializedRef.current || lastUserIdRef.current !== user.id) {
      hasInitializedRef.current = true;
      lastUserIdRef.current = user.id;
      fetchPermissions();
    }
  }, [user?.id, accessToken, userRoleIds.length, hydrated, permissions.length, storedUserId, storedUserRoleIds, clearPermissions, fetchPermissions]);

  // Permission checking functions
  const hasPermission = useCallback((permission: string): boolean => {
    if (!hydrated || loading || permissions.length === 0) {
      return false;
    }
    
    return storeHasPermission(permission);
  }, [hydrated, loading, permissions.length, storeHasPermission]);

  const hasAnyPermission = useCallback((permissions: string[]): boolean => {
    return storeHasAnyPermission(permissions);
  }, [storeHasAnyPermission]);

  const hasAllPermissions = useCallback((permissions: string[]): boolean => {
    return storeHasAllPermissions(permissions);
  }, [storeHasAllPermissions]);

  const hasPermissionForModule = useCallback((module: string, action: string): boolean => {
    return permissions.some(p => p.module === module && p.action === action);
  }, [permissions]);

  const getPermissionsForModule = useCallback((module: string): Permission[] => {
    return storeGetPermissionsForModule(module);
  }, [storeGetPermissionsForModule]);

  const refreshPermissions = useCallback(async () => {
    await fetchPermissions();
  }, [fetchPermissions]);

  const isReady = useCallback(() => {
    return storeIsReady();
  }, [storeIsReady]);

  const value: PermissionContextType = {
    permissions,
    rolePermissions,
    loading,
    error,
    hydrated,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    hasPermissionForModule,
    getPermissionsForModule,
    refreshPermissions,
    isReady,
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