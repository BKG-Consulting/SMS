import { create } from 'zustand';
import { devtools, subscribeWithSelector } from 'zustand/middleware';
import { shallow } from 'zustand/shallow';
import {
  AuditProgram,
  Audit,
  User,
  Finding
} from "@/types/audit";
import {
  RequestState,
  ActionState,
  LoadingState
} from "@/types/common";

// ===== TYPES =====
interface EligibleUsers {
  members: User[];
  leaders: User[];
}

interface EligibleUsersCache {
  users: EligibleUsers;
  fetchedAt: number;
}

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number;
}

interface AuditStoreState {
  // ===== CORE STATE =====
  programs: AuditProgram[];
  currentProgram: AuditProgram | null;
  currentAudit: Audit | null;
  overviewData: any;
  findings: Finding[];
  
  // ===== REQUEST STATES =====
  programsState: RequestState;
  currentProgramState: RequestState;
  currentAuditState: RequestState;
  overviewState: RequestState;
  findingsState: RequestState;
  
  // ===== CACHE MANAGEMENT =====
  cache: {
    programs: Map<string, CacheEntry<AuditProgram[]>>;
    program: Map<string, CacheEntry<AuditProgram>>;
    audit: Map<string, CacheEntry<Audit>>;
    eligibleUsers: Map<string, EligibleUsersCache>;
  };
  
  // ===== ACTION STATES =====
  actionStates: Map<string, ActionState>;
  
  // ===== SELECTORS =====
  // Programs
  getPrograms: (filters?: { status?: string }) => AuditProgram[];
  getProgramById: (id: string) => AuditProgram | null;
  getProgramsByStatus: (status: string) => AuditProgram[];
  
  // Audits
  getAuditsByProgram: (programId: string) => Audit[];
  getAuditById: (auditId: string) => Audit | null;
  
  // Cache
  isCacheValid: (key: string, type: 'programs' | 'program' | 'audit') => boolean;
  getCachedData: <T>(key: string, type: 'programs' | 'program' | 'audit') => T | null;
  
  // ===== ACTIONS =====
  // Programs
  setPrograms: (programs: AuditProgram[], options?: { cache?: boolean; ttl?: number }) => void;
  setCurrentProgram: (program: AuditProgram | null, options?: { cache?: boolean; ttl?: number }) => void;
  updateProgram: (programId: string, updates: Partial<AuditProgram>) => void;
  addProgram: (program: AuditProgram) => void;
  removeProgram: (programId: string) => void;
  
  // Audits
  setCurrentAudit: (audit: Audit | null, options?: { cache?: boolean; ttl?: number }) => void;
  updateAudit: (auditId: string, updates: Partial<Audit>) => void;
  addAudit: (audit: Audit) => void;
  removeAudit: (auditId: string) => void;
  
  // Request States
  setProgramsState: (state: Partial<RequestState>) => void;
  setCurrentProgramState: (state: Partial<RequestState>) => void;
  setCurrentAuditState: (state: Partial<RequestState>) => void;
  setOverviewState: (state: Partial<RequestState>) => void;
  setFindingsState: (state: Partial<RequestState>) => void;
  
  // Overview Data
  setOverviewData: (data: any) => void;
  clearOverviewData: () => void;
  
  // Overview State (aliases for compatibility)
  overviewLoading: boolean;
  overviewError: string | null;
  overviewDataLastFetched: number | null;
  setOverviewLoading: (loading: boolean) => void;
  setOverviewError: (error: string | null) => void;
  
  // Cache Management
  setCacheEntry: <T>(key: string, type: 'programs' | 'program' | 'audit', data: T, ttl?: number) => void;
  clearCache: (type?: 'programs' | 'program' | 'audit') => void;
  invalidateCache: (key: string, type: 'programs' | 'program' | 'audit') => void;
  
  // Action States
  setActionState: (actionId: string, state: ActionState) => void;
  clearActionState: (actionId: string) => void;
  
  // Eligible Users
  setEligibleUsers: (auditId: string, users: EligibleUsers) => void;
  getEligibleUsers: (auditId: string) => EligibleUsers | null;
  clearEligibleUsers: (auditId: string) => void;
  
  // Findings
  addFinding: (finding: Finding) => void;
  updateFinding: (finding: Finding) => void;
  removeFinding: (findingId: string) => void;
  
  // Utility
  reset: () => void;
}

// ===== CONSTANTS =====
const CACHE_TTL = {
  PROGRAMS: 5 * 60 * 1000, // 5 minutes
  PROGRAM: 2 * 60 * 1000,  // 2 minutes
  AUDIT: 2 * 60 * 1000,    // 2 minutes
  ELIGIBLE_USERS: 10 * 60 * 1000, // 10 minutes
};

// ===== UTILITY FUNCTIONS =====
const isExpired = (timestamp: number, ttl: number): boolean => {
  return Date.now() - timestamp > ttl;
};

const createCacheEntry = <T>(data: T, ttl: number): CacheEntry<T> => ({
  data,
  timestamp: Date.now(),
  ttl,
});

// ===== STORE CREATION =====
export const useAuditStore = create<AuditStoreState>()(
  devtools(
    subscribeWithSelector((set, get) => ({
      // ===== INITIAL STATE =====
      programs: [],
      currentProgram: null,
      currentAudit: null,
      overviewData: null,
      findings: [],
      
      programsState: { loading: false, error: null, lastFetched: null },
      currentProgramState: { loading: false, error: null, lastFetched: null },
      currentAuditState: { loading: false, error: null, lastFetched: null },
      overviewState: { loading: false, error: null, lastFetched: null },
      findingsState: { loading: false, error: null, lastFetched: null },
      
      cache: {
        programs: new Map(),
        program: new Map(),
        audit: new Map(),
        eligibleUsers: new Map(),
      },
      
      actionStates: new Map(),
      
      // ===== SELECTORS =====
      getPrograms: (filters) => {
        const { programs } = get();
        if (!filters) return programs;
        
        return programs.filter(program => {
          if (filters.status && program.status !== filters.status) return false;
          return true;
        });
      },
      
      getProgramById: (id) => {
        const { programs } = get();
        return programs.find(p => p.id === id) || null;
      },
      
      getProgramsByStatus: (status) => {
        const { programs } = get();
        return programs.filter(p => p.status === status);
      },
      
      getAuditsByProgram: (programId) => {
        const { currentProgram } = get();
        if (currentProgram?.id === programId) {
          return currentProgram.audits || [];
        }
        return [];
      },
      
      getAuditById: (auditId) => {
        const { currentAudit, currentProgram } = get();
        if (currentAudit?.id === auditId) return currentAudit;
        if (currentProgram?.audits) {
          return currentProgram.audits.find(a => a.id === auditId) || null;
        }
        return null;
      },
      
      isCacheValid: (key, type) => {
        const { cache } = get();
        const cacheMap = cache[type];
        const entry = cacheMap.get(key);
        if (!entry) return false;
        return !isExpired(entry.timestamp, entry.ttl);
      },
      
      getCachedData: (key, type) => {
        const { cache, isCacheValid } = get();
        if (!isCacheValid(key, type)) return null;
        const cacheMap = cache[type];
        const entry = cacheMap.get(key);
        return entry ? entry.data as any : null;
      },
      
      // ===== ACTIONS =====
      setPrograms: (programs, options = {}) => {
        const { cache: shouldCache = true, ttl = CACHE_TTL.PROGRAMS } = options;
        set((state) => {
          const newState = {
            ...state,
            programs,
            programsState: {
              loading: false,
              error: null,
              lastFetched: Date.now(),
            },
          };
          
          if (shouldCache) {
            const cacheKey = 'all';
            newState.cache.programs.set(cacheKey, createCacheEntry(programs, ttl));
          }
          
          return newState;
        });
      },
      
      setCurrentProgram: (program, options = {}) => {
        const { cache: shouldCache = true, ttl = CACHE_TTL.PROGRAM } = options;
        set((state) => {
          const newState = {
            ...state,
            currentProgram: program,
            currentProgramState: {
              loading: false,
              error: null,
              lastFetched: Date.now(),
            },
          };
          
          if (shouldCache && program) {
            newState.cache.program.set(program.id, createCacheEntry(program, ttl));
          }
          
          return newState;
        });
      },
      
      updateProgram: (programId, updates) => {
        set((state) => ({
          ...state,
          programs: state.programs.map(p => 
            p.id === programId ? { ...p, ...updates } : p
          ),
          currentProgram: state.currentProgram?.id === programId 
            ? { ...state.currentProgram, ...updates }
            : state.currentProgram,
        }));
      },
      
      addProgram: (program) => {
        set((state) => ({
          ...state,
          programs: [program, ...state.programs],
        }));
      },
      
      removeProgram: (programId) => {
        set((state) => ({
          ...state,
          programs: state.programs.filter(p => p.id !== programId),
          currentProgram: state.currentProgram?.id === programId 
            ? null 
            : state.currentProgram,
        }));
      },
      
      setCurrentAudit: (audit, options = {}) => {
        const { cache: shouldCache = true, ttl = CACHE_TTL.AUDIT } = options;
        set((state) => {
          const newState = {
            ...state,
            currentAudit: audit,
            currentAuditState: {
              loading: false,
              error: null,
              lastFetched: Date.now(),
            },
          };
          
          if (shouldCache && audit) {
            newState.cache.audit.set(audit.id, createCacheEntry(audit, ttl));
          }
          
          return newState;
        });
      },
      
      updateAudit: (auditId, updates) => {
        set((state) => ({
          ...state,
          currentAudit: state.currentAudit?.id === auditId 
            ? { ...state.currentAudit, ...updates }
            : state.currentAudit,
          currentProgram: state.currentProgram ? {
            ...state.currentProgram,
            audits: state.currentProgram.audits?.map(a => 
              a.id === auditId ? { ...a, ...updates } : a
            ),
          } : null,
        }));
      },
      
      addAudit: (audit) => {
        set((state) => ({
          ...state,
          currentProgram: state.currentProgram ? {
            ...state.currentProgram,
            audits: [...(state.currentProgram.audits || []), audit],
          } : null,
        }));
      },
      
      removeAudit: (auditId) => {
        set((state) => ({
          ...state,
          currentAudit: state.currentAudit?.id === auditId 
            ? null 
            : state.currentAudit,
          currentProgram: state.currentProgram ? {
            ...state.currentProgram,
            audits: state.currentProgram.audits?.filter(a => a.id !== auditId),
          } : null,
        }));
      },
      
      setProgramsState: (state) => {
        set((currentState) => ({
          ...currentState,
          programsState: { ...currentState.programsState, ...state },
        }));
      },
      
      setCurrentProgramState: (state) => {
        set((currentState) => ({
          ...currentState,
          currentProgramState: { ...currentState.currentProgramState, ...state },
        }));
      },
      
      setCurrentAuditState: (state) => {
        set((currentState) => ({
          ...currentState,
          currentAuditState: { ...currentState.currentAuditState, ...state },
        }));
      },
      
      setOverviewState: (state) => {
        set((currentState) => ({
          ...currentState,
          overviewState: { ...currentState.overviewState, ...state },
        }));
      },
      
      setFindingsState: (state) => {
        set((currentState) => ({
          ...currentState,
          findingsState: { ...currentState.findingsState, ...state },
        }));
      },
      
      setOverviewData: (data) => {
        set((state) => ({
          ...state,
          overviewData: data,
        }));
      },
      
      clearOverviewData: () => {
        set((state) => ({
          ...state,
          overviewData: null,
        }));
      },
      
      // Overview State aliases for compatibility
      get overviewLoading() {
        return get().overviewState.loading;
      },
      
      get overviewError() {
        return get().overviewState.error;
      },
      
      get overviewDataLastFetched() {
        return get().overviewState.lastFetched;
      },
      
      setOverviewLoading: (loading: boolean) => {
        set((state) => ({
          ...state,
          overviewState: { ...state.overviewState, loading },
        }));
      },
      
      setOverviewError: (error: string | null) => {
        set((state) => ({
          ...state,
          overviewState: { ...state.overviewState, error },
        }));
      },
      
      setCacheEntry: (key, type, data, ttl) => {
        set((state) => {
          const newState = { ...state };
          const cacheMap = newState.cache[type];
          const ttlValue = ttl || CACHE_TTL[type.toUpperCase() as keyof typeof CACHE_TTL];
          cacheMap.set(key, createCacheEntry(data, ttlValue) as any);
          return newState;
        });
      },
      
      clearCache: (type) => {
        set((state) => {
          const newState = { ...state };
          if (type) {
            newState.cache[type].clear();
          } else {
            Object.keys(newState.cache).forEach(key => {
              newState.cache[key as keyof typeof newState.cache].clear();
            });
          }
          return newState;
        });
      },
      
      invalidateCache: (key, type) => {
        set((state) => {
          const newState = { ...state };
          newState.cache[type].delete(key);
          return newState;
        });
      },
      
      setActionState: (actionId, state) => {
        set((currentState) => {
          const newState = { ...currentState };
          newState.actionStates.set(actionId, state);
          return newState;
        });
      },
      
      clearActionState: (actionId) => {
        set((currentState) => {
          const newState = { ...currentState };
          newState.actionStates.delete(actionId);
          return newState;
        });
      },
      
      setEligibleUsers: (auditId, users) => {
        set((state) => {
          const newState = { ...state };
          newState.cache.eligibleUsers.set(auditId, {
            users,
            fetchedAt: Date.now(),
          });
          return newState;
        });
      },
      
      getEligibleUsers: (auditId) => {
        const { cache } = get();
        const entry = cache.eligibleUsers.get(auditId);
        if (!entry) return null;
        if (isExpired(entry.fetchedAt, CACHE_TTL.ELIGIBLE_USERS)) {
          cache.eligibleUsers.delete(auditId);
          return null;
        }
        return entry.users;
      },
      
      clearEligibleUsers: (auditId) => {
        set((state) => {
          const newState = { ...state };
          newState.cache.eligibleUsers.delete(auditId);
          return newState;
        });
      },
      
      // Findings
      addFinding: (finding) => {
        set((state) => ({
          ...state,
          findings: [finding, ...state.findings],
        }));
      },
      
      updateFinding: (finding) => {
        set((state) => ({
          ...state,
          findings: state.findings.map(f => f.id === finding.id ? finding : f),
        }));
      },
      
      removeFinding: (findingId) => {
        set((state) => ({
          ...state,
          findings: state.findings.filter(f => f.id !== findingId),
        }));
      },
      
      reset: () => {
        set({
          programs: [],
          currentProgram: null,
          currentAudit: null,
          overviewData: null,
          findings: [],
          programsState: { loading: false, error: null, lastFetched: null },
          currentProgramState: { loading: false, error: null, lastFetched: null },
          currentAuditState: { loading: false, error: null, lastFetched: null },
          overviewState: { loading: false, error: null, lastFetched: null },
          findingsState: { loading: false, error: null, lastFetched: null },
          cache: {
            programs: new Map(),
            program: new Map(),
            audit: new Map(),
            eligibleUsers: new Map(),
          },
          actionStates: new Map(),
        });
      },
    })),
    {
      name: 'audit-store',
      enabled: process.env.NODE_ENV === 'development',
    }
  )
);

// ===== SELECTORS FOR PERFORMANCE =====
export const selectPrograms = (state: AuditStoreState) => state.programs;
export const selectCurrentProgram = (state: AuditStoreState) => state.currentProgram;
export const selectCurrentAudit = (state: AuditStoreState) => state.currentAudit;
export const selectProgramsState = (state: AuditStoreState) => state.programsState;
export const selectCurrentProgramState = (state: AuditStoreState) => state.currentProgramState;
export const selectCurrentAuditState = (state: AuditStoreState) => state.currentAuditState;

// ===== HOOKS FOR OPTIMIZED USAGE =====
export const useStoreAuditPrograms = () => useAuditStore(selectPrograms);
export const useCurrentProgram = () => useAuditStore(selectCurrentProgram);
export const useCurrentAudit = () => useAuditStore(selectCurrentAudit);
export const useProgramsState = () => useAuditStore(selectProgramsState);
export const useCurrentProgramState = () => useAuditStore(selectCurrentProgramState);
export const useCurrentAuditState = () => useAuditStore(selectCurrentAuditState);

// ===== UTILITY FUNCTIONS =====
export const isCacheValid = (lastFetched: number | null): boolean => {
  if (!lastFetched) return false;
  return Date.now() - lastFetched < CACHE_TTL.PROGRAMS;
};

export const isEligibleUsersCacheValid = (cache: EligibleUsersCache | undefined): boolean => {
  if (!cache) return false;
  return !isExpired(cache.fetchedAt, CACHE_TTL.ELIGIBLE_USERS);
}; 

// Constant for empty eligible users to avoid new object reference on each call
const EMPTY_ELIGIBLE_USERS = { members: [], leaders: [] };

// Selector for eligible users by auditId
export const selectEligibleUsers = (auditId: string) => (state: AuditStoreState) => {
  const entry = state.cache.eligibleUsers.get(auditId);
  if (!entry) return EMPTY_ELIGIBLE_USERS;
  if (isExpired(entry.fetchedAt, CACHE_TTL.ELIGIBLE_USERS)) {
    return EMPTY_ELIGIBLE_USERS;
  }
  return entry.users;
}; 