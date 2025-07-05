import { create } from 'zustand';

interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
}

interface EligibleUsers {
  members: User[];
  leaders: User[];
}

interface EligibleUsersCache {
  users: EligibleUsers;
  fetchedAt: number;
}

interface AuditStoreState {
  audit: any;
  program: any;
  programLastFetched: number | null;
  programs: any[];
  isLoading: boolean;
  error: string | null;
  overviewData: any;
  overviewDataLastFetched: number | null;
  setOverviewData: (data: any) => void;
  overviewLoading: boolean;
  setOverviewLoading: (loading: boolean) => void;
  overviewError: string | null;
  setOverviewError: (error: string | null) => void;
  setAudit: (audit: any) => void;
  setProgram: (program: any) => void;
  setProgramWithTimestamp: (program: any, timestamp?: number) => void;
  setPrograms: (programs: any[]) => void;
  addProgram: (program: any) => void;
  updateProgram: (program: any) => void;
  removeProgram: (id: string) => void;
  setIsLoading: (isLoading: boolean) => void;
  setError: (error: string | null) => void;
  clearAuditState: () => void;
  clearAuditDetailsState: () => void;
  clearOverviewData: () => void;
  eligibleUsersByAuditId: { [auditId: string]: EligibleUsersCache };
  setEligibleUsersForAudit: (auditId: string, users: EligibleUsers) => void;
  clearEligibleUsersForAudit: (auditId: string) => void;
  addChecklist: (checklist: any) => void;
}

const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

export const useAuditStore = create<AuditStoreState>((set, get) => ({
  audit: null,
  program: null,
  programLastFetched: null,
  programs: [],
  isLoading: false,
  error: null,
  overviewData: null,
  overviewDataLastFetched: null,
  setOverviewData: (data) => set({ 
    overviewData: data, 
    overviewDataLastFetched: Date.now() 
  }),
  overviewLoading: false,
  setOverviewLoading: (loading) => set({ overviewLoading: loading }),
  overviewError: null,
  setOverviewError: (error) => set({ overviewError: error }),
  setAudit: (audit) => set({ audit }),
  setProgram: (program) => set({ program, programLastFetched: Date.now() }),
  setProgramWithTimestamp: (program, timestamp) => set({ program, programLastFetched: timestamp ?? Date.now() }),
  setPrograms: (programs) => set({ programs }),
  addProgram: (program) => set((state) => ({ programs: [program, ...state.programs] })),
  updateProgram: (program) => set((state) => ({ programs: state.programs.map((p) => p.id === program.id ? program : p) })),
  removeProgram: (id) => set((state) => ({ programs: state.programs.filter((p) => p.id !== id) })),
  setIsLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
  clearAuditState: () => set({ 
    audit: null, 
    program: null, 
    programLastFetched: null, 
    programs: [], 
    isLoading: false, 
    error: null, 
    overviewData: null, 
    overviewLoading: false, 
    overviewError: null,
    overviewDataLastFetched: null 
  }),
  clearAuditDetailsState: () => set({ audit: null, program: null, programLastFetched: null, isLoading: false, error: null }),
  clearOverviewData: () => set({ 
    overviewData: null, 
    overviewDataLastFetched: null, 
    overviewLoading: false, 
    overviewError: null 
  }),
  eligibleUsersByAuditId: {},
  setEligibleUsersForAudit: (auditId, users) => set(state => ({
    eligibleUsersByAuditId: {
      ...state.eligibleUsersByAuditId,
      [auditId]: { users, fetchedAt: Date.now() },
    },
  })),
  clearEligibleUsersForAudit: (auditId) => set(state => {
    const copy = { ...state.eligibleUsersByAuditId };
    delete copy[auditId];
    return { eligibleUsersByAuditId: copy };
  }),
  addChecklist: (checklist) => set((state) => ({
    overviewData: {
      ...state.overviewData,
      checklists: state.overviewData?.checklists
        ? [checklist, ...state.overviewData.checklists]
        : [checklist],
    },
  })),
})); 