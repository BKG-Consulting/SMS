// Type guard utilities for runtime type checking
// These help reduce 'any' usage and improve type safety

import {
  User,
  Audit,
  Document,
  PlanningMeeting,
  Finding,
  NonConformity,
  CorrectiveAction,
  Checklist,
  Message,
  Notification,
  ApiResponse,
  AuditTeamMember,
  RawAuditTeamMember
} from '@/types/common';
import { AuditProgram } from '@/types/audit';

// ===== BASIC TYPE GUARDS =====
export const isString = (value: unknown): value is string => {
  return typeof value === 'string';
};

export const isNumber = (value: unknown): value is number => {
  return typeof value === 'number' && !isNaN(value);
};

export const isBoolean = (value: unknown): value is boolean => {
  return typeof value === 'boolean';
};

export const isObject = (value: unknown): value is Record<string, unknown> => {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
};

export const isArray = (value: unknown): value is unknown[] => {
  return Array.isArray(value);
};

export const isDate = (value: unknown): value is Date => {
  return value instanceof Date;
};

export const isDateString = (value: unknown): value is string => {
  if (!isString(value)) return false;
  const date = new Date(value);
  return !isNaN(date.getTime());
};

// ===== TEAM MEMBER ROLE VALIDATION =====
export const isValidTeamMemberRole = (role: string): role is 'TEAM_LEADER' | 'TEAM_MEMBER' => {
  return role === 'TEAM_LEADER' || role === 'TEAM_MEMBER';
};

export const convertToTeamMemberRole = (role: string): 'TEAM_LEADER' | 'TEAM_MEMBER' => {
  if (isValidTeamMemberRole(role)) {
    return role;
  }
  // Default fallback - you might want to log this or handle it differently
  console.warn(`Invalid team member role: ${role}, defaulting to TEAM_MEMBER`);
  return 'TEAM_MEMBER';
};

// ===== TEAM MEMBER CONVERSION UTILITIES =====
export const convertRawTeamMember = (raw: RawAuditTeamMember): AuditTeamMember => {
  return {
    id: raw.id,
    userId: raw.userId,
    role: (raw.role === 'TEAM_LEADER' ? 'TEAM_LEADER' : 'TEAM_MEMBER'),
    appointedAt: raw.appointedAt,
    status: (raw.status as 'PENDING' | 'ACCEPTED' | 'DECLINED') ?? 'PENDING',
    responseAt: raw.responseAt,
    declineReason: raw.declineReason,
    user: raw.user,
  };
};

export const convertRawTeamMembers = (rawMembers: RawAuditTeamMember[]): AuditTeamMember[] => {
  return rawMembers.map(convertRawTeamMember);
};

export const safeConvertTeamMembers = (members: unknown): AuditTeamMember[] => {
  if (!isArray(members)) return [];
  
  return members
    .filter((member): member is RawAuditTeamMember => {
      if (!isObject(member)) return false;
      const m = member as unknown as RawAuditTeamMember;
      return isString(m.id) && 
             isString(m.userId) && 
             isString(m.role) && 
             isUser(m.user);
    })
    .map(convertRawTeamMember);
};

// ===== USER TYPE GUARDS =====
export const isUser = (value: unknown): value is User => {
  if (!isObject(value)) return false;
  const user = value as unknown as User;
  return isString(user.id) &&
         isString(user.firstName) &&
         isString(user.lastName) &&
         isString(user.email);
};

export const isUserArray = (value: unknown): value is User[] => {
  return isArray(value) && value.every(isUser);
};

// ===== AUDIT TYPE GUARDS =====
export const isAudit = (value: unknown): value is Audit => {
  if (!isObject(value)) return false;
  const audit = value as unknown as Audit;
  return isString(audit.id) &&
         isNumber(audit.auditNo) &&
         isString(audit.type) &&
         isArray(audit.objectives) &&
         isArray(audit.scope) &&
         isArray(audit.criteria) &&
         isArray(audit.methods) &&
         isString(audit.status) &&
         isString(audit.auditProgramId) &&
         isString(audit.tenantId);
};

export const isAuditArray = (value: unknown): value is Audit[] => {
  return isArray(value) && value.every(isAudit);
};

export const isAuditProgram = (value: unknown): value is AuditProgram => {
  if (!isObject(value)) return false;
  const program = value as unknown as AuditProgram;
  return isString(program.id) &&
         isString(program.title) &&
         isString(program.objectives) &&
         isString(program.status) &&
         isString(program.tenantId) &&
         isString(program.createdById);
};

export const isAuditProgramArray = (value: unknown): value is AuditProgram[] => {
  return isArray(value) && value.every(isAuditProgram);
};

// ===== DOCUMENT TYPE GUARDS =====
export const isDocument = (value: unknown): value is Document => {
  if (!isObject(value)) return false;
  const doc = value as unknown as Document;
  return isString(doc.id) &&
         isString(doc.title) &&
         isString(doc.type) &&
         isString(doc.status) &&
         isString(doc.tenantId) &&
         isString(doc.ownerId);
};

export const isDocumentArray = (value: unknown): value is Document[] => {
  return isArray(value) && value.every(isDocument);
};

// ===== PLANNING MEETING TYPE GUARDS =====
export const isPlanningMeeting = (value: unknown): value is PlanningMeeting => {
  if (!isObject(value)) return false;
  const meeting = value as unknown as PlanningMeeting;
  return isString(meeting.id) &&
         isString(meeting.auditId) &&
         isString(meeting.scheduledAt) &&
         isString(meeting.status) &&
         isString(meeting.type) &&
         isBoolean(meeting.archived);
};

export const isPlanningMeetingArray = (value: unknown): value is PlanningMeeting[] => {
  return isArray(value) && value.every(isPlanningMeeting);
};

// ===== FINDING TYPE GUARDS =====
export const isFinding = (value: unknown): value is Finding => {
  if (!isObject(value)) return false;
  const finding = value as unknown as Finding;
  return isString(finding.id) &&
         isString(finding.auditId) &&
         isString(finding.title) &&
         isString(finding.criteria) &&
         isString(finding.department) &&
         isString(finding.status) &&
         isBoolean(finding.reviewed);
};

export const isFindingArray = (value: unknown): value is Finding[] => {
  return isArray(value) && value.every(isFinding);
};

// ===== NON-CONFORMITY TYPE GUARDS =====
export const isNonConformity = (value: unknown): value is NonConformity => {
  if (!isObject(value)) return false;
  const nonConformity = value as unknown as NonConformity;
  return isString(nonConformity.id) &&
         isString(nonConformity.auditPlanId) &&
         isString(nonConformity.title) &&
         isString(nonConformity.description) &&
         isString(nonConformity.type) &&
         isString(nonConformity.severity) &&
         isString(nonConformity.status);
};

export const isNonConformityArray = (value: unknown): value is NonConformity[] => {
  return isArray(value) && value.every(isNonConformity);
};

// ===== CORRECTIVE ACTION TYPE GUARDS =====
export const isCorrectiveAction = (value: unknown): value is CorrectiveAction => {
  if (!isObject(value)) return false;
  const action = value as unknown as CorrectiveAction;
  return isString(action.id) &&
         isString(action.auditPlanId) &&
         isString(action.title) &&
         isString(action.description) &&
         isString(action.actionType) &&
         isString(action.priority) &&
         isString(action.status) &&
         isNumber(action.progress);
};

export const isCorrectiveActionArray = (value: unknown): value is CorrectiveAction[] => {
  return isArray(value) && value.every(isCorrectiveAction);
};

// ===== CHECKLIST TYPE GUARDS =====
export const isChecklist = (value: unknown): value is Checklist => {
  if (!isObject(value)) return false;
  const checklist = value as unknown as Checklist;
  return isString(checklist.id) &&
         isString(checklist.auditPlanId) &&
         isString(checklist.title) &&
         isString(checklist.type) &&
         isString(checklist.status);
};

export const isChecklistArray = (value: unknown): value is Checklist[] => {
  return isArray(value) && value.every(isChecklist);
};

// ===== MESSAGE TYPE GUARDS =====
export const isMessage = (value: unknown): value is Message => {
  if (!isObject(value)) return false;
  const message = value as unknown as Message;
  return isString(message.id) &&
         isString(message.senderId) &&
         isString(message.recipientId) &&
         isString(message.tenantId) &&
         isString(message.subject) &&
         isString(message.body) &&
         isBoolean(message.isRead);
};

export const isMessageArray = (value: unknown): value is Message[] => {
  return isArray(value) && value.every(isMessage);
};

// ===== NOTIFICATION TYPE GUARDS =====
export const isNotification = (value: unknown): value is Notification => {
  if (!isObject(value)) return false;
  const notification = value as unknown as Notification;
  return isString(notification.id) &&
         isString(notification.type) &&
         isString(notification.title) &&
         isString(notification.message) &&
         isString(notification.tenantId) &&
         isString(notification.targetUserId) &&
         isBoolean(notification.isRead);
};

export const isNotificationArray = (value: unknown): value is Notification[] => {
  return isArray(value) && value.every(isNotification);
};

// ===== API RESPONSE TYPE GUARDS =====
export const isApiResponse = <T>(value: unknown): value is ApiResponse<T> => {
  return isObject(value) &&
    isBoolean((value as unknown as ApiResponse<T>).success);
};

export const isPaginatedResponse = <T>(value: unknown): value is { data: T[]; pagination: any } => {
  return isObject(value) && 
    isArray((value as any).data) &&
    isObject((value as any).pagination);
};

// ===== ERROR TYPE GUARDS =====
export const isError = (value: unknown): value is Error => {
  return value instanceof Error;
};

export const isErrorWithMessage = (value: unknown): value is { message: string } => {
  return isObject(value) && isString((value as any).message);
};

// ===== UTILITY FUNCTIONS =====
export const safeString = (value: unknown): string => {
  return isString(value) ? value : '';
};

export const safeNumber = (value: unknown): number => {
  return isNumber(value) ? value : 0;
};

export const safeBoolean = (value: unknown): boolean => {
  return isBoolean(value) ? value : false;
};

export const safeArray = <T>(value: unknown, guard: (item: unknown) => item is T): T[] => {
  return isArray(value) ? value.filter(guard) : [];
};

export const safeObject = (value: unknown): Record<string, unknown> => {
  return isObject(value) ? value : {};
};

export const safeDate = (value: unknown): Date | null => {
  if (isDate(value)) return value;
  if (isDateString(value)) return new Date(value);
  return null;
};

// ===== VALIDATION HELPERS =====
export const validateRequired = (value: unknown, fieldName: string): string | null => {
  if (value === null || value === undefined || value === '') {
    return `${fieldName} is required`;
  }
  return null;
};

export const validateEmail = (value: unknown): string | null => {
  if (!isString(value)) return 'Email must be a string';
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(value)) return 'Invalid email format';
  return null;
};

export const validateUrl = (value: unknown): string | null => {
  if (!isString(value)) return 'URL must be a string';
  try {
    new URL(value);
    return null;
  } catch {
    return 'Invalid URL format';
  }
};

export const validateMinLength = (value: unknown, minLength: number, fieldName: string): string | null => {
  if (!isString(value)) return `${fieldName} must be a string`;
  if (value.length < minLength) {
    return `${fieldName} must be at least ${minLength} characters long`;
  }
  return null;
};

export const validateMaxLength = (value: unknown, maxLength: number, fieldName: string): string | null => {
  if (!isString(value)) return `${fieldName} must be a string`;
  if (value.length > maxLength) {
    return `${fieldName} must be no more than ${maxLength} characters long`;
  }
  return null;
};

// ===== TYPE ASSERTION HELPERS =====
export const assertIsUser = (value: unknown): User => {
  if (!isUser(value)) {
    throw new Error('Value is not a valid User object');
  }
  return value;
};

export const assertIsAudit = (value: unknown): Audit => {
  if (!isAudit(value)) {
    throw new Error('Value is not a valid Audit object');
  }
  return value;
};

export const assertIsDocument = (value: unknown): Document => {
  if (!isDocument(value)) {
    throw new Error('Value is not a valid Document object');
  }
  return value;
};

// ===== ARRAY TYPE GUARDS =====
export const isStringArray = (value: unknown): value is string[] => {
  return isArray(value) && value.every(isString);
};

export const isNumberArray = (value: unknown): value is number[] => {
  return isArray(value) && value.every(isNumber);
};

export const isBooleanArray = (value: unknown): value is boolean[] => {
  return isArray(value) && value.every(isBoolean);
};

// ===== OPTIONAL TYPE GUARDS =====
export const isOptionalString = (value: unknown): value is string | undefined => {
  return value === undefined || isString(value);
};

export const isOptionalNumber = (value: unknown): value is number | undefined => {
  return value === undefined || isNumber(value);
};

export const isOptionalBoolean = (value: unknown): value is boolean | undefined => {
  return value === undefined || isBoolean(value);
};

export const isOptionalDate = (value: unknown): value is Date | undefined => {
  return value === undefined || isDate(value);
}; 