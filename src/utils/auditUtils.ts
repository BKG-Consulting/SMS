import { Audit, AuditValidation, AuditProgram } from '@/types/audit';

const AUDIT_ORDER = [
  "1ST INTERNAL AUDIT",
  "1ST SURVEILLANCE AUDIT",
  "2ND INTERNAL AUDIT",
  "2ND SURVEILLANCE AUDIT",
  "3RD INTERNAL AUDIT",
  "RE-CERTIFICATION AUDIT",
];

/**
 * Transforms raw backend audit data into our frontend Audit model
 * (Assumes backend fields are already aligned, otherwise map here)
 */
export function transformAuditFromBackend(rawAudit: any): Audit {
  return {
    id: rawAudit.id || '',
    auditNo: rawAudit.auditNo || 0,
    type: rawAudit.type || '',
    objectives: Array.isArray(rawAudit.objectives) ? rawAudit.objectives : [],
    scope: Array.isArray(rawAudit.scope) ? rawAudit.scope : [],
    criteria: Array.isArray(rawAudit.criteria) ? rawAudit.criteria : [],
    methods: Array.isArray(rawAudit.methods) ? rawAudit.methods : [],
    status: rawAudit.status || 'DRAFT',
    auditDateFrom: rawAudit.auditDateFrom || '',
    auditDateTo: rawAudit.auditDateTo || '',
    teamLeaderAppointmentDate: rawAudit.teamLeaderAppointmentDate || '',
    teamMemberAppointmentDate: rawAudit.teamMemberAppointmentDate || '',
    auditProgramId: rawAudit.auditProgramId || '',
    createdAt: rawAudit.createdAt || '',
    updatedAt: rawAudit.updatedAt || '',
    teamMembers: Array.isArray(rawAudit.teamMembers) ? rawAudit.teamMembers : [],
    auditProgram: rawAudit.auditProgram || undefined,
  };
}

/**
 * Sorts audits based on their auditNo to match the expected order
 */
export function sortAuditsByNumber(audits: Audit[]): Audit[] {
  const sorted = [...audits].sort((a, b) => {
    const indexA = AUDIT_ORDER.indexOf(String(a.auditNo));
    const indexB = AUDIT_ORDER.indexOf(String(b.auditNo));
    if (indexA === -1 && indexB === -1) return 0;
    if (indexA === -1) return 1;
    if (indexB === -1) return -1;
    return indexA - indexB;
  });
  return sorted;
}

/**
 * Validates an audit against our business rules
 */
export function validateAudit(audit: Audit): AuditValidation {
  const hasObjectives = Array.isArray(audit.objectives) && audit.objectives.length > 0;
  const hasScope = Array.isArray(audit.scope) && audit.scope.length > 0;
  const hasCriteria = Array.isArray(audit.criteria) && audit.criteria.length > 0;
  const hasMethods = Array.isArray(audit.methods) && audit.methods.length > 0;
  const hasDates = !!(audit.auditDateFrom && audit.auditDateTo);
  return {
    isValid: hasObjectives && hasScope && hasCriteria && hasMethods && hasDates,
    hasObjectives,
    hasScope,
    hasCriteria,
    hasMethods,
    hasDates,
  };
}

/**
 * Validates an entire audit program for submission
 */
export function validateProgramForSubmission(program: AuditProgram): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!program.audits || program.audits.length === 0) {
    errors.push('Program must have at least one audit');
    return { isValid: false, errors };
  }
  let validAuditCount = 0;
  program.audits.forEach((audit: Audit, index: number) => {
    const validation = validateAudit(audit);
    if (validation.isValid) {
      validAuditCount++;
    } else {
      if (!validation.hasObjectives) errors.push(`Audit ${audit.auditNo}: Missing objectives`);
      if (!validation.hasScope) errors.push(`Audit ${audit.auditNo}: Missing scope`);
      if (!validation.hasCriteria) errors.push(`Audit ${audit.auditNo}: Missing criteria`);
      if (!validation.hasMethods) errors.push(`Audit ${audit.auditNo}: Missing methods`);
      if (!validation.hasDates) errors.push(`Audit ${audit.auditNo}: Missing audit dates`);
    }
  });
  if (validAuditCount === 0) {
    errors.push('At least one audit must be fully completed to commit the program.');
  }
  return {
    isValid: validAuditCount > 0 && errors.length === 0,
    errors
  };
}

/**
 * Formats a date for display in the UI
 */
export function formatDateForDisplay(date: string): string {
  if (!date) return '';
  return new Date(date).toLocaleDateString();
}

/**
 * Formats a date for input fields
 */
export function formatDateForInput(date: string): string {
  if (!date) return '';
  return new Date(date).toISOString().split('T')[0];
}

/**
 * Checks if an audit has any data
 */
export function hasAuditData(audit: Audit): boolean {
  return (
    (Array.isArray(audit.scope) && audit.scope.length > 0) ||
    (Array.isArray(audit.objectives) && audit.objectives.length > 0) ||
    (Array.isArray(audit.methods) && audit.methods.length > 0) ||
    (Array.isArray(audit.criteria) && audit.criteria.length > 0) ||
    !!audit.auditDateFrom ||
    !!audit.teamLeaderAppointmentDate ||
    !!audit.teamMemberAppointmentDate
  );
}

export const isInvalidDate = (dateString: string | null | undefined): boolean => {
  if (!dateString) return false;
  try {
    const date = new Date(dateString);
    return isNaN(date.getTime());
  } catch (e) {
    return true;
  }
};

export const getHelperText = (dateString: string | null | undefined): string | undefined => {
  return isInvalidDate(dateString) ? "Invalid date" : undefined;
};

export const isDateValidAndDue = (date: string): boolean => {
  if (!date) return false;
  const inputDate = new Date(date);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  inputDate.setHours(0, 0, 0, 0);
  return !isNaN(inputDate.getTime()) && inputDate.getTime() === today.getTime();
};

export function calculateAuditProgress(audit: Audit): number {
  switch (audit.status) {
    case 'DRAFT': return 10;
    case 'OPEN': return 30;
    case 'IN_PROGRESS': return 60;
    case 'COMPLETED': return 100;
    case 'CANCELLED': return 0;
    default: return 0;
  }
} 