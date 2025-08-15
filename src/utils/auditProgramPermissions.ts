import { useAuth } from '@/context/auth-context';

export interface AuditProgramPermission {
  canCreate: boolean;
  canRead: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  canCommit: boolean;
  canApprove: boolean;
  canReject: boolean;
  canViewStats: boolean;
  canViewHistory: boolean;
  isOwner: (programId: string) => boolean;
  canModify: (program: any) => boolean;
  canApproveProgram: (program: any) => boolean;
}

export interface AuditProgram {
  id: string;
  createdById: string;
  status: 'DRAFT' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED';
  title: string;
  objectives: string;
}

/**
 * Hook to get audit program permissions for the current user
 */
export function useAuditProgramPermissions(): AuditProgramPermission {
  const { user } = useAuth();

  // Helper function to check if user has a specific role
  const hasRole = (roleName: string): boolean => {
    if (!user || !user.roles) return false;
    
    return user.roles.some((role: any) => 
      role.name === roleName || 
      role.name?.toUpperCase() === roleName.toUpperCase()
    ) || user.defaultRole?.name === roleName || 
       user.defaultRole?.name?.toUpperCase() === roleName.toUpperCase();
  };

  // Helper function to check if user has admin privileges
  const isAdmin = (): boolean => {
    return hasRole('SYSTEM_ADMIN') || hasRole('SUPER_ADMIN');
  };

  // Helper function to check if user has MR privileges
  const isMR = (): boolean => {
    return hasRole('MR') || hasRole('MANAGEMENT_REPRESENTATIVE');
  };

  // Helper function to check if user has Principal privileges
  const isPrincipal = (): boolean => {
    return hasRole('PRINCIPAL');
  };

  // Helper function to check if user is the owner of a program
  const isOwner = (programId: string): boolean => {
    if (!user || !programId) return false;
    // This would need to be enhanced with actual program data
    // For now, we'll check based on user ID
    return true; // Placeholder - should check against actual program data
  };

  // Helper function to check if user can modify a program
  const canModify = (program: AuditProgram): boolean => {
    if (!user || !program) return false;
    
    // Admins can modify any program
    if (isAdmin()) return true;
    
    // MR can modify programs they created or have special permissions
    if (isMR()) {
      return program.createdById === user.id || program.status === 'DRAFT';
    }
    
    // Users can only modify their own DRAFT programs
    return program.createdById === user.id && program.status === 'DRAFT';
  };

  // Helper function to check if user can approve a program
  const canApproveProgram = (program: AuditProgram): boolean => {
    if (!user || !program) return false;
    
    // Admins can approve any program
    if (isAdmin()) return true;
    
    // Principals can approve programs under review
    if (isPrincipal()) {
      return program.status === 'UNDER_REVIEW';
    }
    
    return false;
  };

  return {
    // Basic CRUD permissions
    canCreate: isAdmin() || isMR(),
    canRead: true, // All authenticated users can read
    canUpdate: isAdmin() || isMR(),
    canDelete: isAdmin() || isMR(),
    
    // Workflow permissions
    canCommit: isAdmin() || isMR(),
    canApprove: isAdmin() || isPrincipal(),
    canReject: isAdmin() || isPrincipal(),
    
    // View permissions
    canViewStats: isAdmin() || isMR() || isPrincipal(),
    canViewHistory: isAdmin() || isMR() || isPrincipal(),
    
    // Helper functions
    isOwner,
    canModify,
    canApproveProgram,
  };
}

/**
 * Utility function to check if user can perform a specific action on an audit program
 */
export function canPerformAction(
  action: 'create' | 'read' | 'update' | 'delete' | 'commit' | 'approve' | 'reject',
  program?: AuditProgram,
  user?: any,
  roles?: any[]
): boolean {
  if (!user) return false;

  const hasRole = (roleName: string): boolean => {
    if (!roles) return false;
    return roles.some(role => 
      role.name === roleName || 
      role.name?.toUpperCase() === roleName.toUpperCase()
    );
  };

  const isAdmin = hasRole('SYSTEM_ADMIN') || hasRole('SUPER_ADMIN');
  const isMR = hasRole('MR') || hasRole('MANAGEMENT_REPRESENTATIVE');
  const isPrincipal = hasRole('PRINCIPAL');

  switch (action) {
    case 'create':
      return isAdmin || isMR;
    
    case 'read':
      return true; // All authenticated users can read
    
    case 'update':
      if (isAdmin) return true;
      if (isMR) return program ? (program.createdById === user.id || program.status === 'DRAFT') : true;
      return program ? (program.createdById === user.id && program.status === 'DRAFT') : false;
    
    case 'delete':
      if (isAdmin) return true;
      if (isMR) return program ? (program.createdById === user.id && program.status === 'DRAFT') : true;
      return program ? (program.createdById === user.id && program.status === 'DRAFT') : false;
    
    case 'commit':
      if (isAdmin) return true;
      if (isMR) return program ? (program.createdById === user.id && program.status === 'DRAFT') : true;
      return program ? (program.createdById === user.id && program.status === 'DRAFT') : false;
    
    case 'approve':
    case 'reject':
      if (isAdmin) return true;
      if (isPrincipal) return program ? program.status === 'UNDER_REVIEW' : true;
      return false;
    
    default:
      return false;
  }
}

/**
 * Utility function to get permission-based UI state
 */
export function getPermissionBasedUIState(
  program: AuditProgram,
  permissions: AuditProgramPermission
) {
  return {
    showCreateButton: permissions.canCreate,
    showEditButton: permissions.canModify(program),
    showDeleteButton: permissions.canDelete && permissions.canModify(program),
    showCommitButton: permissions.canCommit && permissions.canModify(program),
    showApproveButton: permissions.canApproveProgram(program),
    showRejectButton: permissions.canApproveProgram(program),
    showStats: permissions.canViewStats,
    showHistory: permissions.canViewHistory,
    isReadOnly: !permissions.canModify(program),
  };
} 