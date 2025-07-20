import { api } from "./authService";

export interface DashboardMetrics {
  totalTenants: number;
  totalUsers: number;
  activeUsers: number;
  newClients: number;
  recentTenants: Array<{
    id: string;
    name: string;
    domain: string;
    email: string;
    type: string;
    status: string;
    createdAt: string;
    logoUrl?: string;
    _count: {
      users: number;
    };
  }>;
  userGrowth: Array<{
    _count: {
      id: number;
    };
    createdAt: string;
  }>;
  tenantGrowth: Array<{
    _count: {
      id: number;
    };
    createdAt: string;
  }>;
}

export interface TenantDetails {
  id: string;
  name: string;
  domain: string;
  email: string;
  type: string;
  logoUrl?: string;
  phone?: string;
  accreditationNumber?: string;
  establishedYear?: number;
  timezone: string;
  currency: string;
  status: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  _count: {
    users: number;
    departments: number;
    campuses: number;
  };
  users: Array<{
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    verified: boolean;
    createdAt: string;
  }>;
}

export interface TenantWithStats {
  id: string;
  name: string;
  domain: string;
  email: string;
  type: string;
  logoUrl?: string;
  phone?: string;
  accreditationNumber?: string;
  establishedYear?: number;
  timezone: string;
  currency: string;
  status: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  _count: {
    users: number;
    departments: number;
    campuses: number;
  };
}

export interface TenantAnalytics {
  userCount: number;
  activeUserCount: number;
  departmentCount: number;
  campusCount: number;
  recentUsers: Array<{
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    verified: boolean;
    createdAt: string;
  }>;
  userGrowth: Array<{
    _count: {
      id: number;
    };
    createdAt: string;
  }>;
}

export interface PaginatedTenants {
  tenants: TenantWithStats[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export const dashboardService = {
  // Get main dashboard metrics
  getDashboardMetrics: async (): Promise<DashboardMetrics> => {
    const response = await api.get("/dashboard/metrics");
    return response.data.data;
  },

  // Get tenant details
  getTenantDetails: async (tenantId: string): Promise<TenantDetails> => {
    const response = await api.get(`/dashboard/tenants/${tenantId}`);
    return response.data.data;
  },

  // Get tenants with statistics (paginated)
  getTenantsWithStats: async (
    page: number = 1,
    limit: number = 10,
    search?: string
  ): Promise<PaginatedTenants> => {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
    });
    if (search) {
      params.append("search", search);
    }
    // Use /tenants endpoint, not /with-stats
    const response = await api.get(`/tenants?${params.toString()}`);
    // Support both { tenants, pagination } and { data: { tenants, pagination } }
    if (response.data.data) {
      return response.data.data;
    }
    return response.data;
  },

  // Get tenant analytics
  getTenantAnalytics: async (tenantId: string): Promise<TenantAnalytics> => {
    const response = await api.get(`/tenants/${tenantId}/analytics`);
    return response.data.data;
  },

  // Get all tenants (existing endpoint)
  getAllTenants: async () => {
    const response = await api.get("/tenants");
    return response.data.tenants;
  },

  getSystemAdminDashboard: async () => {
    try {
      const response = await api.get('/dashboard/system-admin');
      return response.data;
    } catch (error) {
      console.error('Error fetching system admin dashboard:', error);
      throw error;
    }
  },
}; 