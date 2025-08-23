// Enhanced permission checking utility that supports both role-based and user-specific permissions

interface PermissionCheck {
  module: string;
  action: string;
}

/**
 * Check if a user has a specific permission
 * This function will check user-specific permissions first, then fall back to role-based permissions
 */
export async function hasPermission(user: any, permission: PermissionCheck, token?: string): Promise<boolean> {
  if (!user || !permission.module || !permission.action) return false;

  try {
    // Check user-specific permissions first (these override role-based permissions)
    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    
    const response = await fetch(`/api/user-permissions/check/${user.userId}/${permission.module}/${permission.action}`, {
      headers
    });

    if (response.ok) {
      const data = await response.json();
      if (data.hasPermission !== undefined) {
        return data.hasPermission;
      }
    }
  } catch (error) {
    console.error('Error checking user-specific permission:', error);
  }

  // Fall back to role-based permission checking
  return hasRolePermission(user, permission);
}

/**
 * Check if a user has a specific permission based on their roles only
 * This is the traditional role-based permission checking
 */
export function hasRolePermission(user: any, permission: PermissionCheck): boolean {
  if (!user || !permission.module || !permission.action) return false;

  // This would need to be implemented based on your role-permission mapping
  // For now, we'll use a simple role-based check
  const userRoles = getUserRoles(user);
  
  console.log('Checking role permission:', {
    user: user.email,
    userRoles,
    permission: `${permission.module}:${permission.action}`
  });
  
  // Define role-permission mappings (this should come from your backend)
  const rolePermissions: Record<string, string[]> = {
    'SUPER_ADMIN': ['*:*'], // All permissions
    'SYSTEM_ADMIN': ['*:*'], // All permissions
    'MR': [
      'auditProgram:create',
      'auditProgram:read',
      'auditProgram:update',
      'auditProgram:delete',
      'audit:create',
      'audit:read',
      'audit:update',
      'audit:delete',
      'audit:assign',
      'audit:submit',
      'audit:review',
      'audit:publish',
      'audit:notify',
      'auditFinding:create',
      'auditFinding:read',
      'auditFinding:update',
      'auditFinding:delete',
      'checklist:create',
      'checklist:read',
      'checklist:update',
      'checklist:delete',
      'checklist:assign',
      'checklist:submit',
      'checklist:review',
      'correctiveAction:create',
      'correctiveAction:read',
      'correctiveAction:update',
      'correctiveAction:delete',
      'correctiveAction:assign',
      'correctiveAction:submit',
      'correctiveAction:review',
      'preventiveAction:create',
      'preventiveAction:read',
      'preventiveAction:update',
      'preventiveAction:delete',
      'preventiveAction:assign',
      'preventiveAction:submit',
      'preventiveAction:review',
      'document:create',
      'document:read',
      'document:update',
      'document:delete',
      'document:assign',
      'document:submit',
      'document:review',
      'document:publish',
      'document:archive',
      'document:hod-approve',
      'notification:create',
      'notification:read',
      'notification:update',
      'notification:delete',
      'notification:assign',
      'notification:submit',
      'dashboard:read',
      'dashboard:export',
      'feedback:create',
      'feedback:read',
      'feedback:update',
      'feedback:delete',
      'feedback:assign',
      'feedback:submit',
      'feedback:review',
      'feedback:respond',
      'user:read',
      'user:assign'
    ],
    'HOD': [
      'auditProgram:create', // HODs can now create audit programs
      'auditProgram:read',
      'auditProgram:update',
      'audit:read',
      'audit:update',
      'audit:assign',
      'auditFinding:read',
      'auditFinding:update',
      'correctiveAction:read',
      'correctiveAction:update',
      'correctiveAction:submit',
      'document:read',
      'document:create',
      'document:update',
      'dashboard:read',
      'feedback:read',
      'feedback:respond'
    ],
    'PRINCIPAL': [
      'auditProgram:read',
      'auditProgram:approve',
      'auditProgram:review',
      'auditProgram:publish',
      'audit:read',
      'audit:approve',
      'audit:review',
      'audit:publish',
      'auditFinding:read',
      'auditFinding:update',
      'checklist:read',
      'checklist:approve',
      'checklist:review',
      'correctiveAction:read',
      'correctiveAction:approve',
      'correctiveAction:review',
      'preventiveAction:read',
      'preventiveAction:approve',
      'preventiveAction:review',
      'document:read',
      'document:approve',
      'document:review',
      'dashboard:read',
      'dashboard:export',
      'feedback:read',
      'feedback:approve',
      'feedback:review',
      'feedback:respond'
    ],
    'AUDITOR': [
      'audit:read',
      'audit:update',
      'audit:submit',
      'finding:create',
      'finding:read',
      'finding:update',
      'finding:delete',
      'finding:submit',
      'checklist:read',
      'checklist:update',
      'checklist:submit',
      'correctiveAction:create',
      'correctiveAction:read',
      'correctiveAction:update',
      'correctiveAction:delete',
      'correctiveAction:submit',
      'preventiveAction:create',
      'preventiveAction:read',
      'preventiveAction:update',
      'preventiveAction:delete',
      'preventiveAction:submit',
      'document:read',
      'document:create',
      'document:update',
      'dashboard:read',
      'feedback:create',
      'feedback:read',
      'feedback:update'
    ],
    'TEAM_LEADER': [
      'audit:read',
      'audit:update',
      'audit:assign',
      'audit:submit',
      'finding:create',
      'finding:read',
      'finding:update',
      'finding:delete',
      'finding:assign',
      'finding:submit',
      'checklist:create',
      'checklist:read',
      'checklist:update',
      'checklist:delete',
      'checklist:assign',
      'checklist:submit',
      'correctiveAction:create',
      'correctiveAction:read',
      'correctiveAction:update',
      'correctiveAction:delete',
      'correctiveAction:assign',
      'correctiveAction:submit',
      'preventiveAction:create',
      'preventiveAction:read',
      'preventiveAction:update',
      'preventiveAction:delete',
      'preventiveAction:assign',
      'preventiveAction:submit',
      'document:read',
      'document:create',
      'document:update',
      'dashboard:read',
      'feedback:create',
      'feedback:read',
      'feedback:update'
    ]
  };

  // Check if any of the user's roles have the required permission
  for (const role of userRoles) {
    const rolePerms = rolePermissions[role];
    if (rolePerms) {
      // Check for wildcard permission
      if (rolePerms.includes('*:*')) {
        console.log(`User has wildcard permission via role: ${role}`);
        return true;
      }
      
      // Check for specific permission
      const permissionString = `${permission.module}:${permission.action}`;
      if (rolePerms.includes(permissionString)) {
        console.log(`User has permission ${permissionString} via role: ${role}`);
        return true;
      }
    }
  }

  console.log(`User does not have permission: ${permission.module}:${permission.action}`);
  return false;
}

/**
 * Get all roles for a user
 */
function getUserRoles(user: any): string[] {
  const roles: string[] = [];

  // Check defaultRole
  if (user.defaultRole?.name) {
    roles.push(user.defaultRole.name.toUpperCase());
  }

  // Check userRoles array
  if (Array.isArray(user.userRoles)) {
    user.userRoles.forEach((r: any) => {
      if (r.name) roles.push(r.name.toUpperCase());
    });
  }

  // Check roles array
  if (Array.isArray(user.roles)) {
    user.roles.forEach((r: any) => {
      if (typeof r === 'string') {
        roles.push(r.toUpperCase());
      } else if (r.name) {
        roles.push(r.name.toUpperCase());
      }
    });
  }

  // Check primaryRole
  if (user.primaryRole?.name) {
    roles.push(user.primaryRole.name.toUpperCase());
  }

  // Check if user is HOD (Head of Department)
  if (Array.isArray(user.headedDepartments) && user.headedDepartments.length > 0) {
    roles.push('HOD');
  }

  // Check userDepartmentRoles for HOD role
  if (Array.isArray(user.userDepartmentRoles)) {
    user.userDepartmentRoles.forEach((udr: any) => {
      if (udr.role?.name) {
        roles.push(udr.role.name.toUpperCase());
      }
    });
  }

  // Remove duplicates
  return [...new Set(roles)];
}

/**
 * Check if a user can create audit programs
 * This is a convenience function that checks the specific permission
 */
export async function canCreateAuditProgram(user: any, token?: string): Promise<boolean> {
  return hasPermission(user, { module: 'auditProgram', action: 'create' }, token);
}

/**
 * Check if a user can read audit programs
 */
export async function canReadAuditProgram(user: any, token?: string): Promise<boolean> {
  return hasPermission(user, { module: 'auditProgram', action: 'read' }, token);
}

/**
 * Check if a user can approve audit programs
 */
export async function canApproveAuditProgram(user: any, token?: string): Promise<boolean> {
  return hasPermission(user, { module: 'auditProgram', action: 'approve' }, token);
} 

/**
 * Check if a user has a specific permission by making a direct API call to the backend
 * This bypasses the complex permission context and checks permissions in real-time
 */
export async function checkPermission(
  permission: string, 
  token?: string
): Promise<{ hasPermission: boolean; error?: string }> {
  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    
    // Make a direct API call to check permission
    const response = await fetch(`/api/permissions/check`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ permission })
    });

    if (response.ok) {
      const data = await response.json();
      return { hasPermission: data.hasPermission || false };
    } else if (response.status === 403) {
      return { hasPermission: false, error: 'Permission denied' };
    } else {
      return { hasPermission: false, error: 'Failed to check permission' };
    }
  } catch (error) {
    console.error('Error checking permission:', error);
    return { hasPermission: false, error: 'Network error' };
  }
}

/**
 * Execute an action with permission validation
 * If permission check fails, it returns an error object
 * If permission check passes, it executes the action
 */
export async function executeWithPermission<T>(
  permission: string,
  action: () => Promise<T>,
  token?: string
): Promise<{ success: boolean; data?: T; error?: string }> {
  const permissionCheck = await checkPermission(permission, token);
  
  if (!permissionCheck.hasPermission) {
    return { 
      success: false, 
      error: permissionCheck.error || 'Permission denied' 
    };
  }
  
  try {
    const result = await action();
    return { success: true, data: result };
  } catch (error) {
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Action failed' 
    };
  }
}

/**
 * Create a permission-aware function wrapper
 * Returns a function that checks permission before executing
 */
export function createPermissionAwareFunction<T extends any[], R>(
  permission: string,
  action: (...args: T) => Promise<R>,
  token?: string
) {
  return async (...args: T): Promise<{ success: boolean; data?: R; error?: string }> => {
    return executeWithPermission(permission, () => action(...args), token);
  };
} 