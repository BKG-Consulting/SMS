import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import { auditProgramService } from '@/api/auditProgramService';
import { createAuditPlan, fetchGeneralAuditNotificationDate } from '@/api/auditService';

export interface AuditPlanFormData {
  title: string;
  description: string;
  objectives: string[];
  scope: string[];
  criteria: string[];
  methods: string[];
  plannedStartDate?: string;
  plannedEndDate?: string;
  notes?: string;
  requirements?: string;
  timetable?: any[];
}

export interface AuditPlanDraft {
  auditId: string;
  formData: AuditPlanFormData;
  lastSaved: number;
  version: number;
}

export interface AuditPlanContext {
  audit: any;
  program: any;
  notificationDate: string | null;
  teamMembers: any[];
  teamLeader: any;
}

interface AuditPlanStoreState {
  // Current Context
  context: AuditPlanContext | null;
  contextLoading: boolean;
  contextError: string | null;
  contextLastFetched: number | null;
  
  // Form State
  formData: AuditPlanFormData;
  formErrors: Record<string, string>;
  isDirty: boolean;
  isSubmitting: boolean;
  
  // Draft Management
  drafts: Record<string, AuditPlanDraft>;
  autoSaveEnabled: boolean;
  autoSaveInterval: number;
  
  // Progress Tracking
  currentStep: number;
  totalSteps: number;
  stepCompletion: Record<number, boolean>;
  
  // Actions
  loadContext: (auditId: string, programId: string, accessToken: string) => Promise<void>;
  updateFormData: (updates: Partial<AuditPlanFormData>) => void;
  validateForm: () => boolean;
  submitPlan: (auditId: string, accessToken: string) => Promise<void>;
  saveDraft: (auditId: string) => void;
  loadDraft: (auditId: string) => void;
  clearDraft: (auditId: string) => void;
  setStep: (step: number) => void;
  markStepComplete: (step: number, complete: boolean) => void;
  resetForm: () => void;
  clearContext: () => void;
}

const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes
const AUTO_SAVE_INTERVAL = 30 * 1000; // 30 seconds

const initialFormData: AuditPlanFormData = {
  title: '',
  description: '',
  objectives: [],
  scope: [],
  criteria: [],
  methods: [],
  plannedStartDate: undefined,
  plannedEndDate: undefined,
  notes: '',
  requirements: '',
  timetable: []
};

export const useAuditPlanStore = create<AuditPlanStoreState>()(
  devtools(
    persist(
      (set, get) => ({
        // Initial State
        context: null,
        contextLoading: false,
        contextError: null,
        contextLastFetched: null,
        
        formData: initialFormData,
        formErrors: {},
        isDirty: false,
        isSubmitting: false,
        
        drafts: {},
        autoSaveEnabled: true,
        autoSaveInterval: AUTO_SAVE_INTERVAL,
        
        currentStep: 1,
        totalSteps: 5,
        stepCompletion: {},
        
        // Load context data (audit, program, notification date, team)
        loadContext: async (auditId: string, programId: string, accessToken: string) => {
          const state = get();
          const now = Date.now();
          
          // Check cache
          if (state.context && state.contextLastFetched && 
              (now - state.contextLastFetched) < CACHE_DURATION) {
            return;
          }
          
          set({ contextLoading: true, contextError: null });
          
          try {
            // Fetch audit and program data in parallel
            const [auditResponse, programResponse, notificationResponse] = await Promise.all([
              auditProgramService.getAuditById(auditId),
              auditProgramService.getAuditProgramById(programId),
              fetchGeneralAuditNotificationDate(auditId, accessToken).catch(() => ({ date: null }))
            ]);
            
            const audit = auditResponse.audit;
            const program = programResponse.auditProgram;
            const notificationDate = notificationResponse.date ? 
              new Date(notificationResponse.date).toLocaleDateString() : null;
            
            // Extract team information
            const teamMembers = audit?.teamMembers?.filter((tm: any) => tm.role === 'TEAM_MEMBER') || [];
            const teamLeader = audit?.teamMembers?.find((tm: any) => tm.role === 'TEAM_LEADER');
            
            // Auto-populate form with audit data
            const populatedFormData: AuditPlanFormData = {
              ...initialFormData,
              description: program?.title || '',
              objectives: audit?.objectives || [],
              scope: audit?.scope || [],
              criteria: audit?.criteria || [],
              methods: audit?.methods || [],
              plannedStartDate: audit?.auditDateFrom,
              plannedEndDate: audit?.auditDateTo,
            };
            
            set({
              context: {
                audit,
                program,
                notificationDate,
                teamMembers,
                teamLeader
              },
              contextLastFetched: now,
              formData: populatedFormData,
              contextLoading: false
            });
            
            // Load draft if exists
            const draft = get().drafts[auditId];
            if (draft) {
              set({ formData: draft.formData });
            }
            
          } catch (error: any) {
            set({
              contextError: error.message || 'Failed to load audit context',
              contextLoading: false
            });
            throw error;
          }
        },
        
        // Update form data
        updateFormData: (updates: Partial<AuditPlanFormData>) => {
          set(state => ({
            formData: { ...state.formData, ...updates },
            isDirty: true,
            formErrors: {} // Clear errors when user makes changes
          }));
          
          // Auto-save if enabled
          const { autoSaveEnabled, context } = get();
          if (autoSaveEnabled && context?.audit?.id) {
            setTimeout(() => {
              get().saveDraft(context.audit.id);
            }, 1000); // Debounce auto-save
          }
        },
        
        // Validate form
        validateForm: () => {
          const { formData } = get();
          const errors: Record<string, string> = {};
          
          if (!formData.description.trim()) {
            errors.description = 'Description is required';
          }
          
          if (!formData.objectives.length || formData.objectives.every(obj => !obj.trim())) {
            errors.objectives = 'At least one objective is required';
          }
          
          if (!formData.scope.length || formData.scope.every(scope => !scope.trim())) {
            errors.scope = 'At least one scope item is required';
          }
          
          if (!formData.criteria.length || formData.criteria.every(criteria => !criteria.trim())) {
            errors.criteria = 'At least one criterion is required';
          }
          
          if (!formData.methods.length || formData.methods.every(method => !method.trim())) {
            errors.methods = 'At least one method is required';
          }
          
          set({ formErrors: errors });
          return Object.keys(errors).length === 0;
        },
        
        // Submit audit plan
        submitPlan: async (auditId: string, accessToken: string) => {
          const { formData, validateForm } = get();
          if (!validateForm()) {
            throw new Error('Please fix validation errors before submitting');
          }
          set({ isSubmitting: true });
          try {
            const auditPlan = await createAuditPlan(auditId, {
              title: formData.title || `Audit Plan for ${get().context?.audit?.auditNo}`,
              description: formData.description,
              objectives: formData.objectives.filter(obj => obj.trim()),
              scope: formData.scope.filter(scope => scope.trim()),
              criteria: formData.criteria.filter(criteria => criteria.trim()),
              methods: formData.methods.filter(method => method.trim()),
              plannedStartDate: formData.plannedStartDate,
              plannedEndDate: formData.plannedEndDate,
              notes: formData.notes,
              requirements: formData.requirements,
              timetable: formData.timetable || [] // Allow empty timetable initially
            }, accessToken);
            // Clear draft after successful submission
            get().clearDraft(auditId);
            set({
              isSubmitting: false,
              isDirty: false
            });
            return auditPlan;
          } catch (error) {
            set({ isSubmitting: false });
            throw error;
          }
        },
        
        // Save draft
        saveDraft: (auditId: string) => {
          const { formData } = get();
          const draft: AuditPlanDraft = {
            auditId,
            formData,
            lastSaved: Date.now(),
            version: (get().drafts[auditId]?.version || 0) + 1
          };
          
          set(state => ({
            drafts: { ...state.drafts, [auditId]: draft },
            isDirty: false
          }));
        },
        
        // Load draft
        loadDraft: (auditId: string) => {
          const draft = get().drafts[auditId];
          if (draft) {
            set({ formData: draft.formData });
          }
        },
        
        // Clear draft
        clearDraft: (auditId: string) => {
          set(state => {
            const newDrafts = { ...state.drafts };
            delete newDrafts[auditId];
            return { drafts: newDrafts };
          });
        },
        
        // Set current step
        setStep: (step: number) => {
          set({ currentStep: Math.max(1, Math.min(step, get().totalSteps)) });
        },
        
        // Mark step as complete
        markStepComplete: (step: number, complete: boolean) => {
          set(state => ({
            stepCompletion: { ...state.stepCompletion, [step]: complete }
          }));
        },
        
        // Reset form
        resetForm: () => {
          set({
            formData: initialFormData,
            formErrors: {},
            isDirty: false,
            currentStep: 1,
            stepCompletion: {}
          });
        },
        
        // Clear context
        clearContext: () => {
          set({
            context: null,
            contextLastFetched: null,
            contextError: null
          });
        }
      }),
      {
        name: 'audit-plan-store',
        partialize: (state) => ({
          drafts: state.drafts,
          autoSaveEnabled: state.autoSaveEnabled,
          autoSaveInterval: state.autoSaveInterval
        })
      }
    )
  )
); 