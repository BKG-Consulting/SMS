import { useState, useCallback, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { userService } from '../services/userService';
import { CreateUserData, UpdateUserData, User, UserFilters, UserStats } from '../types/user.types';

export function useUserManagement() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [stats, setStats] = useState<UserStats | null>(null);
  const [filters, setFilters] = useState<UserFilters>({});

  // Fetch all users
  const fetchUsers = useCallback(async (userFilters?: UserFilters) => {
    setLoading(true);
    try {
      const fetchedUsers = await userService.getUsers(userFilters || filters);
      setUsers(fetchedUsers);
    } catch (error: any) {
      toast.error(error.message || 'Failed to fetch users');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  // Create new user
  const createUser = useCallback(async (userData: CreateUserData) => {
    setCreating(true);
    try {
      const newUser = await userService.createUser(userData);
      
      // Ensure the new user has the required nested properties
      const normalizedUser: User = {
        ...newUser,
        userDepartmentRoles: newUser.userDepartmentRoles || [],
        userRoles: newUser.userRoles || [],
        departments: newUser.departments || [],
        roles: newUser.roles || [],
        effectivePermissions: newUser.effectivePermissions || [],
        verified: newUser.verified || false
      };
      
      setUsers(prev => [...prev, normalizedUser]);
      toast.success('User created successfully');
      
      // Refresh the users list after a short delay to ensure we have the latest data
      setTimeout(() => {
        fetchUsers();
      }, 1000);
      
      return normalizedUser;
    } catch (error: any) {
      toast.error(error.message || 'Failed to create user');
      throw error;
    } finally {
      setCreating(false);
    }
  }, [fetchUsers]);

  // Update user
  const updateUser = useCallback(async (userData: UpdateUserData) => {
    setUpdating(true);
    try {
      const updatedUser = await userService.updateUser(userData);
      
      // Ensure the updated user has the required nested properties
      const normalizedUser: User = {
        ...updatedUser,
        userDepartmentRoles: updatedUser.userDepartmentRoles || [],
        userRoles: updatedUser.userRoles || [],
        departments: updatedUser.departments || [],
        roles: updatedUser.roles || [],
        effectivePermissions: updatedUser.effectivePermissions || [],
        verified: updatedUser.verified || false
      };
      
      setUsers(prev => prev.map(user => 
        user.id === normalizedUser.id ? normalizedUser : user
      ));
      toast.success('User updated successfully');
      
      // Refresh the users list after a short delay to ensure we have the latest data
      setTimeout(() => {
        fetchUsers();
      }, 1000);
      
      return normalizedUser;
    } catch (error: any) {
      toast.error(error.message || 'Failed to update user');
      throw error;
    } finally {
      setUpdating(false);
    }
  }, [fetchUsers]);

  // Comprehensive user update with role and department management
  const updateUserComprehensive = useCallback(async (userId: string, updateData: {
    basicInfo?: Partial<UpdateUserData>;
    roleUpdates?: {
      addRoles?: Array<{ roleId: string; isDefault?: boolean }>;
      removeRoles?: string[];
      setDefaultRole?: string;
    };
    departmentUpdates?: {
      addDepartments?: Array<{ departmentId: string; roleId: string; isPrimary?: boolean; isDefault?: boolean }>;
      removeDepartments?: string[];
      setPrimaryDepartment?: string;
    };
  }) => {
    setUpdating(true);
    try {
      const updatedUser = await userService.updateUserComprehensive(userId, updateData);
      
      // Ensure the updated user has the required nested properties
      const normalizedUser: User = {
        ...updatedUser,
        userDepartmentRoles: updatedUser.userDepartmentRoles || [],
        userRoles: updatedUser.userRoles || [],
        departments: updatedUser.departments || [],
        roles: updatedUser.roles || [],
        effectivePermissions: updatedUser.effectivePermissions || [],
        verified: updatedUser.verified || false
      };
      
      setUsers(prev => prev.map(user => 
        user.id === normalizedUser.id ? normalizedUser : user
      ));
      toast.success('User updated successfully');
      
      // Refresh the users list after a short delay to ensure we have the latest data
      setTimeout(() => {
        fetchUsers();
      }, 1000);
      
      return normalizedUser;
    } catch (error: any) {
      toast.error(error.message || 'Failed to update user');
      throw error;
    } finally {
      setUpdating(false);
    }
  }, [fetchUsers]);

  // Delete user
  const deleteUser = useCallback(async (userId: string) => {
    setDeleting(true);
    try {
      await userService.deleteUser(userId);
      setUsers(prev => prev.filter(user => user.id !== userId));
      toast.success('User deleted successfully');
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete user');
      throw error;
    } finally {
      setDeleting(false);
    }
  }, []);

  // Get single user
  const getUser = useCallback(async (userId: string) => {
    try {
      return await userService.getUser(userId);
    } catch (error: any) {
      toast.error(error.message || 'Failed to fetch user');
      throw error;
    }
  }, []);

  // Assign role to user
  const assignRoleToUser = useCallback(async (userId: string, roleId: string, isDefault: boolean = false) => {
    try {
      await userService.assignRoleToUser(userId, roleId, isDefault);
      // Refresh user data to get updated roles
      await fetchUsers();
      toast.success('Role assigned successfully');
    } catch (error: any) {
      toast.error(error.message || 'Failed to assign role');
      throw error;
    }
  }, [fetchUsers]);

  // Remove role from user
  const removeRoleFromUser = useCallback(async (userId: string, roleId: string) => {
    try {
      await userService.removeRoleFromUser(userId, roleId);
      // Refresh user data to get updated roles
      await fetchUsers();
      toast.success('Role removed successfully');
    } catch (error: any) {
      toast.error(error.message || 'Failed to remove role');
      throw error;
    }
  }, [fetchUsers]);

  // Set default role for user
  const setDefaultRole = useCallback(async (userId: string, roleId: string) => {
    try {
      await userService.setDefaultRole(userId, roleId);
      // Refresh user data to get updated default role
      await fetchUsers();
      toast.success('Default role updated successfully');
    } catch (error: any) {
      toast.error(error.message || 'Failed to set default role');
      throw error;
    }
  }, [fetchUsers]);

  // Fetch user stats
  const fetchUserStats = useCallback(async () => {
    try {
      const userStats = await userService.getUserStats();
      setStats(userStats);
    } catch (error: any) {
      toast.error(error.message || 'Failed to fetch user stats');
    }
  }, []);

  // Get users by department
  const getUsersByDepartment = useCallback(async (departmentId: string) => {
    try {
      return await userService.getUsersByDepartment(departmentId);
    } catch (error: any) {
      toast.error(error.message || 'Failed to fetch department users');
      throw error;
    }
  }, []);

  // Get users by role
  const getUsersByRole = useCallback(async (roleId: string) => {
    try {
      return await userService.getUsersByRole(roleId);
    } catch (error: any) {
      toast.error(error.message || 'Failed to fetch role users');
      throw error;
    }
  }, []);

  // Update filters
  const updateFilters = useCallback((newFilters: UserFilters) => {
    setFilters(newFilters);
  }, []);

  // Apply filters and fetch users
  const applyFilters = useCallback((newFilters: UserFilters) => {
    setFilters(newFilters);
    fetchUsers(newFilters);
  }, [fetchUsers]);

  // Clear filters
  const clearFilters = useCallback(() => {
    setFilters({});
    fetchUsers({});
  }, [fetchUsers]);

  // Search users
  const searchUsers = useCallback((searchTerm: string) => {
    const searchFilters = { ...filters, search: searchTerm };
    setFilters(searchFilters);
    fetchUsers(searchFilters);
  }, [filters, fetchUsers]);

  // Filter users by department
  const filterByDepartment = useCallback((departmentId: string) => {
    const departmentFilters = { ...filters, departmentId };
    setFilters(departmentFilters);
    fetchUsers(departmentFilters);
  }, [filters, fetchUsers]);

  // Filter users by role
  const filterByRole = useCallback((roleId: string) => {
    const roleFilters = { ...filters, roleId };
    setFilters(roleFilters);
    fetchUsers(roleFilters);
  }, [filters, fetchUsers]);

  // Get user's effective permissions (aggregated from all roles)
  const getUserEffectivePermissions = useCallback((user: User) => {
    const allPermissions = new Map();
    
    // Collect permissions from all user roles
    user.roles.forEach(role => {
      if (role.permissions) {
        role.permissions.forEach(permission => {
          const key = `${permission.module}:${permission.action}`;
          if (!allPermissions.has(key)) {
            allPermissions.set(key, permission);
          }
        });
      }
    });

    return Array.from(allPermissions.values());
  }, []);

  // Check if user has specific permission
  const userHasPermission = useCallback((user: User, permission: string) => {
    const effectivePermissions = getUserEffectivePermissions(user);
    return effectivePermissions.some(p => `${p.module}:${p.action}` === permission);
  }, [getUserEffectivePermissions]);

  // Get user's default role
  const getUserDefaultRole = useCallback((user: User) => {
    return user.roles.find(role => role.isDefault) || user.roles[0];
  }, []);

  // Check if user is HOD of any department
  const isUserHOD = useCallback((user: User) => {
    return user.roles.some(role => 
      role.name === 'HOD' || role.name === 'HOD_AUDITOR'
    );
  }, []);

  // Get user's HOD departments
  const getUserHODDepartments = useCallback((user: User) => {
    return user.departments.filter(dept => dept.hodId === user.id);
  }, []);

  // Initialize data
  useEffect(() => {
    fetchUsers();
    fetchUserStats();
  }, [fetchUsers, fetchUserStats]);

  return {
    // State
    users,
    loading,
    creating,
    updating,
    deleting,
    stats,
    filters,

    // Actions
    fetchUsers,
    createUser,
    updateUser,
    updateUserComprehensive,
    deleteUser,
    getUser,
    assignRoleToUser,
    removeRoleFromUser,
    setDefaultRole,
    fetchUserStats,
    getUsersByDepartment,
    getUsersByRole,

    // Filter actions
    updateFilters,
    applyFilters,
    clearFilters,
    searchUsers,
    filterByDepartment,
    filterByRole,

    // Utility functions
    getUserEffectivePermissions,
    userHasPermission,
    getUserDefaultRole,
    isUserHOD,
    getUserHODDepartments,
  };
} 