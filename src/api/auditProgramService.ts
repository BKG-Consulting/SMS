import { api } from './authService';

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

export interface Audit {
  id: string;
  auditProgramId: string;
  tenantId: string;
  auditNo: number;
  type: 'FIRST_INTERNAL' | 'SECOND_INTERNAL' | 'FIRST_SURVEILLANCE' | 'SECOND_SURVEILLANCE' | 'THIRD_INTERNAL' | 'RECERTIFICATION';
  
  // Audit Planning Fields (separated for better structure)
  objectives: string[];           // Specific audit objectives
  scope: string[];               // Auditable areas/departments
  criteria: string[];            // Standards/requirements to audit against
  methods: string[];             // Audit methodologies and approaches
  
  // Audit Dates
  auditDateFrom?: string;      // When the actual audit starts
  auditDateTo?: string;        // When the actual audit ends
  
  // Team Appointment Dates
  teamLeaderAppointmentDate?: string;  // When team leader is appointed
  teamMemberAppointmentDate?: string;  // When team members are appointed
  
  // Follow-up and Review Dates
  followUpDateFrom?: string;   // Follow-up audit start date
  followUpDateTo?: string;     // Follow-up audit end date
  managementReviewDateFrom?: string;  // Management review start date
  managementReviewDateTo?: string;    // Management review end date
  
  // Team Assignment
  teamLeaderId?: string;
  teamLeader?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  teamMembers?: Array<{
    id: string;
    userId: string;
    role: string;
    appointedAt?: string;
    status?: string;
    responseAt?: string;
    declineReason?: string;
    user: {
      id: string;
      firstName: string;
      lastName: string;
      email: string;
    };
  }>;
  
  status: 'OPEN' | 'COMPLETED' | 'CANCELLED';
  createdAt: string;
  updatedAt: string;
}

export interface CreateAuditData {
  auditProgramId: string;
  auditNo: number;
  type: 'FIRST_INTERNAL' | 'SECOND_INTERNAL' | 'FIRST_SURVEILLANCE' | 'SECOND_SURVEILLANCE' | 'THIRD_INTERNAL' | 'RECERTIFICATION';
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

export interface UpdateAuditData extends Partial<CreateAuditData> {
  teamLeaderId?: string;
  status?: 'OPEN' | 'COMPLETED' | 'CANCELLED';
}

export interface CreateAuditProgramData {
  title: string;
  objectives: string;
}

export interface UpdateAuditProgramData {
  title?: string;
  objectives?: string;
}

export interface AuditProgramStats {
  total: number;
  draft: number;
  underReview: number;
  approved: number;
  rejected: number;
  totalAudits: number;
  averageAuditsPerProgram: string;
}

export interface GetAuditProgramsOptions {
  status?: string;
  includeAudits?: boolean;
  includeCreator?: boolean;
}

class AuditProgramService {
  private baseUrl = '/audit-programs';

  // Create new audit program
  async createAuditProgram(data: CreateAuditProgramData): Promise<{ message: string; auditProgram: AuditProgram }> {
    try {
      const response = await api.post(`${this.baseUrl}`, data);
      return response.data;
    } catch (error) {
      console.error('Error creating audit program:', error);
      throw error;
    }
  }

  // Get all audit programs for current tenant
  async getAuditPrograms(options: GetAuditProgramsOptions = {}): Promise<{ message: string; data: AuditProgram[]; total: number; totalPages: number; page: number; limit: number }> {
    try {
      const params = new URLSearchParams();
      if (options.status) params.append('status', options.status);
      if (options.includeAudits !== undefined) params.append('includeAudits', options.includeAudits.toString());
      if (options.includeCreator !== undefined) params.append('includeCreator', options.includeCreator.toString());

      const response = await api.get(`${this.baseUrl}?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching audit programs:', error);
      throw error;
    }
  }

  // Get audit program by ID
  async getAuditProgramById(programId: string): Promise<{ message: string; auditProgram: AuditProgram }> {
    try {
      const response = await api.get(`${this.baseUrl}/${programId}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching audit program:', error);
      throw error;
    }
  }

  // Update audit program
  async updateAuditProgram(programId: string, data: UpdateAuditProgramData): Promise<{ message: string; auditProgram: AuditProgram }> {
    try {
      const response = await api.put(`${this.baseUrl}/${programId}`, data);
      return response.data;
    } catch (error) {
      console.error('Error updating audit program:', error);
      throw error;
    }
  }

  // Commit audit program for approval
  async commitAuditProgram(programId: string): Promise<{ message: string; auditProgram: AuditProgram }> {
    try {
      const response = await api.patch(`${this.baseUrl}/${programId}/commit`);
      return response.data;
    } catch (error) {
      console.error('Error committing audit program:', error);
      throw error;
    }
  }

  // Approve audit program (Principal only)
  async approveAuditProgram(programId: string, approvalComment?: string): Promise<{ message: string; auditProgram: AuditProgram }> {
    try {
      const response = await api.patch(`${this.baseUrl}/${programId}/approve`, {
        approvalComment
      });
      return response.data;
    } catch (error) {
      console.error('Error approving audit program:', error);
      throw error;
    }
  }

  // Reject audit program (Principal only)
  async rejectAuditProgram(programId: string, rejectionComment: string): Promise<{ message: string; auditProgram: AuditProgram }> {
    try {
      const response = await api.patch(`${this.baseUrl}/${programId}/reject`, {
        rejectionComment
      });
      return response.data;
    } catch (error) {
      console.error('Error rejecting audit program:', error);
      throw error;
    }
  }

  // Get audit program statistics
  async getAuditProgramStats(): Promise<{ message: string; stats: AuditProgramStats }> {
    try {
      const response = await api.get(`${this.baseUrl}/stats/overview`);
      return response.data;
    } catch (error) {
      console.error('Error fetching audit program stats:', error);
      throw error;
    }
  }

  // Get audit programs by status
  async getAuditProgramsByStatus(status: string): Promise<AuditProgram[]> {
    try {
      const response = await this.getAuditPrograms({ status });
      return response.data;
    } catch (error) {
      console.error('Error fetching audit programs by status:', error);
      throw error;
    }
  }

  // Get draft audit programs
  async getDraftAuditPrograms(): Promise<AuditProgram[]> {
    return this.getAuditProgramsByStatus('DRAFT');
  }

  // Get approved audit programs
  async getApprovedAuditPrograms(): Promise<AuditProgram[]> {
    return this.getAuditProgramsByStatus('APPROVED');
  }

  // Get audit programs under review
  async getUnderReviewAuditPrograms(): Promise<AuditProgram[]> {
    return this.getAuditProgramsByStatus('UNDER_REVIEW');
  }

  // Get rejected audit programs
  async getRejectedAuditPrograms(): Promise<AuditProgram[]> {
    return this.getAuditProgramsByStatus('REJECTED');
  }

  // Get audit programs with audits included
  async getAuditProgramsWithAudits(): Promise<AuditProgram[]> {
    try {
      const response = await this.getAuditPrograms({ includeAudits: true });
      return response.data;
    } catch (error) {
      console.error('Error fetching audit programs with audits:', error);
      throw error;
    }
  }

  // AUDIT MANAGEMENT METHODS

  // Create new audit
  async createAudit(data: CreateAuditData): Promise<{ message: string; audit: Audit }> {
    try {
      const response = await api.post('/audits', data);
      return response.data;
    } catch (error) {
      console.error('Error creating audit:', error);
      throw error;
    }
  }

  // Get audits by program
  async getAuditsByProgram(programId: string): Promise<{ message: string; audits: Audit[]; count: number }> {
    try {
      const response = await api.get(`/audits/program/${programId}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching audits by program:', error);
      throw error;
    }
  }

  // Get audit by ID
  async getAuditById(auditId: string): Promise<{ message: string; audit: Audit }> {
    try {
      const response = await api.get(`/audits/${auditId}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching audit:', error);
      throw error;
    }
  }

  // Update audit
  async updateAudit(auditId: string, data: UpdateAuditData): Promise<{ message: string; audit: Audit }> {
    try {
      const response = await api.put(`/audits/${auditId}`, data);
      return response.data;
    } catch (error) {
      console.error('Error updating audit:', error);
      throw error;
    }
  }

  // Assign team leader
  async assignTeamLeader(auditId: string, teamLeaderId: string): Promise<{ message: string; audit: Audit }> {
    try {
      const response = await api.patch(`/audits/${auditId}/assign-team-leader`, {
        teamLeaderId
      });
      return response.data;
    } catch (error) {
      console.error('Error assigning team leader:', error);
      throw error;
    }
  }

  // Add team member(s)
  async addTeamMembers(auditId: string, userIds: string[]): Promise<{ message: string; audit: any; successes: any[]; errors: any[] }> {
    try {
      const response = await api.post(`/audits/${auditId}/team-members`, {
        userIds
      });
      return response.data;
    } catch (error) {
      console.error('Error adding team members:', error);
      throw error;
    }
  }

  // Update addTeamMember for backward compatibility
  async addTeamMember(auditId: string, userId: string): Promise<{ message: string; teamMember: any }> {
    try {
      const response = await api.post(`/audits/${auditId}/team-members`, {
        userId
      });
      return response.data;
    } catch (error) {
      console.error('Error adding team member:', error);
      throw error;
    }
  }

  // Remove team member
  async removeTeamMember(auditId: string, userId: string): Promise<{ message: string }> {
    try {
      const response = await api.delete(`/audits/${auditId}/team-members/${userId}`);
      return response.data;
    } catch (error) {
      console.error('Error removing team member:', error);
      throw error;
    }
  }

  // Delete audit
  async deleteAudit(auditId: string): Promise<{ message: string }> {
    try {
      const response = await api.delete(`/audits/${auditId}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting audit:', error);
      throw error;
    }
  }

  // Respond to team appointment (accept/decline)
  async respondToTeamAppointment(auditId: string, userId: string, status: "ACCEPTED" | "DECLINED", declineReason?: string) {
    try {
      const response = await api.patch(`/audits/${auditId}/team/${userId}/respond`, {
        status,
        declineReason,
      });
      return response.data;
    } catch (error) {
      console.error("Error responding to team appointment:", error);
      throw error;
    }
  }

  // Fetch all roles
  async getAllRoles() {
    try {
      const response = await api.get('/roles');
      return response.data;
    } catch (error) {
      console.error('Error fetching roles:', error);
      throw error;
    }
  }

  // Fetch eligible team members for an audit
  async getEligibleTeamMembers(auditId: string): Promise<{ users: any[] }> {
    try {
      const response = await api.get(`/audits/${auditId}/eligible-team-members`);
      return response.data;
    } catch (error) {
      console.error('Error fetching eligible team members:', error);
      throw error;
    }
  }

  // Fetch eligible team leaders for an audit
  async getEligibleTeamLeaders(auditId: string): Promise<{ users: any[] }> {
    try {
      const response = await api.get(`/audits/${auditId}/eligible-team-leaders`);
      return response.data;
    } catch (error) {
      console.error('Error fetching eligible team leaders:', error);
      throw error;
    }
  }
}

export const auditProgramService = new AuditProgramService();