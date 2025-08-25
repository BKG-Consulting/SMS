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
      
      // Ensure userCount is properly mapped from the backend response
      const normalizedDepartments = departmentsData.map((dept: any) => ({
        ...dept,
        userCount: dept.userCount || dept._count?.userDepartmentRoles || 0
      }));
      
      setDepartments(normalizedDepartments);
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
      
      // Add the new department to the state immediately with proper userCount
      const normalizedDepartment = {
        ...newDepartment,
        userCount: newDepartment.userCount || 0
      };
      
      setDepartments(prev => [normalizedDepartment, ...prev]);
      toast.success('Department created successfully');
      
      // Refresh the list after a short delay to ensure we have the latest data
      setTimeout(() => {
        fetchDepartments();
      }, 500);
      
      return normalizedDepartment;
    } catch (err) {
      console.error('Error creating department:', err);
      const errorMessage = err instanceof Error ? err.message : 'Failed to create department';
      setError(errorMessage);
      toast.error(errorMessage);
      throw err;
    } finally {
      setCreating(false);
    }
  }, [user?.tenantId, fetchDepartments]);

  const updateDepartment = useCallback(async (id: string, updates: Partial<UpdateDepartmentData>): Promise<Department | null> => {
    setUpdating(true);
    setError(null);

    try {
      const updatedDepartment = await departmentService.updateDepartment({ id, ...updates });
      
      // Update the department in state immediately
      const normalizedDepartment = {
        ...updatedDepartment,
        userCount: updatedDepartment.userCount || 0
      };
      
      setDepartments(prev => prev.map(dept => 
        dept.id === id ? normalizedDepartment : dept
      ));
      toast.success('Department updated successfully');
      
      // Refresh the list after a short delay to ensure we have the latest data
      setTimeout(() => {
        fetchDepartments();
      }, 500);
      
      return normalizedDepartment;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update department';
      setError(errorMessage);
      toast.error(errorMessage);
      throw err;
    } finally {
      setUpdating(false);
    }
  }, [fetchDepartments]);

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
      return {
        ...department,
        userCount: department.userCount || 0
      };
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

  // Function to refresh departments (useful for external updates)
  const refreshDepartments = useCallback(() => {
    fetchDepartments();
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
    removeHOD,
    refreshDepartments
  };
}; 