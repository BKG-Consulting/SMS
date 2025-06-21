import { create } from "zustand";
import { api } from "@/api/authService";
import { toast } from "react-hot-toast";
import { Institution, Department, Role, User } from "@/types/institution";

type InstitutionStore = {
  // State
  institution: Institution | null;
  users: User[];
  loading: boolean;
  error: string | null;
  
  // Actions
  setInstitution: (institution: Institution | null) => void;
  setUsers: (users: User[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  
  // Data fetching
  fetchInstitutionDetails: (tenantId: string) => Promise<void>;
  
  // Department management
  addDepartment: (tenantId: string, data: any) => Promise<void>;
  updateDepartment: (departmentId: string, data: any) => Promise<void>;
  deleteDepartment: (tenantId: string, departmentId: string) => Promise<void>;
  
  // Role management
  addRole: (tenantId: string, data: any) => Promise<void>;
  updateRole: (roleId: string, data: any) => Promise<void>;
  deleteRole: (tenantId: string, roleId: string) => Promise<void>;
  
  // User management
  addUser: (tenantId: string, data: any) => Promise<void>;
  updateUser: (userId: string, data: any) => Promise<void>;
  deleteUser: (tenantId: string, userId: string) => Promise<void>;
  
  // Reset
  reset: () => void;
};

export const useInstitutionStore = create<InstitutionStore>((set, get) => ({
  // Initial state
  institution: null,
  users: [],
  loading: false,
  error: null,

  // Setters
  setInstitution: (institution) => set({ institution }),
  setUsers: (users) => set({ users }),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),

  // Fetch institution details
  fetchInstitutionDetails: async (tenantId: string) => {
    set({ loading: true, error: null });
    try {
      console.log('Fetching institution details for tenant:', tenantId);
      const response = await api.get(`/tenants/${tenantId}/details`);
      console.log('Institution details response:', response.data);
      
      const instData = response.data.details;
      
      // Map API data to existing types
      const mappedDepartments: Department[] = (instData.departments ?? []).map((dept: any) => ({
        id: dept.id,
        name: dept.name,
        code: dept.code || '',
        head: dept.hod ? {
          id: dept.hod.id,
          email: dept.hod.email,
          firstName: dept.hod.firstName,
          lastName: dept.hod.lastName,
        } : undefined,
      }));
      
      const mappedRoles: Role[] = (instData.roles ?? []).map((role: any) => ({
        id: role.id,
        name: role.name,
        description: role.description,
      }));
      
      const mappedUsers: User[] = (instData.users ?? []).map((user: any) => ({
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        roleIds: user.userRoles?.map((ur: any) => ur.roleId) || [],
        departmentId: user.departmentId,
      }));
      
      const institution: Institution = {
        id: instData.id,
        name: instData.name,
        domain: instData.domain,
        email: instData.email,
        logoUrl: instData.logoUrl,
        address: instData.address || '',
        city: instData.city || '',
        country: instData.country || '',
        phone: instData.phone || '',
        status: instData.status === 'ACTIVE' ? 'Active' : 'Inactive',
        departments: mappedDepartments,
        roles: mappedRoles,
      };
      
      set({ 
        institution, 
        users: mappedUsers,
        loading: false,
        error: null 
      });
    } catch (error: any) {
      console.error('Error fetching institution details:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to load institution data';
      set({ error: errorMessage, loading: false });
      toast.error(errorMessage);
    }
  },

  // Department management
  addDepartment: async (tenantId: string, data: any) => {
    try {
      console.log('Adding department:', data);
      // Remove tenantId from data since backend will extract it from authenticated user
      const { tenantId: _, ...departmentData } = data;
      const response = await api.post('/departments', departmentData);
      console.log('Add department response:', response.data);
      
      const newDept = response.data.department;
      const department: Department = {
        id: newDept.id,
        name: newDept.name,
        code: newDept.code || '',
        head: newDept.hod ? {
          id: newDept.hod.id,
          email: newDept.hod.email,
          firstName: newDept.hod.firstName,
          lastName: newDept.hod.lastName,
        } : undefined,
      };
      
      set((state) => ({
        institution: state.institution ? {
          ...state.institution,
          departments: [...(state.institution.departments || []), department],
        } : null,
      }));
      
      toast.success('Department added successfully');
    } catch (error: any) {
      console.error('Error adding department:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to add department';
      toast.error(errorMessage);
      throw new Error(errorMessage);
    }
  },

  updateDepartment: async (departmentId: string, data: any) => {
    try {
      console.log('Updating department:', departmentId, data);
      const response = await api.put(`/departments/${departmentId}`, data);
      console.log('Update department response:', response.data);
      
      const updatedDept = response.data.department;
      const department: Department = {
        id: updatedDept.id,
        name: updatedDept.name,
        code: updatedDept.code || '',
        head: updatedDept.hod ? {
          id: updatedDept.hod.id,
          email: updatedDept.hod.email,
          firstName: updatedDept.hod.firstName,
          lastName: updatedDept.hod.lastName,
        } : undefined,
      };
      
      set((state) => ({
        institution: state.institution ? {
          ...state.institution,
          departments: (state.institution.departments || []).map((dept) =>
            dept.id === departmentId ? department : dept
          ),
        } : null,
      }));
      
      toast.success('Department updated successfully');
    } catch (error: any) {
      console.error('Error updating department:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to update department';
      toast.error(errorMessage);
      throw new Error(errorMessage);
    }
  },

  deleteDepartment: async (tenantId: string, departmentId: string) => {
    try {
      console.log('Deleting department:', departmentId);
      await api.delete(`/tenants/${tenantId}/departments/${departmentId}`);
      
      set((state) => ({
        institution: state.institution ? {
          ...state.institution,
          departments: (state.institution.departments || []).filter((dept) => dept.id !== departmentId),
        } : null,
      }));
      
      toast.success('Department deleted successfully');
    } catch (error: any) {
      console.error('Error deleting department:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to delete department';
      toast.error(errorMessage);
      throw new Error(errorMessage);
    }
  },

  // Role management
  addRole: async (tenantId: string, data: any) => {
    try {
      console.log('Adding role:', data);
      // Remove tenantId from data since backend will extract it from authenticated user
      const { tenantId: _, ...roleData } = data;
      const response = await api.post('/roles/roles', roleData);
      console.log('Add role response:', response.data);
      
      const newRole = response.data.role;
      const role: Role = {
        id: newRole.id,
        name: newRole.name,
        description: newRole.description,
      };
      
      set((state) => ({
        institution: state.institution ? {
          ...state.institution,
          roles: [...(state.institution.roles || []), role],
        } : null,
      }));
      
      toast.success('Role added successfully');
    } catch (error: any) {
      console.error('Error adding role:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to add role';
      toast.error(errorMessage);
      throw new Error(errorMessage);
    }
  },

  updateRole: async (roleId: string, data: any) => {
    try {
      console.log('Updating role:', roleId, data);
      const response = await api.put(`/roles/roles/${roleId}`, data);
      console.log('Update role response:', response.data);
      
      const updatedRole = response.data.role;
      const role: Role = {
        id: updatedRole.id,
        name: updatedRole.name,
        description: updatedRole.description,
      };
      
      set((state) => ({
        institution: state.institution ? {
          ...state.institution,
          roles: (state.institution.roles || []).map((r) => 
            r.id === roleId ? role : r
          ),
        } : null,
      }));
      
      toast.success('Role updated successfully');
    } catch (error: any) {
      console.error('Error updating role:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to update role';
      toast.error(errorMessage);
      throw new Error(errorMessage);
    }
  },

  deleteRole: async (tenantId: string, roleId: string) => {
    try {
      console.log('Deleting role:', roleId);
      await api.delete(`/roles/roles/${roleId}`);
      
      set((state) => ({
        institution: state.institution ? {
          ...state.institution,
          roles: (state.institution.roles || []).filter((role) => role.id !== roleId),
        } : null,
      }));
      
      toast.success('Role deleted successfully');
    } catch (error: any) {
      console.error('Error deleting role:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to delete role';
      toast.error(errorMessage);
      throw new Error(errorMessage);
    }
  },

  // User management
  addUser: async (tenantId: string, data: any) => {
    try {
      console.log('Adding user:', data);
      // Remove tenantId from data since backend will extract it from authenticated user
      const { tenantId: _, ...userData } = data;
      const response = await api.post('/tenants/users', userData);
      console.log('Add user response:', response.data);
      
      const newUser = response.data.user;
      const user: User = {
        id: newUser.id,
        email: newUser.email,
        firstName: newUser.firstName,
        lastName: newUser.lastName,
        roleIds: newUser.userRoles?.map((ur: any) => ur.roleId) || [],
        departmentId: newUser.departmentId,
      };
      
      set((state) => ({
        users: [...state.users, user],
      }));
      
      toast.success('User added successfully');
    } catch (error: any) {
      console.error('Error adding user:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to add user';
      toast.error(errorMessage);
      throw new Error(errorMessage);
    }
  },

  updateUser: async (userId: string, data: any) => {
    try {
      console.log('Updating user:', userId, data);
      const response = await api.put(`/users/${userId}`, data);
      console.log('Update user response:', response.data);
      
      const updatedUser = response.data.user;
      const user: User = {
        id: updatedUser.id,
        email: updatedUser.email,
        firstName: updatedUser.firstName,
        lastName: updatedUser.lastName,
        roleIds: updatedUser.userRoles?.map((ur: any) => ur.roleId) || [],
        departmentId: updatedUser.departmentId,
      };
      
      set((state) => ({
        users: state.users.map((u) => 
          u.id === userId ? user : u
        ),
      }));
      
      toast.success('User updated successfully');
    } catch (error: any) {
      console.error('Error updating user:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to update user';
      toast.error(errorMessage);
      throw new Error(errorMessage);
    }
  },

  deleteUser: async (tenantId: string, userId: string) => {
    try {
      console.log('Deleting user:', userId);
      await api.delete(`/users/${userId}`);
      
      set((state) => ({
        users: state.users.filter((user) => user.id !== userId),
      }));
      
      toast.success('User deleted successfully');
    } catch (error: any) {
      console.error('Error deleting user:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to delete user';
      toast.error(errorMessage);
      throw new Error(errorMessage);
    }
  },

  // Reset store
  reset: () => set({
    institution: null,
    users: [],
    loading: false,
    error: null,
  }),
})); 