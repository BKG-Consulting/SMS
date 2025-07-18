import { create } from 'zustand';

interface UsersStore {
  users: any[];
  loading: boolean;
  error: string | null;
  setUsers: (users: any[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearUsers: () => void;
}

export const useUsersStore = create<UsersStore>((set) => ({
  users: [],
  loading: false,
  error: null,
  setUsers: (users) => set({ users }),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
  clearUsers: () => set({ users: [], error: null }),
})); 