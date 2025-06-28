import { create } from "zustand";
import { devtools, subscribeWithSelector } from "zustand/middleware";
import { api } from "@/api/authService";
import { toast } from "react-hot-toast";
import { 
  Institution, 
  Department, 
  Role, 
  User, 
  InstitutionStore,
  InstitutionState,
  InstitutionActions,
  DepartmentFormData,
  RoleFormData,
  UserFormData,
  FilterConfig,
  SortConfig,
  ApiResponse,
  PaginatedResponse
} from "@/types/institution";

// Utility functions for data transformation
const transformInstitutionData = (data: any): Institution => ({
  id: data.id,
  name: data.name,
  domain: data.domain,
  email: data.email,
  type: data.type,
  logoUrl: data.logoUrl,
  phone: data.phone,
  accreditationNumber: data.accreditationNumber,
  establishedYear: data.establishedYear,
  timezone: data.timezone,
  currency: data.currency,
  address: data.address,
  city: data.city,
  county: data.county,
  country: data.country,
  status: data.status,
  createdAt: data.createdAt,
  updatedAt: data.updatedAt,
  createdBy: data.createdBy,
  _count: data._count,
});

const transformDepartmentData = (data: any): Department => ({
  id: data.id,
  name: data.name,
  code: data.code,
  description: data.description,
  hod: data.hod ? {
    id: data.hod.id,
    email: data.hod.email,
    firstName: data.hod.firstName,
    lastName: data.hod.lastName,
    phone: data.hod.phone,
    avatar: data.hod.avatar,
    departmentId: data.hod.departmentId,
    isActive: data.hod.isActive,
    isVerified: data.hod.isVerified,
    lastLoginAt: data.hod.lastLoginAt,
    tenantId: data.hod.tenantId,
    createdAt: data.hod.createdAt,
    updatedAt: data.hod.updatedAt,
    createdBy: data.hod.createdBy,
    roles: data.hod.roles || [],
  } : undefined,
  tenantId: data.tenantId,
  isActive: data.isActive,
  createdAt: data.createdAt,
  updatedAt: data.updatedAt,
  createdBy: data.createdBy,
});

const transformRoleData = (data: any): Role => ({
  id: data.id,
  name: data.name,
  description: data.description,
  permissions: data.permissions || [],
  tenantId: data.tenantId,
  isSystemRole: data.isSystemRole,
  isActive: data.isActive,
  createdAt: data.createdAt,
  updatedAt: data.updatedAt,
  createdBy: data.createdBy,
});

const transformUserData = (data: any): User => ({
  id: data?.id || '',
  email: data?.email || '',
  firstName: data?.firstName || '',
  lastName: data?.lastName || '',
  phone: data?.phone || '',
  avatar: data?.avatar || '',
  departmentId: data?.departmentId || '',
  department: data?.department ? transformDepartmentData(data.department) : undefined,
  roles: data?.roles || data?.userRoles?.map((ur: any) => transformRoleData(ur.role)) || [],
  isActive: data?.isActive ?? data?.verified ?? false,
  isVerified: data?.isVerified ?? data?.verified ?? false,
  lastLoginAt: data?.lastLoginAt || null,
  tenantId: data?.tenantId || '',
  createdAt: data?.createdAt || '',
  updatedAt: data?.updatedAt || '',
  createdBy: data?.createdBy || '',
});

// Error handling utility
const handleApiError = (error: any, defaultMessage: string): string => {
  console.error('API Error:', error);
  
  if (error.response?.data?.message) {
    return error.response.data.message;
  }
  
  if (error.response?.data?.error) {
    return error.response.data.error;
  }
  
  if (error.message) {
    return error.message;
  }
  
  return defaultMessage;
};

// Initial state
const initialState: InstitutionState = {
  institution: null,
  users: [],
  departments: [],
  roles: [],
  loading: false,
  error: null,
  filters: [],
  sortConfig: { key: 'createdAt', direction: 'desc' },
  pagination: {
    page: 1,
    limit: 10,
    total: 0,
  },
};

export const useInstitutionStore = create<InstitutionStore>()(
  devtools(
    subscribeWithSelector((set, get) => ({
      ...initialState,

      // Data fetching
      fetchInstitutionDetails: async (tenantId: string) => {
        set({ loading: true, error: null });
        
        try {
          const response = await api.get(`/tenants/${tenantId}/details`);
          const instData = response.data.details;
          
          const institution = transformInstitutionData(instData);
          const departments = (instData.departments || []).map(transformDepartmentData);
          const roles = (instData.roles || []).map(transformRoleData);
          const users = (instData.users || []).map(transformUserData);
          
          set({
            institution,
            departments,
            roles,
            users,
            loading: false,
            error: null,
          });
          
          toast.success('Institution data loaded successfully');
        } catch (error: any) {
          const errorMessage = handleApiError(error, 'Failed to load institution data');
          set({ error: errorMessage, loading: false });
          toast.error(errorMessage);
        }
      },

      refreshData: async () => {
        const { institution } = get();
        if (institution?.id) {
          await get().fetchInstitutionDetails(institution.id);
        }
      },

      // Department management
      createDepartment: async (data: DepartmentFormData) => {
        set({ loading: true, error: null });
        
        try {
          const response = await api.post('/departments', data);
          const newDepartment = transformDepartmentData(response.data.department);
          
          set((state) => ({
            departments: [...state.departments, newDepartment],
            loading: false,
            error: null,
          }));
          
          toast.success('Department created successfully');
        } catch (error: any) {
          const errorMessage = handleApiError(error, 'Failed to create department');
          set({ error: errorMessage, loading: false });
          toast.error(errorMessage);
          throw new Error(errorMessage);
        }
      },

      updateDepartment: async (id: string, data: Partial<DepartmentFormData>) => {
        set({ loading: true, error: null });
        
        try {
          const response = await api.put(`/departments/${id}`, data);
          const updatedDepartment = transformDepartmentData(response.data.department);
          
          set((state) => ({
            departments: state.departments.map((dept) =>
              dept.id === id ? updatedDepartment : dept
            ),
            loading: false,
            error: null,
          }));
          
          toast.success('Department updated successfully');
        } catch (error: any) {
          const errorMessage = handleApiError(error, 'Failed to update department');
          set({ error: errorMessage, loading: false });
          toast.error(errorMessage);
          throw new Error(errorMessage);
        }
      },

      deleteDepartment: async (id: string) => {
        set({ loading: true, error: null });
        
        try {
          await api.delete(`/departments/${id}`);
          
          set((state) => ({
            departments: state.departments.filter((dept) => dept.id !== id),
            loading: false,
            error: null,
          }));
          
          toast.success('Department deleted successfully');
        } catch (error: any) {
          const errorMessage = handleApiError(error, 'Failed to delete department');
          set({ error: errorMessage, loading: false });
          toast.error(errorMessage);
          throw new Error(errorMessage);
        }
      },

      // Role management
      createRole: async (data: RoleFormData) => {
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
      },

      updateRole: async (id: string, data: Partial<RoleFormData>) => {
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
      },

      deleteRole: async (id: string) => {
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
      },

      // User management
      createUser: async (data: UserFormData) => {
        set({ loading: true, error: null });
        
        try {
          const { institution } = get();
          if (!institution?.id) {
            throw new Error('No institution context found');
          }
          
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
      },

      updateUser: async (id: string, data: Partial<UserFormData>) => {
        set({ loading: true, error: null });
        
        try {
          const response = await api.put(`/users/users/${id}`, data);
          const updatedUser = transformUserData(response.data.data);
          
          set((state) => ({
            users: state.users.map((user) =>
              user.id === id ? updatedUser : user
            ),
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
      },

      deleteUser: async (id: string) => {
        set({ loading: true, error: null });
        
        try {
          await api.delete(`/users/users/${id}`);
          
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
      },

      // UI state management
      setLoading: (loading: boolean) => set({ loading }),
      setError: (error: string | null) => set({ error }),
      setFilters: (filters: FilterConfig[]) => set({ filters }),
      setSortConfig: (sortConfig: SortConfig) => set({ sortConfig }),
      setPagination: (pagination) => set((state) => ({
        pagination: { ...state.pagination, ...pagination }
      })),

      // Reset
      reset: () => set(initialState),
    })),
    {
      name: 'institution-store',
      enabled: process.env.NODE_ENV === 'development',
    }
  )
);

// Selectors for better performance
export const useInstitutionSelectors = {
  institution: () => useInstitutionStore((state) => state.institution),
  users: () => useInstitutionStore((state) => state.users),
  departments: () => useInstitutionStore((state) => state.departments),
  roles: () => useInstitutionStore((state) => state.roles),
  loading: () => useInstitutionStore((state) => state.loading),
  error: () => useInstitutionStore((state) => state.error),
  filters: () => useInstitutionStore((state) => state.filters),
  sortConfig: () => useInstitutionStore((state) => state.sortConfig),
  pagination: () => useInstitutionStore((state) => state.pagination),
}; 