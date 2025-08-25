import { useState, useCallback, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { roleService } from '../services/roleService';
import { Role, CreateRoleData, UpdateRoleData, RoleFilters } from '../types/role.types';
import { useAuth } from '@/context/auth-context';

export const useRoleManagement = () => {
  const { user } = useAuth();
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchRoles = useCallback(async (filters?: RoleFilters) => {
    if (!user?.tenantId) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const rolesData = await roleService.getRoles(user.tenantId, filters);
      console.log('Roles data received:', rolesData);
      console.log('Roles data type:', typeof rolesData);
      console.log('Is array:', Array.isArray(rolesData));
      // Ensure roles is always an array
      setRoles(Array.isArray(rolesData) ? rolesData : []);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch roles';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [user?.tenantId]);

  const createRole = useCallback(async (roleData: CreateRoleData): Promise<Role | null> => {
    console.log('createRole called with data:', roleData);
    console.log('Current user:', user);
    
    if (!user?.tenantId) {
      toast.error('No tenant ID available');
      return null;
    }

    console.log('Setting creating state to true');
    setCreating(true);
    setError(null);

    try {
      // Remove tenantId from roleData as it's extracted from JWT token on backend
      const { tenantId, ...roleDataWithoutTenantId } = roleData;
      console.log('Calling roleService.createRole with:', roleDataWithoutTenantId);
      
      const newRole = await roleService.createRole(roleDataWithoutTenantId);
      
      console.log('Role created successfully:', newRole);
      setRoles(prev => [...prev, newRole]);
      toast.success('Role created successfully');
      return newRole;
    } catch (err) {
      console.error('Error creating role:', err);
      const errorMessage = err instanceof Error ? err.message : 'Failed to create role';
      setError(errorMessage);
      toast.error(errorMessage);
      throw err;
    } finally {
      console.log('Setting creating state to false');
      setCreating(false);
    }
  }, [user?.tenantId]);

  const updateRole = useCallback(async (id: string, updates: Partial<UpdateRoleData>): Promise<Role | null> => {
    setUpdating(true);
    setError(null);

    try {
      const updatedRole = await roleService.updateRole(id, updates);
      setRoles(prev => prev.map(role => 
        role.id === id ? updatedRole : role
      ));
      toast.success('Role updated successfully');
      return updatedRole;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update role';
      setError(errorMessage);
      toast.error(errorMessage);
      throw err;
    } finally {
      setUpdating(false);
    }
  }, []);

  const deleteRole = useCallback(async (id: string): Promise<void> => {
    setDeleting(true);
    setError(null);

    try {
      await roleService.deleteRole(id);
      setRoles(prev => prev.filter(role => role.id !== id));
      toast.success('Role deleted successfully');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to delete role';
      setError(errorMessage);
      toast.error(errorMessage);
      throw err;
    } finally {
      setDeleting(false);
    }
  }, []);

  const getRole = useCallback(async (id: string): Promise<Role | null> => {
    try {
      return await roleService.getRole(id);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch role';
      console.error('Error fetching role:', err);
      toast.error(errorMessage);
      return null;
    }
  }, []);

  const getAvailableRoles = useCallback(async (): Promise<string[]> => {
    try {
      return await roleService.getAvailableRoles();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch available roles';
      toast.error(errorMessage);
      return [];
    }
  }, []);

  // Load roles on mount
  useEffect(() => {
    fetchRoles();
  }, [fetchRoles]);

  return {
    roles,
    loading,
    creating,
    updating,
    deleting,
    error,
    fetchRoles,
    createRole,
    updateRole,
    deleteRole,
    getRole,
    getAvailableRoles
  };
}; 