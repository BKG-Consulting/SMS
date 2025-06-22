import { create } from 'zustand';

interface AuditStoreState {
  audit: any;
  program: any;
  isLoading: boolean;
  error: string | null;
  setAudit: (audit: any) => void;
  setProgram: (program: any) => void;
  setIsLoading: (isLoading: boolean) => void;
  setError: (error: string | null) => void;
  clearAuditState: () => void;
}

export const useAuditStore = create<AuditStoreState>((set) => ({
  audit: null,
  program: null,
  isLoading: false,
  error: null,
  setAudit: (audit) => set({ audit }),
  setProgram: (program) => set({ program }),
  setIsLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
  clearAuditState: () => set({ audit: null, program: null, isLoading: false, error: null }),
})); 