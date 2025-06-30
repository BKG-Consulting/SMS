// Re-export all modular store functionality for easy imports
// This provides a single import point for the modular approach

// Base store
export { useInstitutionBaseStore } from './institutionBaseStore';

// Data fetching
export { useInstitutionDataActions } from './institutionDataStore';

// UI management
export { useInstitutionUIActions } from './institutionUIStore';

// CRUD actions
export { useUserActions } from './userStore';
export { useDepartmentActions } from './departmentStore';
export { useRoleActions } from './roleStore';

// Individual selectors from specific stores (for backward compatibility)
export { useUsers as useUsersFromStore, useActiveUsers as useActiveUsersFromStore } from './userStore';
export { useDepartments as useDepartmentsFromStore, useActiveDepartments as useActiveDepartmentsFromStore } from './departmentStore';
export { useRoles as useRolesFromStore, useActiveRoles as useActiveRolesFromStore, useSystemRoles as useSystemRolesFromStore, useCustomRoles as useCustomRolesFromStore } from './roleStore'; 