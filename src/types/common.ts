// Common types used throughout the application
// This file centralizes type definitions to reduce 'any' usage and improve type safety

// ===== USER & AUTHENTICATION TYPES =====
export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  primaryRole?: string;
  department?: {
    id: string;
    name: string;
    code?: string;
  };
  roles?: Array<{
    id: string;
    name: string;
  }>;
  createdAt?: string;
  updatedAt?: string;
}

export interface UserRole {
  id: string;
  name: string;
  description?: string;
}

// ===== AUDIT TYPES =====
export interface Audit {
  id: string;
  auditNo: number;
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
  tenantId: string;
  createdAt: string;
  updatedAt: string;
  teamMembers?: AuditTeamMember[];
  auditProgram?: {
    id: string;
    title: string;
    status: string;
  };
}

export interface AuditTeamMember {
  id: string;
  userId: string;
  role: 'TEAM_LEADER' | 'TEAM_MEMBER';
  appointedAt?: string;
  status?: 'PENDING' | 'ACCEPTED' | 'DECLINED';
  responseAt?: string;
  declineReason?: string;
  user: User;
}

// Raw team member data from API (before type conversion)
export interface RawAuditTeamMember {
  id: string;
  userId: string;
  role: string; // API returns string, not union type
  appointedAt?: string;
  status?: string;
  responseAt?: string;
  declineReason?: string;
  user: User;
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
  createdBy?: User;
  approvedBy?: User;
  tenant?: {
    id: string;
    name: string;
  };
  audits?: Audit[];
}

// ===== DOCUMENT TYPES =====
export interface Document {
  id: string;
  title: string;
  description?: string;
  type: string;
  status: 'DRAFT' | 'UNDER_REVIEW' | 'SUBMITTED' | 'APPROVED' | 'REJECTED' | 'PUBLISHED' | 'OBSOLETE';
  tenantId: string;
  ownerId: string;
  currentVersionId?: string | null;
  auditId?: string;
  createdAt: string;
  updatedAt: string;
  currentVersion?: DocumentVersion;
  owner?: User;
  audit?: {
    id: string;
    teamMembers?: AuditTeamMember[];
  };
}

export interface DocumentVersion {
  id: string;
  documentId: string;
  version: number;
  fileUrl: string;
  s3Key?: string;
  createdById: string;
  createdAt: string;
  changeRequestId?: string | null;
}

export interface DocumentChangeRequest {
  id: string;
  documentId: string;
  requestedById: string;
  clauseNumber: string;
  currentClause: string;
  proposedChange: string;
  justification: string;
  status: 'UNDER_REVIEW' | 'HOD_APPROVED' | 'APPROVED' | 'REJECTED' | 'VERIFICATION_DECLINED' | 'APPLIED';
  createdAt: string;
  updatedAt: string;
  requestedBy: User;
  document?: Document;
  approvals?: ChangeRequestApproval[];
}

export interface ChangeRequestApproval {
  id: string;
  changeRequestId: string;
  status: 'APPROVED' | 'REJECTED';
  comment?: string;
  approvedById: string;
  approvedBy: User;
  role: UserRole;
  createdAt: string;
}

// ===== PLANNING MEETING TYPES =====
export interface PlanningMeeting {
  id: string;
  auditId: string;
  scheduledAt: string;
  scheduledAtLocal?: string;
  timeZone?: string;
  notes?: string;
  status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  type: 'PLANNING' | 'OPENING' | 'CLOSING' | 'MANAGEMENT_REVIEW';
  archived: boolean;
  createdAt: string;
  updatedAt: string;
  createdBy?: User;
  audit?: Audit;
  attendances?: MeetingAttendance[];
  agendas?: MeetingAgenda[];
}

export interface MeetingAttendance {
  id: string;
  meetingId: string;
  userId: string;
  present: boolean;
  remarks?: string;
  joinedAt?: string;
  user: User;
}

export interface MeetingAgenda {
  id: string;
  meetingId: string;
  agendaText: string;
  order: number;
  createdAt: string;
}

// ===== FINDING & NON-CONFORMITY TYPES =====
export interface Finding {
  id: string;
  auditId: string;
  title: string;
  description?: string;
  criteria: string;
  department: string;
  status: 'PENDING' | 'ACCEPTED' | 'REFUSED';
  reviewed: boolean;
  category?: string;
  categorizationFinished?: boolean;
  hodFeedback?: string;
  attachments?: string[];
  createdAt: string;
  updatedAt: string;
  audit?: Audit;
}

export interface NonConformity {
  id: string;
  auditPlanId: string;
  findingId?: string;
  title: string;
  description: string;
  clauseNumber?: string;
  type: string;
  severity: string;
  rootCause?: string;
  status: 'OPEN' | 'CLOSED';
  createdById: string;
  createdAt: string;
  updatedAt: string;
  finding?: Finding;
  createdBy?: User;
}

export interface CorrectiveAction {
  id: string;
  auditPlanId: string;
  nonConformityId?: string;
  title: string;
  description: string;
  actionType: string;
  priority: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'OVERDUE';
  progress: number;
  assignedToId?: string;
  dueDate?: string;
  completedDate?: string;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  assignedTo?: User;
  createdBy?: User;
  nonConformity?: NonConformity;
}

// ===== CHECKLIST TYPES =====
export interface Checklist {
  id: string;
  auditPlanId: string;
  title: string;
  description?: string;
  type: string;
  department?: string;
  status: 'ACTIVE' | 'INACTIVE';
  createdById: string;
  createdAt: string;
  updatedAt: string;
  createdBy?: User;
  items?: ChecklistItem[];
  assignees?: ChecklistAssignee[];
}

export interface ChecklistItem {
  id: string;
  checklistId: string;
  title: string;
  description?: string;
  clauseNumber?: string;
  isRequired: boolean;
  order: number;
  completed: boolean;
  completedById?: string;
  completedAt?: string;
  notes?: string;
  evidence?: string;
  attachments?: string[];
  completedBy?: User;
}

export interface ChecklistAssignee {
  id: string;
  checklistId: string;
  userId: string;
  user: User;
}

// ===== CHECKLIST ENUMS =====
export type ChecklistType = 'PRE_AUDIT' | 'DURING_AUDIT' | 'POST_AUDIT' | 'COMPLIANCE' | 'DEPARTMENT_SPECIFIC' | 'ISO_CLAUSE' | 'GENERAL';
export type ChecklistStatus = 'ACTIVE' | 'COMPLETED' | 'ARCHIVED' | 'CANCELLED';

// ===== CHECKLIST PROGRESS =====
export interface ChecklistProgress {
  totalItems: number;
  completedItems: number;
  requiredItems: number;
  completedRequiredItems: number;
  progress: number;
  requiredProgress: number;
  isComplete: boolean;
}

// ===== CHECKLIST FORM TYPES =====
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

export interface CompleteChecklistItemData {
  completed: boolean;
  notes?: string;
  evidence?: string;
  attachments?: string[];
}

// ===== MESSAGE & NOTIFICATION TYPES =====
export interface Message {
  id: string;
  senderId: string;
  recipientId: string;
  tenantId: string;
  subject: string;
  body: string;
  isRead: boolean;
  isStarred?: boolean;
  isArchived?: boolean;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
  sender?: User;
  recipient?: User;
}

export interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  tenantId: string;
  targetUserId: string;
  link?: string;
  metadata?: Record<string, any>;
  isRead: boolean;
  createdAt: string;
  updatedAt: string;
}

// ===== API RESPONSE TYPES =====
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// ===== FORM & UI TYPES =====
export interface FormField {
  name: string;
  label: string;
  type: 'text' | 'email' | 'password' | 'number' | 'tel' | 'url' | 'textarea' | 'select' | 'checkbox' | 'radio' | 'date' | 'file';
  required?: boolean;
  placeholder?: string;
  options?: Array<{ value: string; label: string }>;
  validation?: {
    validator: (value: any) => boolean;
    message: string;
  };
}

export interface TableColumn<T = any> {
  key: string;
  label: string;
  sortable?: boolean;
  render?: (value: any, record: T) => React.ReactNode;
  width?: string | number;
}

export interface TableAction<T = any> {
  key: string;
  label: string;
  icon?: React.ComponentType;
  onClick: (record: T) => void;
  variant?: 'default' | 'destructive' | 'outline';
  disabled?: (record: T) => boolean;
}

// ===== UTILITY TYPES =====
export type LoadingState = 'idle' | 'loading' | 'success' | 'error';

export interface RequestState {
  loading: boolean;
  error: string | null;
  lastFetched: number | null;
}

export interface ActionState {
  loading?: boolean;
  error?: string | null;
  success?: string;
  action?: 'create' | 'update' | 'delete' | 'commit' | 'approve' | 'reject';
}

export type StatusType = 'success' | 'error' | 'warning' | 'info';

// ===== ROLE-BASED ACCESS CONTROL =====
export type UserRoleType = 
  | 'SYSTEM_ADMIN' 
  | 'MR' 
  | 'Principal' 
  | 'HOD' 
  | 'AUDITOR' 
  | 'HOD_AUDITOR' 
  | 'STAFF';

export interface RolePermissions {
  canCreateAuditPrograms: boolean;
  canApproveAuditPrograms: boolean;
  canCreateAudits: boolean;
  canEditAudit: boolean;
  canAssignTeamMembers: boolean;
  canManageTeam: boolean;
  canReviewDocuments: boolean;
  canPublishDocuments: boolean;
  canSubmitChangeRequests: boolean;
  canApproveChangeRequests: boolean;
  canManageInstitutions: boolean;
  canViewAllDocuments: boolean;
  isPrincipal: boolean;
  isUnderReview: boolean;
  hasPendingAppointment: boolean;
}

// ===== TIME & DATE TYPES =====
export interface TimeRange {
  start: string;
  end: string;
}

export interface DateRange {
  from: Date;
  to: Date;
}

// ===== FILE & UPLOAD TYPES =====
export interface FileUpload {
  file: File;
  progress: number;
  status: 'pending' | 'uploading' | 'success' | 'error';
  error?: string;
  url?: string;
}

// ===== SOCKET & REAL-TIME TYPES =====
export interface SocketEvent {
  type: string;
  data: any;
  timestamp: number;
  userId?: string;
}

export interface RealTimeUpdate {
  entityType: 'audit' | 'document' | 'meeting' | 'finding' | 'notification';
  action: 'create' | 'update' | 'delete';
  entityId: string;
  data: any;
} 