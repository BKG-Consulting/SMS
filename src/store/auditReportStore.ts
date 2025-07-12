import { create } from 'zustand';
import { AuditReportDocument, AuditReportStats } from '@/api/auditReportService';

interface AuditReportStore {
  // Report Data
  report: AuditReportDocument | null;
  stats: AuditReportStats | null;
  
  // Loading States
  loading: boolean;
  loadingStats: boolean;
  
  // Error States
  error: string | null;
  statsError: string | null;
  
  // Actions
  setReport: (report: AuditReportDocument | null) => void;
  setStats: (stats: AuditReportStats | null) => void;
  setLoading: (loading: boolean) => void;
  setLoadingStats: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setStatsError: (error: string | null) => void;
  clearReport: () => void;
  clearStats: () => void;
  reset: () => void;
}

export const useAuditReportStore = create<AuditReportStore>((set) => ({
  // Initial State
  report: null,
  stats: null,
  loading: false,
  loadingStats: false,
  error: null,
  statsError: null,
  
  // Actions
  setReport: (report) => set({ report }),
  setStats: (stats) => set({ stats }),
  setLoading: (loading) => set({ loading }),
  setLoadingStats: (loading) => set({ loadingStats: loading }),
  setError: (error) => set({ error }),
  setStatsError: (error) => set({ statsError: error }),
  clearReport: () => set({ report: null, error: null }),
  clearStats: () => set({ stats: null, statsError: null }),
  reset: () => set({
    report: null,
    stats: null,
    loading: false,
    loadingStats: false,
    error: null,
    statsError: null,
  }),
})); 