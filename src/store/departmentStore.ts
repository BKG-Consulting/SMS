import { useInstitutionBaseStore } from './institutionBaseStore';
import { transformDepartmentData, handleApiError } from '@/utils/institutionUtils';
import { DepartmentFormData } from '@/types/institution';
import { api } from '@/api/authService';
import { toast } from 'react-hot-toast';
import { departmentService } from '@/api/departmentService';

// Department CRUD actions
export const useDepartmentActions = () => {
  const institution = useInstitutionBaseStore((state) => state.institution);
  const set = useInstitutionBaseStore.setState;

  // Fetch all departments for the current tenant
  const fetchDepartments = async () => {
    set({ loading: true, error: null });
    try {
      const response = await departmentService.getDepartments();
      const departments = Array.isArray(response.departments) ? response.departments : [];
      set((state) => ({
        departments: departments.map(transformDepartmentData),
        loading: false,
        error: null,
      }));
    } catch (error: any) {
      const errorMessage = handleApiError(error, 'Failed to fetch departments');
      set({ error: errorMessage, loading: false });
      throw new Error(errorMessage);
    }
  };

  const createDepartment = async (data: DepartmentFormData) => {
    const state = useInstitutionBaseStore.getState();
    const tempId = `temp_${Date.now()}`;
    const optimisticDept = {
      id: tempId,
      name: data.name,
      code: data.code,
      description: data.description,
      tenantId: state.institution?.id || '',
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: '',
    };
    
    // Optimistic update
    set((state) => ({
      departments: [...state.departments, optimisticDept],
    }));
    
    try {
      const response = await api.post('/departments', data);
      const newDepartment = transformDepartmentData(response.data.department);
      
      // Replace optimistic update with real data
      set((state) => ({
        departments: state.departments.map((dept) => 
          dept.id === tempId ? newDepartment : dept
        ),
      }));
      
      toast.success('Department created successfully');
    } catch (error: any) {
      // Rollback optimistic update
      set((state) => ({
        departments: state.departments.filter((dept) => dept.id !== tempId),
      }));
      
      const errorMessage = handleApiError(error, 'Failed to create department');
      set({ error: errorMessage });
      toast.error(errorMessage);
      throw new Error(errorMessage);
    }
  };

  const updateDepartment = async (id: string, data: Partial<DepartmentFormData>) => {
    const state = useInstitutionBaseStore.getState();
    const originalDept = state.departments.find((d) => d.id === id);
    if (!originalDept) throw new Error('Department not found');
    
    // Optimistic update
    const optimisticDept = { ...originalDept, ...data, updatedAt: new Date().toISOString() };
    set((state) => ({
      departments: state.departments.map((dept) => 
        dept.id === id ? optimisticDept : dept
      ),
    }));
    
    try {
      const response = await api.put(`/departments/${id}`, data);
      const updatedDepartment = transformDepartmentData(response.data.department);
      
      // Replace optimistic update with real data
      set((state) => ({
        departments: state.departments.map((dept) => 
          dept.id === id ? updatedDepartment : dept
        ),
      }));
      
      toast.success('Department updated successfully');
    } catch (error: any) {
      // Rollback optimistic update
      set((state) => ({
        departments: state.departments.map((dept) => 
          dept.id === id ? originalDept : dept
        ),
      }));
      
      const errorMessage = handleApiError(error, 'Failed to update department');
      set({ error: errorMessage });
      toast.error(errorMessage);
      throw new Error(errorMessage);
    }
  };

  const deleteDepartment = async (id: string) => {
    const state = useInstitutionBaseStore.getState();
    const originalDept = state.departments.find((d) => d.id === id);
    if (!originalDept) throw new Error('Department not found');
    
    // Optimistic update
    set((state) => ({
      departments: state.departments.filter((dept) => dept.id !== id),
    }));
    
    try {
      await api.delete(`/departments/${id}`);
      toast.success('Department deleted successfully');
    } catch (error: any) {
      // Rollback optimistic update
      set((state) => ({
        departments: [...state.departments, originalDept],
      }));
      
      const errorMessage = handleApiError(error, 'Failed to delete department');
      set({ error: errorMessage });
      toast.error(errorMessage);
      throw new Error(errorMessage);
    }
  };

  return { fetchDepartments, createDepartment, updateDepartment, deleteDepartment };
};

// Department selectors
export const useDepartments = () => useInstitutionBaseStore((state) => state.departments);
export const useActiveDepartments = () => useInstitutionBaseStore((state) => state.computedData.activeDepartments); 