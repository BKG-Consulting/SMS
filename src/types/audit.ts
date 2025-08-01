// ===== AUDIT MANAGEMENT TYPES =====

export interface AuditTeamMember {
  id: string;
  userId: string;
  role: 'TEAM_LEADER' | 'TEAM_MEMBER';
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED';
  appointedAt: string;
  responseAt?: string;
  declineReason?: string;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
}

export interface Audit {
  id: string;
  auditNo: number;
  type: string;
  objectives: string[];
  scope: string[];
  criteria: string[];
  methods: string[];
  status: 'DRAFT' | 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  auditDateFrom?: string;
  auditDateTo?: string;
  teamLeaderAppointmentDate?: string;
  teamMemberAppointmentDate?: string;
  followUpDateFrom?: string;
  followUpDateTo?: string;
  managementReviewDateFrom?: string;
  managementReviewDateTo?: string;
  generalNotificationSentAt?: string;
  generalNotificationSentBy?: string;
  auditProgramId: string;
  createdAt: string;
  updatedAt: string;
  teamMembers: AuditTeamMember[];
  auditProgram?: {
    id: string;
    title: string;
    status: string;
  };
}

export interface AuditProgram {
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
  createdBy?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  approvedBy?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  tenant?: {
    id: string;
    name: string;
  };
  audits?: Audit[];
}

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  roles: Array<{
    id: string;
    name: string;
  }>;
  tenantId: string;
}

export interface AuditManagementState {
  audit: Audit | null;
  program: AuditProgram | null;
  isLoading: boolean;
  error: string | null;
  hasFetched: boolean;
}

export interface AuditManagementActions {
  setAudit: (audit: Audit | null) => void;
  setProgram: (program: AuditProgram | null) => void;
  setIsLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setHasFetched: (fetched: boolean) => void;
  clearState: () => void;
  refreshData: () => Promise<void>;
}

export interface AuditManagementProps {
  params: {
    programId: string;
    auditId: string;
  };
  initialAudit: Audit;
  initialProgram: AuditProgram;
}

export interface UserPermissions {
  isMR: boolean;
  isPrincipal: boolean;
  isTeamLeader: boolean;
  canEditAudit: boolean;
  canManageTeam: boolean;
  isUnderReview: boolean;
  hasPendingAppointment: boolean;
}

export interface AuditValidation {
  isValid: boolean;
  hasObjectives: boolean;
  hasScope: boolean;
  hasCriteria: boolean;
  hasMethods: boolean;
  hasDates: boolean;
}

// ===== API RESPONSE TYPES =====

export interface ApiResponse<T> {
  message: string;
  data?: T;
  error?: string;
}

export interface AuditApiResponse extends ApiResponse<Audit> {
  audit: Audit;
}

export interface ProgramApiResponse extends ApiResponse<AuditProgram> {
  auditProgram: AuditProgram;
}

export interface AuditsApiResponse extends ApiResponse<Audit[]> {
  audits: Audit[];
}

// ===== FORM TYPES =====

export interface AuditUpdateData {
  type?: string;
  objectives?: string[];
  scope?: string[];
  criteria?: string[];
  methods?: string[];
  auditDateFrom?: string;
  auditDateTo?: string;
}

export interface TeamMemberData {
  userId: string;
  role: 'TEAM_LEADER' | 'TEAM_MEMBER';
}

export interface AppointmentResponse {
  status: 'ACCEPTED' | 'DECLINED';
  declineReason?: string;
}

// ===== SOCKET TYPES =====

export interface SocketMessage {
  type: string;
  data: any;
  timestamp: string;
}

export interface TeamAppointmentResponse {
  auditId: string;
  userId: string;
  status: 'ACCEPTED' | 'DECLINED';
  declineReason?: string;
  respondedAt: string;
  teamMember: AuditTeamMember;
}

// ===== CORRECTIVE ACTION TYPES =====

export interface CorrectionRequirement {
  area: string;
  requirement: string;
  evidence: string;
  category: string;
  auditor: string;
}

export interface ProposedAction {
  rootCause: string;
  correction: string;
  correctiveAction: string;
  completionDate?: string;
  auditee: string;
}

export interface AppropriatenessReview {
  response: 'YES' | 'NO';
  comment?: string;
  auditorId?: string;
  auditor?: {
    firstName: string;
    lastName: string;
  };
}

export interface FollowUpAction {
  action: string;
  status: string;
  auditor?: {
    firstName: string;
    lastName: string;
  };
}

export interface ActionEffectiveness {
  response: string;
  details: string;
  status: string;
  auditor?: {
    firstName: string;
    lastName: string;
  };
}

export interface CorrectiveAction {
  id: string;
  nonConformityId: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'VERIFIED' | 'CLOSED';
  correctionRequirement?: CorrectionRequirement;
  proposedAction?: ProposedAction;
  appropriatenessReview?: AppropriatenessReview;
  followUpAction?: FollowUpAction;
  actionEffectiveness?: ActionEffectiveness;
  mrNotified?: boolean;
  createdAt: string;
  updatedAt: string;
}

// ===== FINDING TYPES =====

export type FindingCategory = 'MAJOR' | 'MINOR' | 'OBSERVATION';

export interface Finding {
  id: string;
  auditId: string;
  title: string;
  description?: string;
  finding?: string; // Mapped from title/description
  criteria: string;
  department: string;
  status: 'PENDING' | 'UNDER_REVIEW' | 'ACCEPTED' | 'REFUSED';
  reviewed: boolean;
  category?: FindingCategory;
  categorizationFinished?: boolean;
  hodFeedback?: string;
  attachments?: string[];
  createdAt: string;
  updatedAt: string;
  createdById: string;
}