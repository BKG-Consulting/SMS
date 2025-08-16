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
}

interface PermissionState {
  permissions: Permission[];
  rolePermissions: RolePermission[];
  loading: boolean;
  error: string | null;
  lastFetched: number | null;
  userId: string | null;
  userRoleIds: string[];
  
  // Actions
  setPermissions: (permissions: Permission[]) => void;
  setRolePermissions: (rolePermissions: RolePermission[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setLastFetched: (timestamp: number) => void;
  setUserContext: (userId: string, userRoleIds: string[]) => void;
  clearPermissions: () => void;
  logout: () => void;
  
  // Computed
  hasPermission: (permission: string) => boolean;
  hasAnyPermission: (permissions: string[]) => boolean;
  hasAllPermissions: (permissions: string[]) => boolean;
  getPermissionsForModule: (module: string) => Permission[];
}

export const usePermissionStore = create<PermissionState>()(
  persist(
    (set, get) => ({
      permissions: [],
      rolePermissions: [],
      loading: false,
      error: null,
      lastFetched: null,
      userId: null,
      userRoleIds: [],
      
      setPermissions: (permissions) => set({ permissions }),
      setRolePermissions: (rolePermissions) => set({ rolePermissions }),
      setLoading: (loading) => set({ loading }),
      setError: (error) => set({ error }),
      setLastFetched: (timestamp) => set({ lastFetched: timestamp }),
      setUserContext: (userId, userRoleIds) => set({ userId, userRoleIds }),
      
      clearPermissions: () => set({
        permissions: [],
        rolePermissions: [],
        loading: false,
        error: null,
        lastFetched: null,
        userId: null,
        userRoleIds: []
      }),
      
      logout: () => set({
        permissions: [],
        rolePermissions: [],
        loading: false,
        error: null,
        lastFetched: null,
        userId: null,
        userRoleIds: []
      }),
      
      hasPermission: (permission: string) => {
        const state = get();
        if (state.loading || state.permissions.length === 0) {
          return false;
        }
        return state.permissions.some(p => `${p.module}:${p.action}` === permission);
      },
      
      hasAnyPermission: (permissions: string[]) => {
        const state = get();
        return permissions.some(permission => state.hasPermission(permission));
      },
      
      hasAllPermissions: (permissions: string[]) => {
        const state = get();
        return permissions.every(permission => state.hasPermission(permission));
      },
      
      getPermissionsForModule: (module: string) => {
        const state = get();
        return state.permissions.filter(p => p.module === module);
      }
    }),
    {
      name: "permission-storage",
      storage: createJSONStorage(() => localStorage),
      onRehydrateStorage: () => (state) => {
        if (state) {
          // Validate that the cached permissions are still valid
          const now = Date.now();
          const cacheAge = state.lastFetched ? now - state.lastFetched : Infinity;
          const cacheValid = cacheAge < 5 * 60 * 1000; // 5 minutes
          
          if (!cacheValid) {
            console.log('PermissionStore - Cache expired, clearing permissions');
            state.clearPermissions();
          }
        }
      },
      // Only persist these fields
      partialize: (state) => ({
        permissions: state.permissions,
        rolePermissions: state.rolePermissions,
        lastFetched: state.lastFetched,
        userId: state.userId,
        userRoleIds: state.userRoleIds
      }),
    }
  )
);

// Utility function to check if permissions are valid for current user
export function validatePermissionsForUser(
  storedUserId: string | null,
  storedUserRoleIds: string[],
  currentUserId: string | null,
  currentUserRoleIds: string[]
): boolean {
  if (!storedUserId || !currentUserId) return false;
  if (storedUserId !== currentUserId) return false;
  
  // Check if role IDs match (order doesn't matter)
  const storedSorted = [...storedUserRoleIds].sort();
  const currentSorted = [...currentUserRoleIds].sort();
  
  if (storedSorted.length !== currentSorted.length) return false;
  
  return storedSorted.every((id, index) => id === currentSorted[index]);
} 