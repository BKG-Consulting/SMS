import { create } from 'zustand';

interface ProgramStore {
  program: any | null;
  loading: boolean;
  error: string | null;
  setProgram: (program: any) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearProgram: () => void;
}

export const useProgramStore = create<ProgramStore>((set) => ({
  program: null,
  loading: false,
  error: null,
  setProgram: (program) => set({ program }),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
  clearProgram: () => set({ program: null, error: null }),
})); 