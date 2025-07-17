import { create } from "zustand";

interface SystemAdminDashboardData {
  overview: any;
  recentUsers: any[];
  paymentsOverview: Record<string, any>; // Keyed by timeFrame
  // Add other dashboard data slices as needed
}

interface SystemAdminDashboardStore {
  data: SystemAdminDashboardData | null;
  loading: boolean;
  error: string | null;
  lastFetched: number | null;
  fetchData: (token: string, forceRefresh?: boolean) => Promise<void>;
  fetchPaymentsOverview: (token: string, timeFrame: string, forceRefresh?: boolean) => Promise<void>;
  clearData: () => void;
}

export const useSystemAdminDashboardStore = create<SystemAdminDashboardStore>((set, get) => ({
  data: {
    overview: null,
    recentUsers: [],
    paymentsOverview: {},
  },
  loading: false,
  error: null,
  lastFetched: null,
  fetchData: async (token, forceRefresh = false) => {
    const { data, lastFetched, loading } = get();
    if (!token) return;
    if (loading) return;
    const now = Date.now();
    const cacheValid = lastFetched && now - lastFetched < 5 * 60 * 1000; // 5 min
    if (data && cacheValid && !forceRefresh) return;

    set({ loading: true, error: null });
    try {
      const res = await fetch("https://dualdauth.onrender.com/api/dashboard/system-admin", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(`Failed to fetch dashboard data: ${res.status} ${res.statusText}`);
      const responseData = await res.json();
      set({
        data: {
          overview: {
            totalUsers: { value: responseData.data.totalUsers ?? 0, growthRate: 0 },
            activeUsers: { value: responseData.data.activeUsers ?? 0, growthRate: 0 },
            totalDepartments: { value: responseData.data.totalDepartments ?? 0, growthRate: 0 },
            totalCampuses: { value: responseData.data.totalCampuses ?? 0, growthRate: 0 },
          },
          recentUsers: responseData.data.recentUsers || [],
          paymentsOverview: get().data?.paymentsOverview || {},
        },
        lastFetched: now,
        loading: false,
        error: null,
      });
    } catch (error: any) {
      console.error('Dashboard fetch error:', error);
      set({ error: error.message || "Failed to fetch dashboard data", loading: false });
    }
  },
  fetchPaymentsOverview: async (token, timeFrame, forceRefresh = false) => {
    const { data, loading } = get();
    if (!token) return;
    if (loading) return;
    const now = Date.now();
    const cache = data?.paymentsOverview?.[timeFrame];
    const cacheValid = cache && cache.lastFetched && now - cache.lastFetched < 5 * 60 * 1000;
    if (cache && cacheValid && !forceRefresh) return;

    set({ loading: true, error: null });
    try {
      const res = await fetch(`https://dualdauth.onrender.com/api/dashboard/system-admin/user-growth?timeFrame=${timeFrame}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (!res.ok) throw new Error(`Failed to fetch payments overview data: ${res.status} ${res.statusText}`);
      const result = await res.json();
      // Log the raw API response for debugging
      console.log('[PaymentsOverview] Raw API result:', result);
      // Transform to expected shape
      const received = result.data?.totalUsers || [];
      const due = result.data?.activeUsers || [];
      console.log('[PaymentsOverview] Transformed data:', { received, due });
      set((state) => ({
        data: {
          overview: state.data?.overview ?? null,
          recentUsers: state.data?.recentUsers ?? [],
          paymentsOverview: {
            ...state.data?.paymentsOverview,
            [timeFrame]: { data: { received, due }, lastFetched: now },
          },
        },
        loading: false,
        error: null,
      }));
    } catch (error: any) {
      console.error('Payments overview fetch error:', error);
      set({ error: error.message || "Failed to fetch payments overview data", loading: false });
    }
  },
  clearData: () => set({ data: { overview: null, recentUsers: [], paymentsOverview: {} }, error: null, lastFetched: null }),
})); 