import { create } from "zustand";

interface MRDashboardData {
  totalAuditPrograms: { value: number; growthRate: number };
  activeAuditPrograms: { value: number; growthRate: number };
  totalAudits: { value: number; growthRate: number };
  completedAudits: { value: number; growthRate: number };
  pendingAudits: { value: number; growthRate: number };
  totalDocuments: { value: number; growthRate: number };
  documentsUnderReview: { value: number; growthRate: number };
  changeRequests: { value: number; growthRate: number };
  pendingChangeRequests: { value: number; growthRate: number };
}

interface MRDashboardStore {
  data: MRDashboardData | null;
  loading: boolean;
  error: string | null;
  lastFetched: number | null;
  setData: (data: MRDashboardData) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  fetchData: (token: string, forceRefresh?: boolean) => Promise<void>;
  clearData: () => void;
}

const defaultData: MRDashboardData = {
  totalAuditPrograms: { value: 0, growthRate: 0 },
  activeAuditPrograms: { value: 0, growthRate: 0 },
  totalAudits: { value: 0, growthRate: 0 },
  completedAudits: { value: 0, growthRate: 0 },
  pendingAudits: { value: 0, growthRate: 0 },
  totalDocuments: { value: 0, growthRate: 0 },
  documentsUnderReview: { value: 0, growthRate: 0 },
  changeRequests: { value: 0, growthRate: 0 },
  pendingChangeRequests: { value: 0, growthRate: 0 },
};

export const useMRDashboardStore = create<MRDashboardStore>((set, get) => ({
  data: null,
  loading: false,
  error: null,
  lastFetched: null,
  
  setData: (data) => set({ data, error: null }),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
  
  fetchData: async (token: string, forceRefresh = false) => {
    const { data, lastFetched, loading } = get();
    
    // Don't fetch if already loading
    if (loading) return;
    
    // Check if we have cached data and it's recent (less than 5 minutes old)
    const now = Date.now();
    const cacheAge = lastFetched ? now - lastFetched : Infinity;
    const cacheValid = cacheAge < 5 * 60 * 1000; // 5 minutes
    
    // If we have valid cached data and not forcing refresh, use it
    if (data && cacheValid && !forceRefresh) {
      return;
    }
    
    set({ loading: true, error: null });
    
    try {
      const res = await fetch("https://dualdauth.onrender.com/api/dashboard/mr", {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });

      if (!res.ok) {
        const text = await res.text();
        console.error(`Failed to fetch MR dashboard data: ${res.status} ${text.slice(0, 200)}`);
        throw new Error(`Failed to fetch dashboard data: ${res.status}`);
      }

      const responseData = await res.json();
      
      if (!responseData.success || !responseData.data) {
        console.error('Invalid response format from MR dashboard API');
        throw new Error('Invalid response format from server');
      }

      const dashboardData = responseData.data;

      const processedData: MRDashboardData = {
        totalAuditPrograms: { value: dashboardData.totalAuditPrograms || 0, growthRate: 0 },
        activeAuditPrograms: { value: dashboardData.activeAuditPrograms || 0, growthRate: 0 },
        totalAudits: { value: dashboardData.totalAudits || 0, growthRate: 0 },
        completedAudits: { value: dashboardData.completedAudits || 0, growthRate: 0 },
        pendingAudits: { value: dashboardData.pendingAudits || 0, growthRate: 0 },
        totalDocuments: { value: dashboardData.totalDocuments || 0, growthRate: 0 },
        documentsUnderReview: { value: dashboardData.documentsUnderReview || 0, growthRate: 0 },
        changeRequests: { value: dashboardData.changeRequests || 0, growthRate: 0 },
        pendingChangeRequests: { value: dashboardData.pendingChangeRequests || 0, growthRate: 0 },
      };

      set({ 
        data: processedData, 
        loading: false, 
        error: null, 
        lastFetched: now 
      });
    } catch (error: any) {
      console.error('Error fetching MR dashboard data:', error);
      set({ 
        error: error.message || 'Failed to fetch dashboard data',
        loading: false 
      });
      
      // If we don't have any data yet, set default data
      if (!data) {
        set({ data: defaultData });
      }
    }
  },
  
  clearData: () => set({ data: null, error: null, lastFetched: null }),
})); 