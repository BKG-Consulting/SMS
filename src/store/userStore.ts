import { useInstitutionBaseStore } from './institutionBaseStore';
import { transformUserData, handleApiError } from '@/utils/institutionUtils';
import { UserFormData } from '@/types/institution';
import { api } from '@/api/authService';
import { toast } from 'react-hot-toast';
import { useAuthStore } from './authStore';

// Add or update this utility function in userStore.ts or import it if you have a shared transformUserData
function transformUserDataLocal(user: any) {
  return {
    ...user,
    userRoles: Array.isArray(user.userRoles) ? user.userRoles : [],
    userDepartmentRoles: Array.isArray(user.userDepartmentRoles) ? user.userDepartmentRoles : [],
    defaultRole:
      user.defaultRole && user.defaultRole.id && user.defaultRole.type && user.defaultRole.id !== 'undefined'
        ? user.defaultRole
        : undefined,
  };
}

// User CRUD actions
export const useUserActions = () => {
  const institution = useInstitutionBaseStore((state) => state.institution);
  const set = useInstitutionBaseStore.setState;

  const createUser = async (data: UserFormData & { defaultRole?: { id: string; type: 'userRole' | 'userDepartmentRole' } }) => {
    set({ loading: true, error: null });
    try {
      const { user } = useAuthStore.getState();
      if (!user?.tenantId) throw new Error('No tenant context found');
      const response = await api.post(`/tenants/users`, data);
      const newUser = transformUserDataLocal(response.data.user);
      set((state) => ({
        users: [...state.users, newUser],
        loading: false,
        error: null,
      }));
      toast.success('User created successfully');
      // If defaultRole is present, set it after creation
      if (data.defaultRole && newUser.id) {
        try {
          await setDefaultRole(newUser.id, data.defaultRole.id, data.defaultRole.type);
        } catch (e) {
          // Show error but do not fail user creation
          toast.error('User created, but failed to set default role');
        }
      }
    } catch (error: any) {
      const errorMessage = handleApiError(error, 'Failed to create user');
      set({ error: errorMessage, loading: false });
      toast.error(errorMessage);
      throw new Error(errorMessage);
    }
  };

  // Fetch all users for the current tenant
  const fetchUsersForTenant = async () => {
    set({ loading: true, error: null });
    try {
      const { user } = useAuthStore.getState();
      if (!user?.tenantId) throw new Error('No tenant context found');
      const response = await api.get(`/tenants/${user.tenantId}/users`);
      // Assume response.data.users is the array
      const users = Array.isArray(response.data.users) ? response.data.users : [];
      set((state) => ({
        users: users.map(transformUserDataLocal),
        loading: false,
        error: null,
      }));
    } catch (error: any) {
      const errorMessage = handleApiError(error, 'Failed to fetch users');
      set({ error: errorMessage, loading: false });
      throw new Error(errorMessage);
    }
  };

  // Set default role for a user (optimistic update)
  const setDefaultRole = async (userId: string, roleId: string, type: 'userRole' | 'userDepartmentRole') => {
    set({ loading: true, error: null });
    try {
      set((state) => ({
        users: state.users.map((user) =>
          user.id === userId
            ? { ...user, defaultRole: { id: roleId, type } }
            : user
        ),
        loading: true,
        error: null,
      }));
      await api.patch(`/users/users/${userId}/default-role`, { userId, roleId, type });
      await fetchUsersForTenant(); // Refetch to confirm backend state
      set({ loading: false });
      toast.success('Default role updated successfully');
    } catch (error: any) {
      await fetchUsersForTenant(); // Roll back
      const errorMessage = handleApiError(error, 'Failed to set default role');
      set({ error: errorMessage, loading: false });
      toast.error(errorMessage);
      throw new Error(errorMessage);
    }
  };

  const updateUser = async (id: string, data: Partial<UserFormData> & { defaultRole?: { id: string; type: 'userRole' | 'userDepartmentRole' } }) => {
    set({ loading: true, error: null });
    try {
      const { user } = useAuthStore.getState();
      if (!user?.tenantId) throw new Error('No tenant context found');
      const response = await api.put(`/tenants/${user.tenantId}/users/${id}`, data);
      const updatedUser = transformUserDataLocal(response.data.data);
      set((state) => ({
        users: state.users.map((user) => (user.id === id ? updatedUser : user)),
        loading: false,
        error: null,
      }));
      toast.success('User updated successfully');
    } catch (error: any) {
      const errorMessage = handleApiError(error, 'Failed to update user');
      set({ error: errorMessage, loading: false });
      toast.error(errorMessage);
      throw new Error(errorMessage);
    }
  };

  const deleteUser = async (id: string) => {
    set({ loading: true, error: null });
    try {
      const { user } = useAuthStore.getState();
      if (!user?.tenantId) throw new Error('No tenant context found');
      await api.delete(`/tenants/${user.tenantId}/users/${id}`);
      set((state) => ({
        users: state.users.filter((user) => user.id !== id),
        loading: false,
        error: null,
      }));
      toast.success('User deleted successfully');
    } catch (error: any) {
      const errorMessage = handleApiError(error, 'Failed to delete user');
      set({ error: errorMessage, loading: false });
      toast.error(errorMessage);
      throw new Error(errorMessage);
    }
  };

  return { fetchUsersForTenant, createUser, updateUser, deleteUser, setDefaultRole };
};

// User selectors
export const useUsers = () => useInstitutionBaseStore((state) => state.users);
export const useActiveUsers = () => useInstitutionBaseStore((state) => state.computedData.activeUsers); 