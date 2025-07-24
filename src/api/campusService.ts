import { api } from './authService';

export interface Campus {
  id: string;
  name: string;
  tenantId: string;
  address?: string;
  createdAt: string;
  updatedAt: string;
}

export interface GetCampusesResponse {
  message: string;
  campuses: Campus[];
  count: number;
}

class CampusService {
  private baseUrl = '/campuses';

  // Get all campuses for current tenant
  async getCampuses(): Promise<GetCampusesResponse> {
    try {
      const response = await api.get(this.baseUrl);
      return response.data;
    } catch (error) {
      console.error('Error fetching campuses:', error);
      throw error;
    }
  }

  // Get campuses as options for select components
  async getCampusOptions(): Promise<Array<{ value: string; label: string }>> {
    try {
      const response = await this.getCampuses();
      return response.campuses.map(campus => ({
        value: campus.id,
        label: campus.name
      }));
    } catch (error) {
      console.error('Error fetching campus options:', error);
      throw error;
    }
  }
}

export const campusService = new CampusService();
