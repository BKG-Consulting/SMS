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
        // Clear permissions when logging out
        const permissionStore = usePermissionStore.getState();
        permissionStore.logout();
        
        set({ 
          accessToken: null, 
          user: null, 
          isAuthenticated: false 
        });
      },
      login: (token, user) => set({ 
        accessToken: token, 
        user, 
        isAuthenticated: true 
      }),
      setHydrated: (hydrated) => set({ hydrated }),
    }),
    {
      name: "auth-storage",
      storage: createJSONStorage(() => localStorage),
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.setHydrated(true);
        }
      },
      // Only persist these fields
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