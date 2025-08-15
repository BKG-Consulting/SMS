import { useState, useCallback, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { useAuth } from '@/context/auth-context';
import { departmentService } from '../services/departmentService';
import { Department, CreateDepartmentData, UpdateDepartmentData, DepartmentFilters } from '../types/department.types';

export const useDepartmentManagement = () => {
  const { user } = useAuth();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchDepartments = useCallback(async (filters?: DepartmentFilters) => {
    if (!user?.tenantId) {
      setError('No tenant ID available');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      console.log('Fetching departments for tenant:', user.tenantId);
      const departmentsData = await departmentService.getDepartments(filters);
      console.log('Departments fetched successfully:', departmentsData);
      
      setDepartments(departmentsData);
    } catch (err) {
      console.error('Error fetching departments:', err);
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch departments';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [user?.tenantId]);

  const createDepartment = useCallback(async (departmentData: CreateDepartmentData): Promise<Department | null> => {
    console.log('createDepartment called with data:', departmentData);
    
    if (!user?.tenantId) {
      toast.error('No tenant ID available');
      return null;
    }

    setCreating(true);
    setError(null);

    try {
      console.log('Calling departmentService.createDepartment with:', departmentData);
      
      const newDepartment = await departmentService.createDepartment(departmentData);
      
      console.log('Department created successfully:', newDepartment);
      
      setDepartments(prev => [...prev, newDepartment]);
      toast.success('Department created successfully');
      return newDepartment;
    } catch (err) {
      console.error('Error creating department:', err);
      const errorMessage = err instanceof Error ? err.message : 'Failed to create department';
      setError(errorMessage);
      toast.error(errorMessage);
      throw err;
    } finally {
      setCreating(false);
    }
  }, [user?.tenantId]);

  const updateDepartment = useCallback(async (id: string, updates: Partial<UpdateDepartmentData>): Promise<Department | null> => {
    setUpdating(true);
    setError(null);

    try {
      const updatedDepartment = await departmentService.updateDepartment({ id, ...updates });
      
      setDepartments(prev => prev.map(dept => 
        dept.id === id ? updatedDepartment : dept
      ));
      toast.success('Department updated successfully');
      return updatedDepartment;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update department';
      setError(errorMessage);
      toast.error(errorMessage);
      throw err;
    } finally {
      setUpdating(false);
    }
  }, []);

  const deleteDepartment = useCallback(async (id: string): Promise<void> => {
    setDeleting(true);
    setError(null);

    try {
      await departmentService.deleteDepartment(id);
      setDepartments(prev => prev.filter(dept => dept.id !== id));
      toast.success('Department deleted successfully');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to delete department';
      setError(errorMessage);
      toast.error(errorMessage);
      throw err;
    } finally {
      setDeleting(false);
    }
  }, []);

  const getDepartment = useCallback(async (id: string): Promise<Department | null> => {
    try {
      const department = await departmentService.getDepartment(id);
      return department;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch department';
      console.error('Error fetching department:', err);
      toast.error(errorMessage);
      return null;
    }
  }, []);

  const assignHOD = useCallback(async (departmentId: string, userId: string, roleId: string): Promise<void> => {
    try {
      await departmentService.assignHOD(departmentId, userId, roleId);
      toast.success('HOD assigned successfully');
      // Refresh departments to get updated HOD info
      await fetchDepartments();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to assign HOD';
      toast.error(errorMessage);
      throw err;
    }
  }, [fetchDepartments]);

  const removeHOD = useCallback(async (departmentId: string): Promise<void> => {
    try {
      await departmentService.removeHOD(departmentId);
      toast.success('HOD removed successfully');
      // Refresh departments to get updated HOD info
      await fetchDepartments();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to remove HOD';
      toast.error(errorMessage);
      throw err;
    }
  }, [fetchDepartments]);

  // Load departments on mount
  useEffect(() => {
    fetchDepartments();
  }, [fetchDepartments]);

  return {
    departments,
    loading,
    creating,
    updating,
    deleting,
    error,
    fetchDepartments,
    createDepartment,
    updateDepartment,
    deleteDepartment,
    getDepartment,
    assignHOD,
    removeHOD
  };
}; 