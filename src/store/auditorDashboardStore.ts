import { create } from 'zustand';

interface AuditorDashboardData {
  assignments: any[];
  meetings: any[];
  findings: any[];
  correctiveActions: any[];
  notifications: any[];
  // Add more as needed
}

interface AuditorDashboardStore {
  data: AuditorDashboardData | null;
  loading: boolean;
  error: string | null;
  fetchDashboardData: (token: string) => Promise<void>;
  setData: (data: AuditorDashboardData) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

export const useAuditorDashboardStore = create<AuditorDashboardStore>((set) => ({
  data: null,
  loading: false,
  error: null,
  fetchDashboardData: async (token: string) => {
    set({ loading: true, error: null });
    try {
      const res = await fetch('/api/auditor-dashboard', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to fetch dashboard data');
      const data = await res.json();
      set({ data, loading: false });
    } catch (e: any) {
      set({ error: e.message || 'Failed to fetch dashboard data', loading: false });
    }
  },
  setData: (data: AuditorDashboardData) => set({ data }),
  setLoading: (loading: boolean) => set({ loading }),
  setError: (error: string | null) => set({ error }),
})); 