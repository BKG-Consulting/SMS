import { useCallback } from 'react';
import { useAuthStore } from '@/store/authStore';
import { checkPermission } from '@/utils/permissionUtils';
import { toast } from 'react-hot-toast';

/**
 * Hook for permission-checked actions
 * UI renders normally, but actions are permission-checked on click
 */
export function usePermissionAction() {
  /**
   * Execute an action with permission check
   * @param permission - The permission to check
   * @param action - The action to execute if permission granted
   * @param options - Additional options
   */
  const executeWithPermission = useCallback(async <T>(
    permission: string,
    action: () => Promise<T>,
    options?: {
      successMessage?: string;
      errorMessage?: string;
      permissionDeniedMessage?: string;
    }
  ): Promise<{ success: boolean; data?: T; error?: string }> => {
    try {
      const accessToken = useAuthStore.getState().accessToken;
      const result = await checkPermission(permission, accessToken || undefined);

      if (!result.hasPermission) {
        const message = options?.permissionDeniedMessage || `Permission denied: ${permission}`;
        toast.error(message);
        return { success: false, error: message };
      }

      // Permission granted, execute action
      const data = await action();
      
      if (options?.successMessage) {
        toast.success(options.successMessage);
      }

      return { success: true, data };
    } catch (error) {
      const message = options?.errorMessage || 'An error occurred';
      console.error(`Error executing action with permission ${permission}:`, error);
      toast.error(message);
      return { success: false, error: message };
    }
  }, []);

  /**
   * Create a permission-checked click handler
   * @param permission - The permission to check
   * @param action - The action to execute if permission granted
   * @param options - Additional options
   */
  const createPermissionHandler = useCallback((
    permission: string,
    action: () => Promise<any>,
    options?: {
      successMessage?: string;
      errorMessage?: string;
      permissionDeniedMessage?: string;
    }
  ) => {
    return async () => {
      await executeWithPermission(permission, action, options);
    };
  }, [executeWithPermission]);

  /**
   * Check permission without executing action
   * @param permission - The permission to check
   * @param options - Additional options
   */
  const checkPermissionOnly = useCallback(async (
    permission: string,
    options?: {
      permissionDeniedMessage?: string;
    }
  ): Promise<boolean> => {
    try {
      const accessToken = useAuthStore.getState().accessToken;
      const result = await checkPermission(permission, accessToken || undefined);

      if (!result.hasPermission) {
        const message = options?.permissionDeniedMessage || `Permission denied: ${permission}`;
        toast.error(message);
        return false;
      }

      return true;
    } catch (error) {
      console.error(`Error checking permission ${permission}:`, error);
      toast.error('Error checking permissions');
      return false;
    }
  }, []);

  return {
    executeWithPermission,
    createPermissionHandler,
    checkPermissionOnly
  };
} 