import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import type { Finding } from "@/types/audit";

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

export interface Audit {
  id: string;
  auditNo: number;
  tenantId: string;
  type: string;
  objectives: string[];
  scope: string[];
  criteria: string[];
  methods: string[];
  auditDateFrom?: string;
  auditDateTo?: string;
  teamLeaderAppointmentDate?: string;
  teamMemberAppointmentDate?: string;
  followUpDateFrom?: string;
  followUpDateTo?: string;
  managementReviewDateFrom?: string;
  managementReviewDateTo?: string;
  status: string;
  auditProgramId: string;
  teamMembers?: Array<{
    id: string;
    userId: string;
    role: string;
    appointedAt?: string;
    status?: string;
    responseAt?: string;
    declineReason?: string;
    user: User;
  }>;
  auditProgram?: {
    id: string;
    title: string;
    status: string;
  };
}

interface AuditProgram {
  id: string;
  title: string;
  objectives: string;
  status: 'DRAFT' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED';
  tenantId: string;
  createdById: string;
  committedAt?: string;
  approvedById?: string;
  approvedAt?: string;
  approvalComment?: string;
  createdAt: string;
  updatedAt: string;
  createdBy?: User;
  approvedBy?: User;
  tenant?: {
    id: string;
    name: string;
  };
  audits?: Audit[];
}

interface AuditStoreState {
  // Audit Programs
  programs: AuditProgram[];
  programsLastFetched: number | null;
  programsLoading: boolean;
  programsError: string | null;
  
  // Current Program
  program: AuditProgram | null;
  programLastFetched: number | null;
  programLoading: boolean;
  programError: string | null;
  
  // Individual Audit State
  audit: Audit | null;
  auditLastFetched: number | null;
  auditLoading: boolean;
  auditError: string | null;
  
  // General Loading State (for backward compatibility)
  isLoading: boolean;
  error: string | null;
  
  // Overview Data
  overviewData: any;
  overviewDataLastFetched: number | null;
  overviewLoading: boolean;
  overviewError: string | null;
  
  // Eligible Users Cache
  eligibleUsersByAuditId: { [auditId: string]: EligibleUsersCache };
  
  // Action States
  actionStates: {
    [actionId: string]: {
      loading?: boolean;
      error?: string | null;
      success?: string;
      action?: "create" | "update" | "delete" | "commit" | "approve" | "reject";
    };
  };

  // Program Actions
  setPrograms: (programs: AuditProgram[]) => void;
  addProgram: (program: AuditProgram) => void;
  updateProgram: (program: AuditProgram) => void;
  removeProgram: (id: string) => void;
  setProgramsLoading: (loading: boolean) => void;
  setProgramsError: (error: string | null) => void;
  
  // Current Program Actions
  setProgram: (program: AuditProgram | null) => void;
  setProgramWithTimestamp: (program: AuditProgram | null, timestamp?: number) => void;
  setProgramLoading: (loading: boolean) => void;
  setProgramError: (error: string | null) => void;
  
  // Individual Audit Actions
  setAudit: (audit: Audit | null) => void;
  setAuditWithTimestamp: (audit: Audit | null, timestamp?: number) => void;
  setAuditLoading: (loading: boolean) => void;
  setAuditError: (error: string | null) => void;
  updateAudit: (audit: Audit) => void;
  removeAudit: (auditId: string) => void;
  
  // General Loading Actions (for backward compatibility)
  setIsLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  
  // Overview Actions
  setOverviewData: (data: any) => void;
  setOverviewLoading: (loading: boolean) => void;
  setOverviewError: (error: string | null) => void;
  addChecklist: (checklist: any) => void;
  
  // Eligible Users Actions
  setEligibleUsersForAudit: (auditId: string, users: EligibleUsers) => void;
  clearEligibleUsersForAudit: (auditId: string) => void;
  
  // Action State Management
  setActionState: (actionId: string, state: { loading?: boolean; error?: string | null; success?: string; action?: string }) => void;
  clearActionState: (actionId: string) => void;
  
  // Cache Management
  invalidateProgramsCache: () => void;
  invalidateProgramCache: (programId?: string) => void;
  invalidateAuditCache: (auditId?: string) => void;
  invalidateOverviewCache: () => void;
  
  // Clear All State
  clearAuditState: () => void;
  clearProgramState: () => void;
  clearIndividualAuditState: () => void;
  clearOverviewData: () => void;

  findings: Finding[];
  findingsLoading: boolean;
  findingsError: string | null;

  setFindings: (findings: Finding[]) => void;
  addFinding: (finding: Finding) => void;
  updateFinding: (finding: Finding) => void;
  removeFinding: (id: string) => void;
  setFindingsLoading: (loading: boolean) => void;
  setFindingsError: (error: string | null) => void;
}

const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

export const useAuditStore = create<AuditStoreState>()(
  devtools(
    (set, get) => ({
      // Initial State
      programs: [],
      programsLastFetched: null,
      programsLoading: false,
      programsError: null,
      
      program: null,
      programLastFetched: null,
      programLoading: false,
      programError: null,
      
      audit: null,
      auditLastFetched: null,
      auditLoading: false,
      auditError: null,
      
      // General Loading State (for backward compatibility)
      isLoading: false,
      error: null,
      
      overviewData: null,
      overviewDataLastFetched: null,
      overviewLoading: false,
      overviewError: null,
      
      eligibleUsersByAuditId: {},
      actionStates: {},

      findings: [],
      findingsLoading: false,
      findingsError: null,

      // Program Actions
      setPrograms: (programs) => set({ 
        programs, 
        programsLastFetched: Date.now(),
        programsError: null 
      }),
      
      addProgram: (program) => {
        console.debug('[AuditStore] addProgram called:', { program });
        set((state) => ({ 
          programs: [program, ...state.programs],
          programsError: null 
        }));
      },
      
      updateProgram: (program) => {
        console.debug('[AuditStore] updateProgram called:', { program });
        set((state) => ({ 
          programs: state.programs.map((p) => p.id === program.id ? program : p),
          // Also update current program if it matches
          program: state.program?.id === program.id ? program : state.program,
          programsError: null 
        }));
      },
      
      removeProgram: (id) => set((state) => ({ 
        programs: state.programs.filter((p) => p.id !== id),
        // Also clear current program if it matches
        program: state.program?.id === id ? null : state.program,
        programsError: null 
      })),
      
      setProgramsLoading: (loading) => set({ programsLoading: loading }),
      setProgramsError: (error) => set({ programsError: error }),
      
      // Current Program Actions
      setProgram: (program) => {
        console.debug('[AuditStore] setProgram called:', { program, timestamp: Date.now() });
        set({ 
          program, 
          programLastFetched: Date.now(),
          programError: null 
        });
      },
      
      setProgramWithTimestamp: (program, timestamp) => {
        console.debug('[AuditStore] setProgramWithTimestamp called:', { program, timestamp: timestamp ?? Date.now() });
        set({ 
          program, 
          programLastFetched: timestamp ?? Date.now(),
          programError: null 
        });
      },
      
      setProgramLoading: (loading) => set({ programLoading: loading }),
      setProgramError: (error) => set({ programError: error }),
      
      // Individual Audit Actions
      setAudit: (audit) => {
        console.debug('[AuditStore] setAudit called:', { audit, timestamp: Date.now() });
        set({ 
          audit, 
          auditLastFetched: Date.now(),
          auditError: null 
        });
      },
      
      setAuditWithTimestamp: (audit, timestamp) => {
        console.debug('[AuditStore] setAuditWithTimestamp called:', { audit, timestamp: timestamp ?? Date.now() });
        set({ 
          audit, 
          auditLastFetched: timestamp ?? Date.now(),
          auditError: null 
        });
      },
      
      setAuditLoading: (loading) => set({ auditLoading: loading }),
      setAuditError: (error) => set({ auditError: error }),
      
      updateAudit: (audit) => {
        console.debug('[AuditStore] updateAudit called:', { audit });
        set((state) => {
          // Update current audit if it matches
          const updatedAudit = state.audit?.id === audit.id ? audit : state.audit;
          
          // Also update audit in current program if it exists
          let updatedProgram = state.program;
          if (state.program?.audits) {
            updatedProgram = {
              ...state.program,
              audits: state.program.audits.map((a) => a.id === audit.id ? audit : a)
            };
          }
          
          return { 
            audit: updatedAudit,
            program: updatedProgram,
            auditError: null 
          };
        });
      },
      
      removeAudit: (auditId) => set((state) => {
        // Clear current audit if it matches
        const updatedAudit = state.audit?.id === auditId ? null : state.audit;
        
        // Also remove audit from current program if it exists
        let updatedProgram = state.program;
        if (state.program?.audits) {
          updatedProgram = {
            ...state.program,
            audits: state.program.audits.filter((a) => a.id !== auditId)
          };
        }
        
        return { 
          audit: updatedAudit,
          program: updatedProgram,
          auditError: null 
        };
      }),
      
      // General Loading Actions (for backward compatibility)
      setIsLoading: (loading) => set({ isLoading: loading }),
      setError: (error) => set({ error }),
      
      // Overview Actions
      setOverviewData: (data) => set({ 
        overviewData: data, 
        overviewDataLastFetched: Date.now(),
        overviewError: null 
      }),
      
      setOverviewLoading: (loading) => set({ overviewLoading: loading }),
      setOverviewError: (error) => set({ overviewError: error }),
      
      addChecklist: (checklist) => set((state) => ({
        overviewData: {
          ...state.overviewData,
          checklists: [...(state.overviewData?.checklists || []), checklist]
        },
        overviewDataLastFetched: Date.now(),
        overviewError: null
      })),
      
      // Eligible Users Actions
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
      
      // Action State Management
      setActionState: (actionId, state) => set(prevState => ({
        actionStates: {
          ...prevState.actionStates,
          [actionId]: {
            loading: state.loading,
            error: state.error,
            success: state.success,
            action: state.action as "create" | "update" | "delete" | "commit" | "approve" | "reject" | undefined
          }
        }
      })),
      
      clearActionState: (actionId) => set(prevState => {
        const copy = { ...prevState.actionStates };
        delete copy[actionId];
        return { actionStates: copy };
      }),
      
      // Cache Management
      invalidateProgramsCache: () => set({ 
        programsLastFetched: null,
        programsError: null 
      }),
      
      invalidateProgramCache: (programId) => set(state => {
        if (programId && state.program?.id === programId) {
          return { 
            programLastFetched: null,
            programError: null 
          };
        }
        return { 
          programLastFetched: null,
          programError: null 
        };
      }),
      
      invalidateAuditCache: (auditId) => set(state => {
        if (auditId && state.audit?.id === auditId) {
          return { 
            auditLastFetched: null,
            auditError: null 
          };
        }
        return { 
          auditLastFetched: null,
          auditError: null 
        };
      }),
      
      invalidateOverviewCache: () => set({ 
        overviewDataLastFetched: null,
        overviewError: null 
      }),
      
      // Clear All State
      clearAuditState: () => set({ 
        programs: [], 
        programsLastFetched: null,
        programsLoading: false,
        programsError: null,
        program: null, 
        programLastFetched: null, 
        programLoading: false,
        programError: null,
        audit: null,
        auditLastFetched: null,
        auditLoading: false,
        auditError: null,
        isLoading: false,
        error: null,
        overviewData: null, 
        overviewDataLastFetched: null,
        overviewLoading: false, 
        overviewError: null,
        eligibleUsersByAuditId: {},
        actionStates: {},
        findings: [],
        findingsLoading: false,
        findingsError: null
      }),
      
      clearProgramState: () => set({ 
        program: null, 
        programLastFetched: null, 
        programLoading: false,
        programError: null 
      }),
      
      clearIndividualAuditState: () => set({ 
        audit: null, 
        auditLastFetched: null, 
        auditLoading: false,
        auditError: null 
      }),
      
      clearOverviewData: () => set({ 
        overviewData: null, 
        overviewDataLastFetched: null, 
        overviewLoading: false, 
        overviewError: null 
      }),

      setFindings: (findings) => set({ findings }),
      addFinding: (finding) => set((state) => ({ findings: [...state.findings, finding] })),
      updateFinding: (finding) => set((state) => ({
        findings: state.findings.map(f => f.id === finding.id ? finding : f)
      })),
      removeFinding: (id) => set((state) => ({
        findings: state.findings.filter(f => f.id !== id)
      })),
      setFindingsLoading: (loading) => set({ findingsLoading: loading }),
      setFindingsError: (error) => set({ findingsError: error }),
    }),
    {
      name: 'audit-store',
      enabled: process.env.NODE_ENV === 'development',
    }
  )
);

// Utility functions for cache validation
export const isCacheValid = (lastFetched: number | null): boolean => {
  if (!lastFetched) return false;
  return Date.now() - lastFetched < CACHE_DURATION;
};

export const isEligibleUsersCacheValid = (cache: EligibleUsersCache | undefined): boolean => {
  if (!cache) return false;
  return Date.now() - cache.fetchedAt < CACHE_DURATION;
};

// Selectors for better performance
export const selectPrograms = (state: AuditStoreState) => state.programs;
export const selectProgramsLoading = (state: AuditStoreState) => state.programsLoading;
export const selectProgramsError = (state: AuditStoreState) => state.programsError;
export const selectCurrentProgram = (state: AuditStoreState) => state.program;
export const selectCurrentProgramLoading = (state: AuditStoreState) => state.programLoading;
export const selectCurrentProgramError = (state: AuditStoreState) => state.programError;
export const selectCurrentAudit = (state: AuditStoreState) => state.audit;
export const selectCurrentAuditLoading = (state: AuditStoreState) => state.auditLoading;
export const selectCurrentAuditError = (state: AuditStoreState) => state.auditError;
export const selectOverviewData = (state: AuditStoreState) => state.overviewData;
export const selectOverviewLoading = (state: AuditStoreState) => state.overviewLoading;
export const selectOverviewError = (state: AuditStoreState) => state.overviewError;
export const selectActionState = (actionId: string) => (state: AuditStoreState) => state.actionStates[actionId];

// ... existing code ...
// (Remove the following line)
// export type { Audit };
// ... existing code ... 