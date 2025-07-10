import { create } from "zustand";
import { persist } from "zustand/middleware";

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
    (set) => ({
      accessToken: null,
      user: null,
      isAuthenticated: false,
      hydrated: false,
      setAccessToken: (token) => set({ accessToken: token, isAuthenticated: !!token }),
      setUser: (user) => set({ user }),
      logout: () => set({ accessToken: null, user: null, isAuthenticated: false }),
      login: (token, user) => set({ accessToken: token, user, isAuthenticated: true }),
      setHydrated: (hydrated) => set({ hydrated }),
    }),
    {
      name: "auth-storage",
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.setHydrated(true);
        }
      },
    }
  )
);

// Utility to check if a user has a specific role
export function checkUserRole(user: any, roleName: string): boolean {
  if (!user || !user.roles) return false;
  return user.roles.some((role: any) => role.name === roleName);
} 