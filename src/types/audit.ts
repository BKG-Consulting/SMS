// Audit Types
export interface AuditDates {
  startDate: string;
  endDate: string;
}

export interface TeamAppointment {
  appointmentDate: string;
  teamLeaderId?: string;
  teamMemberIds?: string[];
}

export interface Audit {
  id: string;
  auditNumber: string;
  scope: string[];
  specificAuditObjective: string[];
  methods: string[];
  criteria: string[];
  auditDateFrom: string;
  auditDateTo: string;
  teamLeaderDate: string;
  teamLeaderId: string;
  teamMemberIds: string[];
  teamMembersDate: string;
  followUpDateFrom: string;
  followUpDateTo: string;
  managementReviewDateFrom: string;
  managementReviewDateTo: string;
}

export interface AuditProgram {
  id: string;
  name: string;
  auditProgramObjective: string;
  status: string;
  startDate: string;
  endDate: string;
  tenantId?: string;
  createdBy?: string;
  audits: Audit[];
}

// API Types
export interface SaveAuditDatesPayload {
  auditDates?: {
    startDate: string;
    endDate: string;
  };
  teamLeaderAppointment?: {
    appointmentDate: string;
    teamLeaderId: string;
  };
  teamMemberAppointments?: Array<{
    appointmentDate: string;
    teamMemberIds: string[];
  }>;
  followUpDates?: {
    startDate: string;
    endDate: string;
  };
  managementReviewDates?: {
    startDate: string;
    endDate: string;
  };
}

export interface CreateAuditPayload {
  auditNumber: string;
  scope: string[];
  specificAuditObjectives: string[];
  methods: string[];
  criteria: string[];
}

// Validation Types
export interface AuditValidationResult {
  isValid: boolean;
  errors: {
    hasId: boolean;
    hasScopeOrObjective: boolean;
    hasAuditDates: boolean;
    hasMethods: boolean;
    hasCriteria: boolean;
  };
  errorMessages: string[];
}

// Context Types
export interface AuditProgramState {
  program: AuditProgram | null;
  loading: boolean;
  error: string | null;
  success: string | null;
}

export type AuditProgramAction =
  | { type: 'SET_PROGRAM'; payload: AuditProgram }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'SET_SUCCESS'; payload: string | null }
  | { type: 'UPDATE_AUDIT'; payload: { index: number; data: Partial<Audit> } }
  | { type: 'CLEAR_MESSAGES' };

export interface ActionStatus {
  [id: string]: {
    loading?: boolean;
    error?: string | null;
    success?: string;
    action?: "approve" | "reject" | "submit" | "archive";
  };
}

export interface User {
  primaryRole: string;
}

// --- AUDIT CHECKLIST TYPES ---

export interface Checklist {
  id: string;
  auditPlanId: string;
  createdById: string;
  title: string;
  description?: string;
  type: ChecklistType;
  department?: string;
  status: ChecklistStatus;
  items: ChecklistItem[];
  createdBy?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface ChecklistItem {
  id: string;
  checklistId: string;
  completedById?: string;
  title: string;
  description?: string;
  clauseNumber?: string;
  isRequired: boolean;
  order: number;
  completed: boolean;
  completedAt?: string;
  notes?: string;
  evidence?: string;
  attachments: string[];
  completedBy?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  createdAt: string;
  updatedAt: string;
}

export type ChecklistType = 
  | 'PRE_AUDIT'
  | 'DURING_AUDIT'
  | 'POST_AUDIT'
  | 'COMPLIANCE'
  | 'DEPARTMENT_SPECIFIC'
  | 'ISO_CLAUSE'
  | 'GENERAL';

export type ChecklistStatus = 
  | 'ACTIVE'
  | 'COMPLETED'
  | 'ARCHIVED'
  | 'CANCELLED';

export interface ChecklistProgress {
  totalItems: number;
  completedItems: number;
  requiredItems: number;
  completedRequiredItems: number;
  progress: number;
  requiredProgress: number;
  isComplete: boolean;
}

export interface CreateChecklistData {
  title: string;
  description?: string;
  type: ChecklistType;
  department?: string;
}

export interface UpdateChecklistData {
  title?: string;
  description?: string;
  type?: ChecklistType;
  department?: string;
  status?: ChecklistStatus;
}

export interface CreateChecklistItemData {
  title: string;
  description?: string;
  clauseNumber?: string;
  isRequired?: boolean;
  order?: number;
}

export interface UpdateChecklistItemData {
  title?: string;
  description?: string;
  clauseNumber?: string;
  isRequired?: boolean;
  order?: number;
}

export interface CompleteChecklistItemData {
  completed: boolean;
  notes?: string;
  evidence?: string;
  attachments?: string[];
}

// --- BACKEND STRUCTURE TYPES FOR AUDIT PLAN CREATION ---

export interface BackendAuditTeamMember {
  id: string;
  role: string; // "TEAM_LEADER" | "TEAM_MEMBER"
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
}

export interface BackendAudit {
  id: string;
  auditNo: number;
  type: string;
  objectives: string[];
  scope: string[];
  criteria: string[];
  methods: string[];
  auditDateFrom?: string | null;
  auditDateTo?: string | null;
  auditProgramId: string;
  auditProgram?: {
    id: string;
    title: string;
    status: string;
  };
  teamMembers: BackendAuditTeamMember[];
}

export interface BackendAuditProgram {
  id: string;
  title: string;
  status: string;
}

// --- AUDIT FINDINGS TYPES ---
export type FindingCategory = 'COMPLIANCE' | 'IMPROVEMENT' | 'NON_CONFORMITY';

export interface Finding {
  id: string;
  auditId: string;
  department: string;
  sn: number;
  finding: string;
  criteria: string;
  status: FindingStatus;
  hodFeedback?: string;
  category?: FindingCategory;
  reviewed?: boolean;
  reviewedAt?: string;
  categorizationFinished?: boolean;
  categorizationFinishedAt?: string;
  createdBy?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  createdAt: string;
  updatedAt: string;
}

// Update or add this type to include all statuses used in the UI
export type FindingStatus = "PENDING" | "UNDER_REVIEW" | "ACCEPTED" | "REFUSED";

// If you have a Finding interface, update its status property:
// export interface Finding {
//   ...
//   status: FindingStatus;
//   ...
// }

// --- CORRECTIVE ACTION TYPES ---
export interface AppropriatenessReview {
  auditorId: string;
  response: string;
  comment?: string;
  respondedAt: string;
  auditor?: {
    firstName: string;
    lastName: string;
    email: string;
  };
}

export type FollowUpActionStatus = 'ACTION_FULLY_COMPLETED' | 'ACTION_PARTIALLY_COMPLETED' | 'NO_ACTION_TAKEN';

export interface FollowUpAction {
  action?: string;
  status: string;
  updatedAt: string;
  updatedBy: string;
  auditor?: {
    firstName: string;
    lastName: string;
    email: string;
  };
}

export interface ActionEffectiveness {
  status: string;
  details: string;
  response: string;
  auditorId: string;
  reviewedAt: string;
  auditorName?: string;
  auditor?: {
    firstName: string;
    lastName: string;
    email: string;
  };
}

export interface CorrectiveAction {
  id: string;
  nonConformityId: string;
  createdById: string;
  title: string;
  description: string;
  actionType: string;
  priority: string;
  status: string; // e.g., 'OPEN', 'IN_PROGRESS', etc.
  correctionRequirement?: any;
  proposedAction?: any;
  dueDate?: string;
  assignedTo?: string;
  auditNo?: string;
  appropriatenessReview?: AppropriatenessReview;
  followUpAction?: FollowUpAction;
  actionEffectiveness?: ActionEffectiveness;
  mrNotified?: boolean;
  // Add more fields as needed
}