import { useState, useCallback, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { permissionService } from '../services/permissionService';
import { Permission, PermissionCategory, PermissionUpdate, RolePermission } from '../types/role.types';

export const usePermissionMatrix = (roleId: string) => {
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [rolePermissions, setRolePermissions] = useState<Set<string>>(new Set());
  const [categories, setCategories] = useState<PermissionCategory[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchData = useCallback(async () => {
    if (!roleId) return;
    
    console.log('Fetching permission data for roleId:', roleId);
    setLoading(true);
    
    try {
      const [permissionsData, rolePermissionsData, categoriesData] = await Promise.all([
        permissionService.getPermissions(),
        permissionService.getRolePermissions(roleId),
        permissionService.getPermissionCategories()
      ]);

      console.log('Permission data loaded:', {
        permissionsCount: permissionsData.length,
        rolePermissionsCount: rolePermissionsData.length,
        categoriesCount: categoriesData.length,
        rolePermissions: rolePermissionsData
      });

      setPermissions(permissionsData);
      setRolePermissions(new Set(rolePermissionsData.map(rp => rp.permissionId)));
      setCategories(categoriesData);
    } catch (err) {
      console.error('Error fetching permission data:', err);
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch permission data';
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [roleId]);

  const togglePermission = useCallback((permissionId: string) => {
    console.log('Toggle permission called for:', permissionId);
    setRolePermissions(prev => {
      const newSet = new Set(prev);
      const wasChecked = newSet.has(permissionId);
      if (wasChecked) {
        newSet.delete(permissionId);
        console.log('Removed permission:', permissionId);
      } else {
        newSet.add(permissionId);
        console.log('Added permission:', permissionId);
      }
      console.log('Updated rolePermissions:', Array.from(newSet));
      return newSet;
    });
  }, []);

  const selectAllPermissions = useCallback(() => {
    const allPermissionIds = new Set(permissions.map(p => p.id));
    setRolePermissions(allPermissionIds);
  }, [permissions]);

  const clearAllPermissions = useCallback(() => {
    setRolePermissions(new Set());
  }, []);

  const selectCategoryPermissions = useCallback((categoryName: string) => {
    const category = categories.find(cat => cat.name === categoryName);
    if (category) {
      const categoryPermissionIds = new Set(category.permissions.map(p => p.id));
      setRolePermissions(prev => {
        const newSet = new Set(prev);
        categoryPermissionIds.forEach(id => newSet.add(id));
        return newSet;
      });
    }
  }, [categories]);

  const savePermissions = useCallback(async () => {
    if (!roleId) return;
    
    setSaving(true);
    
    try {
      const permissionUpdates = permissions.map(permission => ({
        permissionId: permission.id,
        allowed: rolePermissions.has(permission.id)
      }));

      console.log('Saving permissions for role:', roleId, 'Updates:', permissionUpdates);
      await permissionService.updateRolePermissions(roleId, permissionUpdates);
      
      // Refresh the role permissions to verify the update
      console.log('Refreshing role permissions to verify update...');
      const updatedRolePermissions = await permissionService.getRolePermissions(roleId);
      console.log('Updated role permissions:', updatedRolePermissions);
      
      // Update the local state with the refreshed data
      setRolePermissions(new Set(updatedRolePermissions.map(rp => rp.permissionId)));
      
      toast.success('Permissions saved successfully');
    } catch (err) {
      console.error('Error saving permissions:', err);
      const errorMessage = err instanceof Error ? err.message : 'Failed to save permissions';
      toast.error(errorMessage);
      throw err;
    } finally {
      setSaving(false);
    }
  }, [roleId, rolePermissions, permissions]);

  const assignPermissions = useCallback(async (permissionIds: string[]) => {
    if (!roleId) return;
    
    try {
      await permissionService.assignPermissionsToRole(roleId, permissionIds);
      setRolePermissions(prev => {
        const newSet = new Set(prev);
        permissionIds.forEach(id => newSet.add(id));
        return newSet;
      });
      toast.success('Permissions assigned successfully');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to assign permissions';
      toast.error(errorMessage);
      throw err;
    }
  }, [roleId]);

  const removePermissions = useCallback(async (permissionIds: string[]) => {
    if (!roleId) return;
    
    try {
      await permissionService.removePermissionsFromRole(roleId, permissionIds);
      setRolePermissions(prev => {
        const newSet = new Set(prev);
        permissionIds.forEach(id => newSet.delete(id));
        return newSet;
      });
      toast.success('Permissions removed successfully');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to remove permissions';
      toast.error(errorMessage);
      throw err;
    }
  }, [roleId]);

  // Load data when roleId changes
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return {
    permissions,
    rolePermissions,
    categories,
    loading,
    saving,
    togglePermission,
    selectAllPermissions,
    clearAllPermissions,
    selectCategoryPermissions,
    savePermissions,
    assignPermissions,
    removePermissions,
    refresh: fetchData
  };
}; 