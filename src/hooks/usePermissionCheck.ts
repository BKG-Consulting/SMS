import { useState, useCallback } from 'react';
import { useAuthStore } from '@/store/authStore';
import { checkPermission } from '@/utils/permissionUtils';

/**
 * Hook for on-demand permission checking
 * This replaces the complex permission context with simple, real-time permission checks
 */
export function usePermissionCheck() {
  const [permissionCache, setPermissionCache] = useState<Record<string, boolean>>({});
  const [loadingPermissions, setLoadingPermissions] = useState<Record<string, boolean>>({});

  /**
   * Check if user has a specific permission (with caching)
   */
  const hasPermission = useCallback(async (permission: string): Promise<boolean> => {
    // Check cache first
    if (permissionCache.hasOwnProperty(permission)) {
      return permissionCache[permission];
    }

    // Check if already loading this permission
    if (loadingPermissions[permission]) {
      // Wait for the existing check to complete
      return new Promise((resolve) => {
        const checkComplete = () => {
          if (permissionCache.hasOwnProperty(permission)) {
            resolve(permissionCache[permission]);
          } else {
            setTimeout(checkComplete, 50);
          }
        };
        checkComplete();
      });
    }

    // Set loading state
    setLoadingPermissions(prev => ({ ...prev, [permission]: true }));

    try {
      const accessToken = useAuthStore.getState().accessToken;
      const result = await checkPermission(permission, accessToken || undefined);
      
      // Cache the result
      setPermissionCache(prev => ({ ...prev, [permission]: result.hasPermission }));
      
      return result.hasPermission;
    } catch (error) {
      console.error(`Error checking permission ${permission}:`, error);
      // Cache false on error
      setPermissionCache(prev => ({ ...prev, [permission]: false }));
      return false;
    } finally {
      setLoadingPermissions(prev => ({ ...prev, [permission]: false }));
    }
  }, [permissionCache, loadingPermissions]);

  /**
   * Check multiple permissions at once
   */
  const hasAnyPermission = useCallback(async (permissions: string[]): Promise<boolean> => {
    for (const permission of permissions) {
      if (await hasPermission(permission)) {
        return true;
      }
    }
    return false;
  }, [hasPermission]);

  /**
   * Check if user has all specified permissions
   */
  const hasAllPermissions = useCallback(async (permissions: string[]): Promise<boolean> => {
    for (const permission of permissions) {
      if (!(await hasPermission(permission))) {
        return false;
      }
    }
    return true;
  }, [hasPermission]);

  /**
   * Clear permission cache (useful when user roles change)
   */
  const clearCache = useCallback(() => {
    setPermissionCache({});
    setLoadingPermissions({});
  }, []);

  /**
   * Get cached permission value (synchronous, returns undefined if not cached)
   */
  const getCachedPermission = useCallback((permission: string): boolean | undefined => {
    return permissionCache[permission];
  }, [permissionCache]);

  /**
   * Check if a permission is currently being loaded
   */
  const isLoadingPermission = useCallback((permission: string): boolean => {
    return loadingPermissions[permission] || false;
  }, [loadingPermissions]);

  return {
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    clearCache,
    getCachedPermission,
    isLoadingPermission,
    permissionCache,
    loadingPermissions
  };
} 