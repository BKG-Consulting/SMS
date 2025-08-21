import { useAuditStore } from '@/store/auditStore';
import { useAuthStore } from '@/store/authStore';
import { executeWithPermission } from '@/utils/permissionUtils';
import type { Audit, AuditProgram } from '@/types/audit';

// ===== TYPES =====
export interface CreateAuditData {
  auditProgramId: string;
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
}

export interface UpdateAuditData {
  auditNo?: number;
  type?: string;
  objectives?: string[];
  scope?: string[];
  criteria?: string[];
  methods?: string[];
  auditDateFrom?: string;
  auditDateTo?: string;
  teamLeaderAppointmentDate?: string;
  teamMemberAppointmentDate?: string;
  followUpDateFrom?: string;
  followUpDateTo?: string;
  managementReviewDateFrom?: string;
  managementReviewDateTo?: string;
}

// Raw API response types (before conversion)
export interface RawAudit {
  id: string;
  auditNo: number;
  type: string;
  objectives: string[];
  scope: string[];
  criteria: string[];
  methods: string[];
  status: string;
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
  tenantId: string;
  createdAt: string;
  updatedAt: string;
  teamMembers?: RawAuditTeamMember[];
  auditProgram?: {
    id: string;
    title: string;
    status: string;
  };
}

export interface RawAuditProgram {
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
  audits?: RawAudit[];
}

// Define RawAuditTeamMember locally for conversion
interface RawAuditTeamMember {
  id: string;
  userId: string;
  role: string;
  appointedAt?: string;
  status?: string;
  responseAt?: string;
  declineReason?: string;
  user: any;
}

const convertRawTeamMember = (raw: RawAuditTeamMember): import('@/types/audit').AuditTeamMember => ({
  id: raw.id,
  userId: raw.userId,
  role: (raw.role === 'TEAM_LEADER' ? 'TEAM_LEADER' : 'TEAM_MEMBER'),
  appointedAt: raw.appointedAt ?? '',
  status: (raw.status as 'PENDING' | 'ACCEPTED' | 'DECLINED') ?? 'PENDING',
  responseAt: raw.responseAt,
  declineReason: raw.declineReason,
  user: raw.user,
});

const convertRawTeamMembers = (rawMembers: RawAuditTeamMember[]): import('@/types/audit').AuditTeamMember[] => rawMembers.map(convertRawTeamMember);

// ===== CONVERSION FUNCTIONS =====
export const convertRawAudit = (raw: RawAudit): Audit => {
  return {
    id: raw.id,
    auditNo: raw.auditNo,
    type: raw.type,
    objectives: raw.objectives,
    scope: raw.scope,
    criteria: raw.criteria,
    methods: raw.methods,
    status: (raw.status as Audit['status']),
    auditDateFrom: raw.auditDateFrom ?? '',
    auditDateTo: raw.auditDateTo ?? '',
    teamLeaderAppointmentDate: raw.teamLeaderAppointmentDate ?? '',
    teamMemberAppointmentDate: raw.teamMemberAppointmentDate ?? '',
    followUpDateFrom: raw.followUpDateFrom ?? '',
    followUpDateTo: raw.followUpDateTo ?? '',
    managementReviewDateFrom: raw.managementReviewDateFrom ?? '',
    managementReviewDateTo: raw.managementReviewDateTo ?? '',
    generalNotificationSentAt: raw.generalNotificationSentAt ?? '',
    generalNotificationSentBy: raw.generalNotificationSentBy ?? '',
    auditProgramId: raw.auditProgramId,
    createdAt: raw.createdAt ?? '',
    updatedAt: raw.updatedAt ?? '',
    teamMembers: raw.teamMembers ? convertRawTeamMembers(raw.teamMembers) : [],
    auditProgram: raw.auditProgram,
  };
};

const convertRawAuditProgram = (raw: RawAuditProgram): AuditProgram => {
  return {
    id: raw.id,
    title: raw.title,
    objectives: raw.objectives,
    status: raw.status,
    tenantId: raw.tenantId,
    createdById: raw.createdById,
    committedAt: raw.committedAt,
    approvedById: raw.approvedById,
    approvedAt: raw.approvedAt,
    approvalComment: raw.approvalComment,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
    createdBy: raw.createdBy,
    approvedBy: raw.approvedBy,
    tenant: raw.tenant,
    audits: raw.audits ? raw.audits.map(convertRawAudit) : undefined,
  };
};

// ===== REQUEST DEDUPLICATION =====
class RequestDeduplicator {
  private pendingRequests = new Map<string, Promise<any>>();

  async deduplicate<T>(
    key: string,
    requestFn: () => Promise<T>
  ): Promise<T> {
    if (this.pendingRequests.has(key)) {
      return this.pendingRequests.get(key)!;
    }

    const promise = requestFn().finally(() => {
      this.pendingRequests.delete(key);
    });

    this.pendingRequests.set(key, promise);
    return promise;
  }

  clear() {
    this.pendingRequests.clear();
  }
}

const requestDeduplicator = new RequestDeduplicator();

// ===== API BASE CONFIGURATION =====
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'https://dualdauth.onrender.com/api';

// Debug environment variables
console.log('🔧 API Configuration Debug:');
console.log('  - NEXT_PUBLIC_API_BASE_URL:', process.env.NEXT_PUBLIC_API_BASE_URL);
console.log('  - NEXT_PUBLIC_API_URL:', process.env.NEXT_PUBLIC_API_URL);
console.log('  - Final API_BASE_URL:', API_BASE_URL);
console.log('  - Environment:', process.env.NODE_ENV);

const createApiClient = (tokenOverride?: string) => {
  const storeToken = useAuthStore.getState().accessToken;
  const accessToken = tokenOverride ?? storeToken;
  return {
    baseURL: API_BASE_URL,
    headers: {
      'Content-Type': 'application/json',
      ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
    },
  };
};

// ===== UTILITY FUNCTIONS =====
const handleApiResponse = async <T>(response: Response): Promise<T> => {
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `HTTP ${response.status}: ${response.statusText}`);
  }
  return response.json();
};

const createRequestKey = (endpoint: string, params?: Record<string, any>): string => {
  const paramString = params ? `?${new URLSearchParams(params).toString()}` : '';
  return `${endpoint}${paramString}`;
};

// ===== API METHODS =====
export const auditProgramService = {
  // ===== PROGRAMS =====
  async getAuditPrograms(options?: {
  status?: string;
  includeAudits?: boolean;
  includeCreator?: boolean;
    page?: number;
    limit?: number;
  }): Promise<{ data: AuditProgram[]; total: number; totalPages: number; currentPage: number; pageSize: number }> {
      const params = new URLSearchParams();
    if (options?.status) params.append('status', options.status);
    if (options?.includeAudits) params.append('includeAudits', 'true');
    if (options?.includeCreator !== false) params.append('includeCreator', 'true');
    if (options?.page) params.append('page', options.page.toString());
    if (options?.limit) params.append('limit', options.limit.toString());

    const requestKey = createRequestKey('/audit-programs', Object.fromEntries(params));
    
    return requestDeduplicator.deduplicate(requestKey, async () => {
      const { baseURL, headers } = createApiClient();
      const response = await fetch(`${baseURL}/audit-programs?${params.toString()}`, {
        method: 'GET',
        headers,
      });
      
      return handleApiResponse(response);
    });
  },

  async getAuditProgramById(programId: string, tokenOverride?: string): Promise<{ auditProgram: AuditProgram }> {
    const requestKey = createRequestKey(`/audit-programs/${programId}`);
    
    return requestDeduplicator.deduplicate(requestKey, async () => {
      const { baseURL, headers } = createApiClient(tokenOverride);
      const response = await fetch(`${baseURL}/audit-programs/${programId}`, {
        method: 'GET',
        headers,
      });
      
      const result = await handleApiResponse<{ auditProgram: RawAuditProgram }>(response);
      return { auditProgram: convertRawAuditProgram(result.auditProgram) };
    });
  },

  async createAuditProgram(data: { title: string; objectives: string }): Promise<{ auditProgram: AuditProgram }> {
    const { baseURL, headers } = createApiClient();
    const url = `${baseURL}/audit-programs`;
    console.log('🔧 Creating audit program with URL:', url);
    console.log('🔧 Request data:', data);
    
    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(data),
    });
    
    const result = await handleApiResponse<{ auditProgram: RawAuditProgram }>(response);
    return { auditProgram: convertRawAuditProgram(result.auditProgram) };
  },

  async updateAuditProgram(programId: string, updates: Partial<AuditProgram>): Promise<{ auditProgram: AuditProgram }> {
    const { baseURL, headers } = createApiClient();
    const response = await fetch(`${baseURL}/audit-programs/${programId}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify(updates),
    });
    
    const result = await handleApiResponse<{ auditProgram: RawAuditProgram }>(response);
    return { auditProgram: convertRawAuditProgram(result.auditProgram) };
  },

  async commitAuditProgram(programId: string): Promise<{ auditProgram: AuditProgram }> {
    const { baseURL, headers } = createApiClient();
    const response = await fetch(`${baseURL}/audit-programs/${programId}/commit`, {
      method: 'POST',
      headers,
    });
    
    const result = await handleApiResponse<{ auditProgram: RawAuditProgram }>(response);
    return { auditProgram: convertRawAuditProgram(result.auditProgram) };
  },

  async approveAuditProgram(programId: string, approvalComment: string): Promise<{ auditProgram: AuditProgram }> {
    const { baseURL, headers } = createApiClient();
    const response = await fetch(`${baseURL}/audit-programs/${programId}/approve`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ approvalComment }),
    });
    
    const result = await handleApiResponse<{ auditProgram: RawAuditProgram }>(response);
    return { auditProgram: convertRawAuditProgram(result.auditProgram) };
  },

  async rejectAuditProgram(programId: string, rejectionComment: string): Promise<{ auditProgram: AuditProgram }> {
    const { baseURL, headers } = createApiClient();
    const response = await fetch(`${baseURL}/audit-programs/${programId}/reject`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ rejectionComment }),
    });
    
    const result = await handleApiResponse<{ auditProgram: RawAuditProgram }>(response);
    return { auditProgram: convertRawAuditProgram(result.auditProgram) };
  },

  // ===== AUDITS =====
  async deleteAudit(auditId: string): Promise<{ success: boolean }> {
    const { baseURL, headers } = createApiClient();
    const response = await fetch(`${baseURL}/audits/${auditId}`, {
      method: 'DELETE',
      headers,
    });
    
    return handleApiResponse(response);
  },

  async respondToTeamAppointment(auditId: string, userId: string, status: string, declineReason?: string): Promise<{ teamMember: any }> {
    const { baseURL, headers } = createApiClient();
    const response = await fetch(`${baseURL}/audits/${auditId}/team-members/${userId}/respond`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ status, declineReason }),
    });
    
    return handleApiResponse(response);
  },

  async createAudit(data: CreateAuditData): Promise<{ audit: any }> {
    const { baseURL, headers } = createApiClient();
    const response = await fetch(`${baseURL}/audits`, {
      method: 'POST',
      headers,
      body: JSON.stringify(data),
    });
    
    return handleApiResponse(response);
  },

  async updateAudit(auditId: string, data: UpdateAuditData): Promise<{ audit: any }> {
    const { baseURL, headers } = createApiClient();
    const response = await fetch(`${baseURL}/audits/${auditId}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify(data),
    });
    
    return handleApiResponse(response);
  },

  async getAuditsByProgram(programId: string): Promise<{ audits: Audit[] }> {
    const requestKey = createRequestKey(`/audits/program/${programId}`);
    
    return requestDeduplicator.deduplicate(requestKey, async () => {
      const { baseURL, headers } = createApiClient();
      const response = await fetch(`${baseURL}/audits/program/${programId}`, {
        method: 'GET',
        headers,
      });
      
      const result = await handleApiResponse<{ audits: RawAudit[] }>(response);
      return { audits: result.audits.map(convertRawAudit) };
    });
  },

  // ===== PLANNING MEETINGS =====
  async createPlanningMeeting(auditId: string, data: {
    scheduledAtLocal?: string;
    timeZone?: string;
    scheduledAt?: string;
    notes?: string;
    type?: string;
    attendance?: Array<{ userId: string; present: boolean; remarks?: string }>;
    agendas?: string[];
  }): Promise<{ meeting: any; message: string; action: 'created' | 'updated' }> {
    const { baseURL, headers } = createApiClient();
    const response = await fetch(`${baseURL}/audits/${auditId}/planning-meetings`, {
      method: 'POST',
      headers,
      body: JSON.stringify(data),
    });
    
    return handleApiResponse(response);
  },

  async getPlanningMeetingsByAudit(auditId: string, type?: string): Promise<{ meetings: any[] }> {
    const params = type ? { type } : undefined;
    const requestKey = createRequestKey(`/audits/api/${auditId}/planning-meetings`, params);
    
    return requestDeduplicator.deduplicate(requestKey, async () => {
      const { baseURL, headers } = createApiClient();
      const url = type 
        ? `${baseURL}/audits/${auditId}/planning-meetings?type=${type}`
        : `${baseURL}/audits/${auditId}/planning-meetings`;
      
      const response = await fetch(url, {
        method: 'GET',
        headers,
      });
      
      return handleApiResponse(response);
    });
  },

  async getPlanningMeetingById(meetingId: string): Promise<{ meeting: any }> {
    const requestKey = createRequestKey(`/planning-meetings/${meetingId}`);
    
    return requestDeduplicator.deduplicate(requestKey, async () => {
      const { baseURL, headers } = createApiClient();
      const response = await fetch(`${baseURL}/planning-meetings/${meetingId}`, {
        method: 'GET',
        headers,
      });
      
      return handleApiResponse(response);
    });
  },

  async batchUpdatePlanningMeeting(meetingId: string, data: {
    attendanceUpdates?: Record<string, { present: boolean; remarks?: string }>;
    agendaUpdates?: { add?: any[]; remove?: string[] };
    notesUpdate?: string;
    statusUpdate?: string;
  }): Promise<{ result: any }> {
    const { baseURL, headers } = createApiClient();
    const response = await fetch(`${baseURL}/planning-meetings/${meetingId}/batch`, {
      method: 'PUT',
      headers,
      body: JSON.stringify(data),
    });
    
    return handleApiResponse(response);
  },

  // ===== AUDIT PLANS =====
  async createAuditPlan(auditId: string, data: {
    title?: string;
    description?: string;
    objectives?: string[];
    scope?: string[];
    criteria?: string[];
    methods?: string[];
    plannedStartDate?: string;
    plannedEndDate?: string;
    timetable?: any[];
    notes?: string;
    requirements?: string;
  }): Promise<{ auditPlan: any }> {
    const { baseURL, headers } = createApiClient();
    const response = await fetch(`${baseURL}/audits/${auditId}/plans`, {
      method: 'POST',
      headers,
      body: JSON.stringify(data),
    });
    
    return handleApiResponse(response);
  },

  async getAuditPlansByAudit(auditId: string): Promise<{ auditPlans: any[] }> {
    const requestKey = createRequestKey(`/audits/${auditId}/plans`);
    
    return requestDeduplicator.deduplicate(requestKey, async () => {
      const { baseURL, headers } = createApiClient();
      const response = await fetch(`${baseURL}/audits/${auditId}/plans`, {
        method: 'GET',
        headers,
      });
      
      return handleApiResponse(response);
    });
  },

  async getAuditPlanById(planId: string): Promise<{ auditPlan: any }> {
    const requestKey = createRequestKey(`/audit-plans/${planId}`);
    
    return requestDeduplicator.deduplicate(requestKey, async () => {
      const { baseURL, headers } = createApiClient();
      const response = await fetch(`${baseURL}/audit-plans/${planId}`, {
        method: 'GET',
        headers,
      });
      
      return handleApiResponse(response);
    });
  },

  async updateAuditPlan(planId: string, updates: any): Promise<{ auditPlan: any }> {
    const { baseURL, headers } = createApiClient();
    const response = await fetch(`${baseURL}/audit-plans/${planId}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify(updates),
    });
    
    return handleApiResponse(response);
  },

  // ===== AUDIT PLAN APPROVAL =====
  async submitAuditPlanForApproval(planId: string): Promise<{ auditPlan: any }> {
    const { baseURL, headers } = createApiClient();
    const response = await fetch(`${baseURL}/audit-plans/${planId}/submit`, {
      method: 'POST',
      headers,
    });
    
    return handleApiResponse(response);
  },

  async approveAuditPlan(planId: string): Promise<{ auditPlan: any }> {
    const { baseURL, headers } = createApiClient();
    const response = await fetch(`${baseURL}/audit-plans/${planId}/approve`, {
      method: 'POST',
      headers,
    });
    
    return handleApiResponse(response);
  },

  async rejectAuditPlan(planId: string, reason: string): Promise<{ auditPlan: any }> {
    const { baseURL, headers } = createApiClient();
    const response = await fetch(`${baseURL}/audit-plans/${planId}/reject`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ reason }),
    });
    
    return handleApiResponse(response);
  },

  // ===== CHECKLISTS =====
  async createChecklistWithItems(planId: string, data: {
    title: string;
    description?: string;
    type: string;
    department?: string;
    items: Array<{
      title: string;
      description?: string;
      clauseNumber?: string;
      isRequired?: boolean;
      order?: number;
      attachments?: any[];
    }>;
    assigneeIds: string[];
  }): Promise<{ checklist: any }> {
    const { baseURL, headers } = createApiClient();
    const response = await fetch(`${baseURL}/audit-plans/${planId}/checklists`, {
      method: 'POST',
      headers,
      body: JSON.stringify(data),
    });
    
    return handleApiResponse(response);
  },

  async updateChecklistWithItemsAndAssignees(checklistId: string, data: {
    title: string;
    description?: string;
    type: string;
    department?: string;
    assigneeIds: string[];
    items: Array<{
      id?: string;
      title: string;
      description?: string;
      clauseNumber?: string;
      isRequired?: boolean;
      order?: number;
      attachments?: any[];
    }>;
  }): Promise<{ checklist: any }> {
    const { baseURL, headers } = createApiClient();
    const response = await fetch(`${baseURL}/checklists/${checklistId}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify(data),
    });
    
    return handleApiResponse(response);
  },

  // ===== UTILITY =====
  clearRequestCache() {
    requestDeduplicator.clear();
  },

  async getEligibleTeamMembers(auditId: string): Promise<{ users: any[] }> {
    const { baseURL, headers } = createApiClient();
    const response = await fetch(`${baseURL}/audits/${auditId}/eligible-team-members`, {
      method: 'GET',
      headers,
    });
    return handleApiResponse(response);
  },

  async getEligibleTeamLeaders(auditId: string): Promise<{ users: any[] }> {
    const { baseURL, headers } = createApiClient();
    const response = await fetch(`${baseURL}/audits/${auditId}/eligible-team-leaders`, {
      method: 'GET',
      headers,
    });
    return handleApiResponse(response);
  },

  async assignTeamLeader(auditId: string, teamLeaderId: string): Promise<any> {
    const { baseURL, headers } = createApiClient();
    const response = await fetch(`${baseURL}/audits/${auditId}/assign-team-leader`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ teamLeaderId }),
    });
    return handleApiResponse(response);
  },

  async addTeamMembers(auditId: string, userIds: string[]): Promise<any> {
    const { baseURL, headers } = createApiClient();
    const response = await fetch(`${baseURL}/audits/${auditId}/team-members`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ userIds }),
    });
    return handleApiResponse(response);
  },

  async removeTeamMember(auditId: string, userId: string): Promise<any> {
    const { baseURL, headers } = createApiClient();
    const response = await fetch(`${baseURL}/audits/${auditId}/team-members/${userId}`, {
      method: 'DELETE',
      headers,
    });
    return handleApiResponse(response);
  },

  async getAuditById(auditId: string, tokenOverride?: string): Promise<{ audit: Audit }> {
    const { baseURL, headers } = createApiClient(tokenOverride);
    const response = await fetch(`${baseURL}/audits/${auditId}`, {
      method: 'GET',
      headers,
    });
    const result = await handleApiResponse<{ audit: RawAudit }>(response);
    return { audit: convertRawAudit(result.audit) };
  },

  async getAuditProgramStats(): Promise<{ stats: any }> {
    const { baseURL, headers } = createApiClient();
    const response = await fetch(`${baseURL}/audit-programs/stats/overview`, {
      method: 'GET',
      headers,
    });
    return handleApiResponse<{ stats: any }>(response);
  },

  async deleteAuditProgram(programId: string): Promise<{ success: boolean }> {
    const { baseURL, headers } = createApiClient();
    const response = await fetch(`${baseURL}/audit-programs/${programId}`, {
      method: 'DELETE',
      headers,
    });
    return handleApiResponse<{ success: boolean }>(response);
  },
};

// ===== PERMISSION-AWARE WRAPPER FUNCTIONS =====
// These functions automatically check permissions before executing actions

export const permissionAwareAuditProgramService = {
  // Create audit program with permission check
  createAuditProgram: async (data: { title: string; objectives: string }, token?: string) => {
    const accessToken = token || useAuthStore.getState().accessToken || undefined;
    return executeWithPermission(
      'auditProgram:create',
      () => auditProgramService.createAuditProgram(data),
      accessToken
    );
  },

  // Update audit program with permission check
  updateAuditProgram: async (programId: string, updates: Partial<AuditProgram>, token?: string) => {
    const accessToken = token || useAuthStore.getState().accessToken || undefined;
    return executeWithPermission(
      'auditProgram:update',
      () => auditProgramService.updateAuditProgram(programId, updates),
      accessToken
    );
  },

  // Delete audit program with permission check
  deleteAuditProgram: async (programId: string, token?: string) => {
    const accessToken = token || useAuthStore.getState().accessToken || undefined;
    return executeWithPermission(
      'auditProgram:delete',
      () => auditProgramService.deleteAuditProgram(programId),
      accessToken
    );
  },

  // Commit audit program with permission check
  commitAuditProgram: async (programId: string, token?: string) => {
    const accessToken = token || useAuthStore.getState().accessToken || undefined;
    return executeWithPermission(
      'auditProgram:submit',
      () => auditProgramService.commitAuditProgram(programId),
      accessToken
    );
  },

  // Approve audit program with permission check
  approveAuditProgram: async (programId: string, approvalComment: string, token?: string) => {
    const accessToken = token || useAuthStore.getState().accessToken || undefined;
    return executeWithPermission(
      'auditProgram:approve',
      () => auditProgramService.approveAuditProgram(programId, approvalComment),
      accessToken
    );
  },

  // Reject audit program with permission check
  rejectAuditProgram: async (programId: string, rejectionComment: string, token?: string) => {
    const accessToken = token || useAuthStore.getState().accessToken || undefined;
    return executeWithPermission(
      'auditProgram:approve', // Same permission as approve
      () => auditProgramService.rejectAuditProgram(programId, rejectionComment),
      accessToken
    );
  },

  // Create audit with permission check
  createAudit: async (data: CreateAuditData, token?: string) => {
    const accessToken = token || useAuthStore.getState().accessToken || undefined;
    return executeWithPermission(
      'audit:create',
      () => auditProgramService.createAudit(data),
      accessToken
    );
  },

  // Update audit with permission check
  updateAudit: async (auditId: string, data: UpdateAuditData, token?: string) => {
    const accessToken = token || useAuthStore.getState().accessToken || undefined;
    return executeWithPermission(
      'audit:update',
      () => auditProgramService.updateAudit(auditId, data),
      accessToken
    );
  },

  // Delete audit with permission check
  deleteAudit: async (auditId: string, token?: string) => {
    const accessToken = token || useAuthStore.getState().accessToken || undefined;
    return executeWithPermission(
      'audit:delete',
      () => auditProgramService.deleteAudit(auditId),
      accessToken
    );
  },

  // Read operations (no permission check needed as they're handled by backend middleware)
  getAuditPrograms: auditProgramService.getAuditPrograms,
  getAuditProgramById: auditProgramService.getAuditProgramById,
  getAuditsByProgram: auditProgramService.getAuditsByProgram,
  getAuditById: auditProgramService.getAuditById,
  getAuditProgramStats: auditProgramService.getAuditProgramStats,
  getEligibleTeamMembers: auditProgramService.getEligibleTeamMembers,
  getEligibleTeamLeaders: auditProgramService.getEligibleTeamLeaders,
  clearRequestCache: auditProgramService.clearRequestCache,
};