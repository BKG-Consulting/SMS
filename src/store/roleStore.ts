import { useInstitutionBaseStore } from './institutionBaseStore';
import { transformRoleData, handleApiError } from '@/utils/institutionUtils';
import { RoleFormData } from '@/types/institution';
import { api } from '@/api/authService';
import { toast } from 'react-hot-toast';

// Role CRUD actions
export const useRoleActions = () => {
  const set = useInstitutionBaseStore.setState;
  const get = useInstitutionBaseStore.getState;

  // Fetch all roles from the backend and update the store
  const fetchAllRoles = async () => {
    set({ loading: true, error: null });
    try {
      // Use tenant-scoped endpoint instead of global roles endpoint
      const response = await api.get('/roles/tenant/roles');
      
      // Handle the new response structure: { roles, tenantId, count, message }
      const roles = response.data.roles || [];
      
      set((state) => ({
        roles: roles.map(transformRoleData),
        loading: false,
        error: null,
        rolesHasFetched: true, // <-- set flag in store
      }));
    } catch (error: any) {
      const errorMessage = handleApiError(error, 'Failed to fetch roles');
      set({ error: errorMessage, loading: false });
      throw new Error(errorMessage);
    }
  };

  const createRole = async (data: RoleFormData) => {
    set({ loading: true, error: null });
    try {
      const response = await api.post('/roles/roles', data);
      const newRole = transformRoleData(response.data.role);
      
      set((state) => ({
        roles: [...state.roles, newRole],
        loading: false,
        error: null,
      }));
      
      toast.success('Role created successfully');
    } catch (error: any) {
      const errorMessage = handleApiError(error, 'Failed to create role');
      set({ error: errorMessage, loading: false });
      toast.error(errorMessage);
      throw new Error(errorMessage);
    }
  };

  const updateRole = async (id: string, data: Partial<RoleFormData>) => {
    set({ loading: true, error: null });
    try {
      const response = await api.put(`/roles/roles/${id}`, data);
      const updatedRole = transformRoleData(response.data.role);
      
      set((state) => ({
        roles: state.roles.map((role) =>
          role.id === id ? updatedRole : role
        ),
        loading: false,
        error: null,
      }));
      
      toast.success('Role updated successfully');
    } catch (error: any) {
      const errorMessage = handleApiError(error, 'Failed to update role');
      set({ error: errorMessage, loading: false });
      toast.error(errorMessage);
      throw new Error(errorMessage);
    }
  };

  const deleteRole = async (id: string) => {
    set({ loading: true, error: null });
    try {
      await api.delete(`/roles/roles/${id}`);
      
      set((state) => ({
        roles: state.roles.filter((role) => role.id !== id),
        loading: false,
        error: null,
      }));
      
      toast.success('Role deleted successfully');
    } catch (error: any) {
      const errorMessage = handleApiError(error, 'Failed to delete role');
      set({ error: errorMessage, loading: false });
      toast.error(errorMessage);
      throw new Error(errorMessage);
    }
  };

  return { fetchAllRoles, createRole, updateRole, deleteRole };
};

// Role selectors
export const useRoles = () => useInstitutionBaseStore((state) => state.roles);
export const useRolesHasFetched = () => useInstitutionBaseStore((state) => state.rolesHasFetched);
export const useActiveRoles = () => useInstitutionBaseStore((state) => state.computedData.activeRoles);
export const useSystemRoles = () => useInstitutionBaseStore((state) => state.computedData.systemRoles);
export const useCustomRoles = () => useInstitutionBaseStore((state) => state.computedData.customRoles);