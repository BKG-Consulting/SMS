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

export interface CorrectiveAction {
  id: string;
  nonConformityId: string;
  title: string;
  description: string;
  actionType: string;
  priority: string;
  status: string;
  assignedTo?: string;
  dueDate?: string;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

interface NonConformityStore {
  // Non-conformities state
  nonConformities: NonConformityContext[];
  selectedNonConformity: NonConformityContext | null;
  
  // Pagination state
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  
  // Loading states
  isLoading: boolean;
  isCreatingAction: boolean;
  
  // Corrective actions state
  correctiveActions: CorrectiveAction[];
  selectedCorrectiveAction: CorrectiveAction | null;
  
  // Actions
  setSelectedNonConformity: (nc: NonConformityContext | null) => void;
  clearSelectedNonConformity: () => void;
  
  // Non-conformities management
  setNonConformities: (data: NonConformityContext[], pagination?: { page: number; totalPages: number; totalItems: number }) => void;
  addNonConformity: (nc: NonConformityContext) => void;
  updateNonConformity: (id: string, updates: Partial<NonConformityContext>) => void;
  removeNonConformity: (id: string) => void;
  
  // Pagination management
  setPagination: (page: number, totalPages: number, totalItems: number) => void;
  setPageSize: (size: number) => void;
  
  // Loading states
  setLoading: (loading: boolean) => void;
  setCreatingAction: (creating: boolean) => void;
  
  // Corrective actions management
  setCorrectiveActions: (actions: CorrectiveAction[]) => void;
  setSelectedCorrectiveAction: (action: CorrectiveAction | null) => void;
  addCorrectiveAction: (action: CorrectiveAction) => void;
  updateCorrectiveAction: (id: string, updates: Partial<CorrectiveAction>) => void;
  removeCorrectiveAction: (id: string) => void;
  
  // Utility
  reset: () => void;
}

export const useNonConformityStore = create<NonConformityStore>((set, get) => ({
  // Initial state
  nonConformities: [],
  selectedNonConformity: null,
  currentPage: 1,
  totalPages: 1,
  totalItems: 0,
  pageSize: 10,
  isLoading: false,
  isCreatingAction: false,
  correctiveActions: [],
  selectedCorrectiveAction: null,
  
  // Non-conformity actions
  setSelectedNonConformity: (nc) => set({ selectedNonConformity: nc }),
  clearSelectedNonConformity: () => set({ selectedNonConformity: null }),
  
  // Non-conformities management
  setNonConformities: (data, pagination) => set((state) => ({
    nonConformities: data,
    ...(pagination && {
      currentPage: pagination.page,
      totalPages: pagination.totalPages,
      totalItems: pagination.totalItems,
    }),
  })),
  
  addNonConformity: (nc) => set((state) => ({
    nonConformities: [nc, ...state.nonConformities],
    totalItems: state.totalItems + 1,
  })),
  
  updateNonConformity: (id, updates) => set((state) => ({
    nonConformities: state.nonConformities.map(nc => 
      nc.id === id ? { ...nc, ...updates } : nc
    ),
    selectedNonConformity: state.selectedNonConformity?.id === id 
      ? { ...state.selectedNonConformity, ...updates }
      : state.selectedNonConformity,
  })),
  
  removeNonConformity: (id) => set((state) => ({
    nonConformities: state.nonConformities.filter(nc => nc.id !== id),
    totalItems: Math.max(0, state.totalItems - 1),
    selectedNonConformity: state.selectedNonConformity?.id === id 
      ? null 
      : state.selectedNonConformity,
  })),
  
  // Pagination management
  setPagination: (page, totalPages, totalItems) => set({
    currentPage: page,
    totalPages,
    totalItems,
  }),
  
  setPageSize: (size) => set({ pageSize: size }),
  
  // Loading states
  setLoading: (loading) => set({ isLoading: loading }),
  setCreatingAction: (creating) => set({ isCreatingAction: creating }),
  
  // Corrective actions management
  setCorrectiveActions: (actions) => set({ correctiveActions: actions }),
  setSelectedCorrectiveAction: (action) => set({ selectedCorrectiveAction: action }),
  
  addCorrectiveAction: (action) => set((state) => ({
    correctiveActions: [action, ...state.correctiveActions],
  })),
  
  updateCorrectiveAction: (id, updates) => set((state) => ({
    correctiveActions: state.correctiveActions.map(action => 
      action.id === id ? { ...action, ...updates } : action
    ),
    selectedCorrectiveAction: state.selectedCorrectiveAction?.id === id 
      ? { ...state.selectedCorrectiveAction, ...updates }
      : state.selectedCorrectiveAction,
  })),
  
  removeCorrectiveAction: (id) => set((state) => ({
    correctiveActions: state.correctiveActions.filter(action => action.id !== id),
    selectedCorrectiveAction: state.selectedCorrectiveAction?.id === id 
      ? null 
      : state.selectedCorrectiveAction,
  })),
  
  // Utility
  reset: () => set({
    nonConformities: [],
    selectedNonConformity: null,
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
    pageSize: 10,
    isLoading: false,
    isCreatingAction: false,
    correctiveActions: [],
    selectedCorrectiveAction: null,
  }),
})); 