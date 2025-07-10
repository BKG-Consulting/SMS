import { create } from "zustand";

export interface NonConformityContext {
  id: string;
  auditProgram: string;
  auditType: string;
  department: string;
  clauseNumber: string;
  title: string;
  description: string;
  type: string;
  severity: string;
  status: string;
  createdAt: string;
}

interface NonConformityStore {
  selectedNonConformity: NonConformityContext | null;
  setSelectedNonConformity: (nc: NonConformityContext) => void;
  clearSelectedNonConformity: () => void;
}

export const useNonConformityStore = create<NonConformityStore>((set) => ({
  selectedNonConformity: null,
  setSelectedNonConformity: (nc) => set({ selectedNonConformity: nc }),
  clearSelectedNonConformity: () => set({ selectedNonConformity: null }),
})); 