import { useInstitutionBaseStore } from './institutionBaseStore';
import { transformUserData, handleApiError } from '@/utils/institutionUtils';
import { UserFormData } from '@/types/institution';
import { api } from '@/api/authService';
import { toast } from 'react-hot-toast';

// User CRUD actions
export const useUserActions = () => {
  const institution = useInstitutionBaseStore((state) => state.institution);
  const set = useInstitutionBaseStore.setState;

  const createUser = async (data: UserFormData) => {
    set({ loading: true, error: null });
    try {
      if (!institution?.id) throw new Error('No institution context found');
      const response = await api.post(`/tenants/users`, data);
      const newUser = transformUserData(response.data.user);
      set((state) => ({
        users: [...state.users, newUser],
        loading: false,
        error: null,
      }));
      toast.success('User created successfully');
    } catch (error: any) {
      const errorMessage = handleApiError(error, 'Failed to create user');
      set({ error: errorMessage, loading: false });
      toast.error(errorMessage);
      throw new Error(errorMessage);
    }
  };

  const updateUser = async (id: string, data: Partial<UserFormData>) => {
    set({ loading: true, error: null });
    try {
      if (!institution?.id) throw new Error('No institution context found');
      const response = await api.put(`/tenants/${institution.id}/users/${id}`, data);
      const updatedUser = transformUserData(response.data.data);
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
      if (!institution?.id) throw new Error('No institution context found');
      await api.delete(`/tenants/${institution.id}/users/${id}`);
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

  return { createUser, updateUser, deleteUser };
};

// User selectors
export const useUsers = () => useInstitutionBaseStore((state) => state.users);
export const useActiveUsers = () => useInstitutionBaseStore((state) => state.computedData.activeUsers); 