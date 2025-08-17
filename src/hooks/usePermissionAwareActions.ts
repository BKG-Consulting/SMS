import { useAuth } from '@/context/auth-context';
import { executeWithPermission } from '@/utils/permissionUtils';
import { toast } from 'react-hot-toast';

/**
 * Custom hook for permission-aware actions
 * This demonstrates how to use the new backend-first permission approach
 */
export function usePermissionAwareActions() {
  const { accessToken } = useAuth();

  /**
   * Execute an action with permission validation
   * Returns a result object with success/error status
   */
  const executeAction = async <T>(
    permission: string,
    action: () => Promise<T>,
    successMessage?: string,
    errorMessage?: string
  ): Promise<{ success: boolean; data?: T; error?: string }> => {
    const result = await executeWithPermission(permission, action, accessToken || undefined);
    
    if (result.success) {
      if (successMessage) {
        toast.success(successMessage);
      }
    } else {
      if (errorMessage) {
        toast.error(errorMessage);
      } else {
        toast.error(result.error || 'Action failed');
      }
    }
    
    return result;
  };

  /**
   * Create a permission-aware function that can be called directly
   */
  const createAction = <T extends any[], R>(
    permission: string,
    action: (...args: T) => Promise<R>,
    successMessage?: string,
    errorMessage?: string
  ) => {
    return async (...args: T): Promise<{ success: boolean; data?: R; error?: string }> => {
      return executeAction(permission, () => action(...args), successMessage, errorMessage);
    };
  };

  /**
   * Check if user has a specific permission
   */
  const checkPermission = async (permission: string): Promise<boolean> => {
    const { checkPermission: checkPerm } = await import('@/utils/permissionUtils');
    const result = await checkPerm(permission, accessToken || undefined);
    return result.hasPermission;
  };

  return {
    executeAction,
    createAction,
    checkPermission,
  };
}

/**
 * Example usage in a component:
 * 
 * const { executeAction, createAction } = usePermissionAwareActions();
 * 
 * // Method 1: Direct execution
 * const handleCreate = async () => {
 *   const result = await executeAction(
 *     'auditProgram:create',
 *     () => createAuditProgram(data),
 *     'Audit program created successfully!',
 *     'Failed to create audit program'
 *   );
 *   
 *   if (result.success) {
 *     // Handle success
 *   }
 * };
 * 
 * // Method 2: Create reusable action
 * const createAuditProgramAction = createAction(
 *   'auditProgram:create',
 *   createAuditProgram,
 *   'Audit program created successfully!',
 *   'Failed to create audit program'
 * );
 * 
 * const handleCreate = async () => {
 *   const result = await createAuditProgramAction(data);
 *   if (result.success) {
 *     // Handle success
 *   }
 * };
 */ 