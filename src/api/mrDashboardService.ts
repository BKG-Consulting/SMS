import { api } from './authService';

export interface MRDashboardData {
  totalAuditPrograms: number;
  activeAuditPrograms: number;
  totalAudits: number;
  completedAudits: number;
  pendingAudits: number;
  totalDocuments: number;
  documentsUnderReview: number;
  changeRequests: number;
  pendingChangeRequests: number;
  recentAuditPrograms: Array<{
    id: string;
    title: string;
    status: string;
    createdAt: string;
    createdBy: {
      firstName: string;
      lastName: string;
      email: string;
    };
    _count: {
      audits: number;
    };
  }>;
  upcomingAudits: Array<{
    id: string;
    auditNo: number;
    type: string;
    auditDateFrom: string;
    auditDateTo: string;
    status: string;
    auditProgram: {
      title: string;
    };
    teamLeader: {
      firstName: string;
      lastName: string;
      email: string;
    };
  }>;
}

export interface MRAuditProgramGrowthData {
  totalPrograms: Array<{ x: string; y: number }>;
  approvedPrograms: Array<{ x: string; y: number }>;
}

export interface MRAuditActivityData {
  auditStatus: Array<{ x: string; y: number }>;
  auditTypes: Array<{ x: string; y: number }>;
}

export interface MRDocumentActivityData {
  documentStatus: Array<{ x: string; y: number }>;
  changeRequestStatus: Array<{ x: string; y: number }>;
}

class MRDashboardService {
  private baseUrl = '/dashboard/mr';

  // Get MR dashboard overview data
  async getMRDashboard(): Promise<{ success: boolean; data: MRDashboardData }> {
    try {
      const response = await api.get(`${this.baseUrl}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching MR dashboard data:', error);
      throw error;
    }
  }

  // Get MR audit program growth data
  async getMRAuditProgramGrowth(timeFrame: string = 'monthly'): Promise<{ success: boolean; data: MRAuditProgramGrowthData }> {
    try {
      const response = await api.get(`${this.baseUrl}/audit-program-growth?timeFrame=${timeFrame}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching MR audit program growth data:', error);
      throw error;
    }
  }

  // Get MR audit activity data
  async getMRAuditActivity(timeFrame: string = 'this week'): Promise<{ success: boolean; data: MRAuditActivityData }> {
    try {
      const response = await api.get(`${this.baseUrl}/audit-activity?timeFrame=${timeFrame}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching MR audit activity data:', error);
      throw error;
    }
  }

  // Get MR document activity data
  async getMRDocumentActivity(timeFrame: string = 'this week'): Promise<{ success: boolean; data: MRDocumentActivityData }> {
    try {
      const response = await api.get(`${this.baseUrl}/document-activity?timeFrame=${timeFrame}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching MR document activity data:', error);
      throw error;
    }
  }
}

export const mrDashboardService = new MRDashboardService(); 