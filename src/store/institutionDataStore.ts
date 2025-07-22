import { useInstitutionBaseStore } from './institutionBaseStore';
import { 
  transformInstitutionData, 
  transformDepartmentData, 
  transformRoleData, 
  transformUserData, 
  handleApiError,
  computeAnalytics,
  computeHodCandidates
} from '@/utils/institutionUtils';
import { api } from '@/api/authService';
import { toast } from 'react-hot-toast';

// Data fetching actions
export const useInstitutionDataActions = () => {
  const set = useInstitutionBaseStore.setState;
  const get = useInstitutionBaseStore.getState;

  const fetchInstitutionDetails = async (tenantId: string, forceRefresh: boolean = false) => {
    const state = get();
    const now = Date.now();
    
    // Check cache validity (skip if forceRefresh is true)
    if (!forceRefresh && !state.cache.isStale && (now - state.cache.lastFetched) < state.cache.cacheExpiry) {
      console.log('Using cached institution data');
      return;
    }
    
    set({ loading: true, error: null });
    
    try {
      const response = await api.get(`/tenants/${tenantId}/details`);
      const instData = response.data.details;
      
      const institution = transformInstitutionData(instData);
      const departments = (instData.departments || []).map(transformDepartmentData);
      const roles = (instData.roles || []).map(transformRoleData);
      const users = (instData.users || []).map(transformUserData);
      
      // Compute derived data
      const analytics = computeAnalytics(users, departments, roles);
      const hodCandidates = computeHodCandidates(users, roles);
      const activeUsers = users.filter((user: any) => user.isActive);
      const activeDepartments = departments.filter((dept: any) => dept.isActive);
      const activeRoles = roles.filter((role: any) => role.isActive);
      const systemRoles = roles.filter((role: any) => role.isSystemRole);
      const customRoles = roles.filter((role: any) => !role.isSystemRole);
      
      set({
        institution,
        departments,
        roles,
        users,
        loading: false,
        error: null,
        cache: {
          ...state.cache,
          lastFetched: now,
          isStale: false,
        },
        computedData: {
          activeUsers,
          activeDepartments,
          activeRoles,
          systemRoles,
          customRoles,
          hodCandidates,
          analytics,
        },
      });
      
      if (!forceRefresh) {
        toast.success('Institution data loaded successfully');
      }
    } catch (error: any) {
      const errorMessage = handleApiError(error, 'Failed to load institution data');
      set({ error: errorMessage, loading: false });
      toast.error(errorMessage);
    }
  };

  const refreshData = async () => {
    const { institution } = get();
    if (institution?.id) {
      set({ cache: { ...get().cache, isStale: true } });
      await fetchInstitutionDetails(institution.id);
    }
  };

  const invalidateCache = () => {
    set({ cache: { ...get().cache, isStale: true } });
  };

  const clearOptimisticUpdates = () => {
    set({
      optimisticUpdates: {
        users: new Map(),
        departments: new Map(),
        roles: new Map(),
      }
    });
  };

  const fetchTenantRoles = async (forceRefresh: boolean = false) => {
    const state = get();
    const now = Date.now();
    
    // Check cache validity for roles specifically
    if (!forceRefresh && !state.cache.isStale && (now - state.cache.lastFetched) < state.cache.cacheExpiry) {
      console.log('Using cached roles data');
      return;
    }
    
    set({ loading: true, error: null });
    
    try {
      // Fetch roles using tenant-scoped endpoint
      const response = await api.get('/roles/tenant/roles');
      const roles = (response.data.roles || []).map(transformRoleData);
      
      // Recompute derived data with new roles
      const { users, departments } = state;
      const analytics = computeAnalytics(users, departments, roles);
      const hodCandidates = computeHodCandidates(users, roles);
      const activeRoles = roles.filter((role: any) => role.isActive);
      const systemRoles = roles.filter((role: any) => role.isSystemRole);
      const customRoles = roles.filter((role: any) => !role.isSystemRole);
      
      set({
        roles,
        loading: false,
        error: null,
        cache: {
          ...state.cache,
          lastFetched: now,
          isStale: false,
        },
        computedData: {
          ...state.computedData,
          activeRoles,
          systemRoles,
          customRoles,
          hodCandidates,
          analytics,
        },
      });
    } catch (error: any) {
      console.error('Error fetching tenant roles:', error);
      set({ 
        loading: false, 
        error: error.message || 'Failed to fetch tenant roles',
      });
      throw error;
    }
  };

  return { 
    fetchInstitutionDetails, 
    refreshData, 
    invalidateCache, 
    clearOptimisticUpdates,
    fetchTenantRoles 
  };
}; 