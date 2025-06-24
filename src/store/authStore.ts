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
    }),
    {
      name: "auth-storage",
      onRehydrateStorage: () => (state) => {
        if (state) state.hydrated = true;
      },
    }
  )
); 