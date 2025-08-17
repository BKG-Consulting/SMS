import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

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

interface PermissionState {
  // Core state
  permissions: Permission[];
  rolePermissions: RolePermission[];
  loading: boolean;
  error: string | null;
  hydrated: boolean;
  
  // User context for cache validation
  userId: string | null;
  userRoleIds: string[];
  lastFetched: number | null;
  
  // Actions
  setPermissions: (permissions: Permission[]) => void;
  setRolePermissions: (rolePermissions: RolePermission[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setHydrated: (hydrated: boolean) => void;
  setUserContext: (userId: string, userRoleIds: string[]) => void;
  setLastFetched: (timestamp: number) => void;
  
  // Utility actions
  clearPermissions: () => void;
  logout: () => void;
  reset: () => void;
  
  // Computed getters
  hasPermission: (permission: string) => boolean;
  hasAnyPermission: (permissions: string[]) => boolean;
  hasAllPermissions: (permissions: string[]) => boolean;
  getPermissionsForModule: (module: string) => Permission[];
  isReady: () => boolean;
}

export const usePermissionStore = create<PermissionState>()(
  persist(
    (set, get) => ({
      // Initial state
      permissions: [],
      rolePermissions: [],
      loading: false,
      error: null,
      hydrated: false,
      userId: null,
      userRoleIds: [],
      lastFetched: null,
      
      // Actions
      setPermissions: (permissions) => set({ permissions }),
      setRolePermissions: (rolePermissions) => set({ rolePermissions }),
      setLoading: (loading) => set({ loading }),
      setError: (error) => set({ error }),
      setHydrated: (hydrated) => set({ hydrated }),
      setUserContext: (userId, userRoleIds) => set({ userId, userRoleIds }),
      setLastFetched: (timestamp) => set({ lastFetched: timestamp }),
      
      clearPermissions: () => set({
        permissions: [],
        rolePermissions: [],
        loading: false,
        error: null,
        userId: null,
        userRoleIds: [],
        lastFetched: null
      }),
      
      logout: () => set({
        permissions: [],
        rolePermissions: [],
        loading: false,
        error: null,
        userId: null,
        userRoleIds: [],
        lastFetched: null
      }),
      
      reset: () => set({
        permissions: [],
        rolePermissions: [],
        loading: false,
        error: null,
        hydrated: false,
        userId: null,
        userRoleIds: [],
        lastFetched: null
      }),
      
      // Computed getters
      hasPermission: (permission) => {
        const state = get();
        if (!state.hydrated || state.loading || state.permissions.length === 0) {
          return false;
        }
        return state.permissions.some(p => `${p.module}:${p.action}` === permission);
      },
      
      hasAnyPermission: (permissions) => {
        const state = get();
        if (!state.hydrated || state.loading || state.permissions.length === 0) {
          return false;
        }
        return permissions.some(permission => 
          state.permissions.some(p => `${p.module}:${p.action}` === permission)
        );
      },
      
      hasAllPermissions: (permissions) => {
        const state = get();
        if (!state.hydrated || state.loading || state.permissions.length === 0) {
          return false;
        }
        return permissions.every(permission => 
          state.permissions.some(p => `${p.module}:${p.action}` === permission)
        );
      },
      
      getPermissionsForModule: (module) => {
        const state = get();
        return state.permissions.filter(p => p.module === module);
      },
      
      isReady: () => {
        const state = get();
        return state.hydrated && !state.loading && state.permissions.length > 0;
      }
    }),
    {
      name: "permission-storage",
      storage: createJSONStorage(() => localStorage),
      onRehydrateStorage: () => (state) => {
        if (state) {
          // Ensure proper hydration
          state.setHydrated(true);
        }
      },
      partialize: (state) => ({
        permissions: state.permissions,
        rolePermissions: state.rolePermissions,
        userId: state.userId,
        userRoleIds: state.userRoleIds,
        lastFetched: state.lastFetched,
      }),
    }
  )
);

// Utility functions
export function validateUserContext(
  storedUserId: string | null,
  storedUserRoleIds: string[],
  currentUserId: string | null,
  currentUserRoleIds: string[]
): boolean {
  if (!storedUserId || !currentUserId) return false;
  if (storedUserId !== currentUserId) return false;
  
  const storedSorted = [...storedUserRoleIds].sort();
  const currentSorted = [...currentUserRoleIds].sort();
  
  if (storedSorted.length !== currentSorted.length) return false;
  return storedSorted.every((id, index) => id === currentSorted[index]);
}

// Hook for easy permission checking
export function usePermission(permission: string): boolean {
  const hasPermission = usePermissionStore(state => state.hasPermission);
  return hasPermission(permission);
}

// Hook for multiple permission checking
export function usePermissions(permissions: string[]): boolean {
  const hasAnyPermission = usePermissionStore(state => state.hasAnyPermission);
  return hasAnyPermission(permissions);
} 