import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { usePermissionStore } from "./permissionStore";

interface AuthState {
  accessToken: string | null;
  user: any | null;
  isAuthenticated: boolean;
  hydrated: boolean;
  setAccessToken: (token: string | null) => void;
  setUser: (user: any | null) => void;
  logout: () => void;
  login: (token: string, user: any) => void;
  setHydrated: (hydrated: boolean) => void;
  reset: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      accessToken: null,
      user: null,
      isAuthenticated: false,
      hydrated: false,
      setAccessToken: (token) => set({ 
        accessToken: token, 
        isAuthenticated: !!token 
      }),
      setUser: (user) => set({ user }),
      logout: () => {
        // Clear auth state first
        set({ 
          accessToken: null, 
          user: null, 
          isAuthenticated: false 
        });
        
        // Clear permissions separately to avoid loops
        try {
          const permissionStore = usePermissionStore.getState();
          permissionStore.logout();
        } catch (error) {
          console.error('Error clearing permissions:', error);
        }
      },
      login: (token, user) => {
        set({ 
          accessToken: token, 
          user, 
          isAuthenticated: true 
        });
      },
      setHydrated: (hydrated) => set({ hydrated }),
      reset: () => {
        const permissionStore = usePermissionStore.getState();
        permissionStore.reset();
        
        set({
          accessToken: null,
          user: null,
          isAuthenticated: false,
          hydrated: false
        });
      }
    }),
    {
      name: "auth-storage",
      storage: createJSONStorage(() => localStorage),
      onRehydrateStorage: () => (state) => {
        if (state) {
          // Ensure proper hydration
          state.setHydrated(true);
        }
      },
      partialize: (state) => ({
        accessToken: state.accessToken,
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);

// Utility to check if a user has a specific role
export function checkUserRole(user: any, roleName: string): boolean {
  if (!user || !user.roles) return false;
  return user.roles.some((role: any) => role.name === roleName);
} 