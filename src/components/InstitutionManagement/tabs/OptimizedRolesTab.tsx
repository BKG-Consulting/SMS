import React, { useEffect, useMemo } from 'react';
import { Plus, Shield, Settings, Trash2, RotateCcw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import OptimizedDataTable from '../OptimizedDataTable';
import { useOptimizedInstitutionStore } from '@/store/optimizedInstitutionStore';
import { TableColumn, TableAction } from '@/types/institution';

interface OptimizedRolesTabProps {
  onAddRole?: () => void;
  onEditRole?: (role: any) => void;
  active?: boolean;
}

export function OptimizedRolesTab({ onAddRole, onEditRole, active }: OptimizedRolesTabProps) {
  const {
    // Data selectors
    selectors: { 
      getAllRoles, 
      getActiveRoles, 
      getSystemRoles, 
      getCustomRoles,
      getAnalytics,
      isLoading,
      hasError 
    },
    // Actions
    actions: { 
      fetchRoles, 
      deleteRole, 
      setSearchQuery, 
      setFilters, 
      setSortConfig,
      invalidateCache 
    },
    // State
    searchQuery,
    filters,
    sortConfig,
    error,
  } = useOptimizedInstitutionStore();
  
  // Fetch roles when tab becomes active
  useEffect(() => {
    if (active) {
      fetchRoles({ force: false });
    }
  }, [active, fetchRoles]);
  
  // Memoized data to prevent unnecessary re-renders
  const roles = useMemo(() => getAllRoles(), [getAllRoles]);
  const analytics = useMemo(() => getAnalytics(), [getAnalytics]);
  
  // Column definitions with optimized renders
  const columns: TableColumn<any>[] = useMemo(() => [
    { 
      key: 'name', 
      label: 'Name', 
      sortable: true,
      render: (role) => (
        <div className="flex items-center space-x-2">
          <span className="font-medium">{role.name}</span>
          {role.isSystemRole && (
            <Badge variant="secondary" className="text-xs">
              System
            </Badge>
          )}
        </div>
      ),
    },
    { 
      key: 'description', 
      label: 'Description', 
      sortable: true,
      render: (role) => (
        <span className="text-gray-600 text-sm line-clamp-2">
          {role.description || 'No description'}
        </span>
      ),
    },
    {
      key: 'permissions',
      label: 'Permissions',
      render: (role) => {
        const permissionCount = role.permissions?.length || 0;
        return (
          <div className="flex items-center space-x-2">
            <Shield className="h-4 w-4 text-blue-500" />
            <span className="text-sm">{permissionCount} permissions</span>
          </div>
        );
      },
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (role) => (
        <Badge 
          variant={role.isActive ? 'default' : 'secondary'}
          className={role.isActive ? 'bg-green-100 text-green-800' : ''}
        >
          {role.isActive ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      key: 'users',
      label: 'Users',
      render: (role) => {
        const userCount = role.userCount || 0;
        return (
          <span className="text-sm text-gray-600">
            {userCount} {userCount === 1 ? 'user' : 'users'}
          </span>
        );
      },
    },
    {
      key: 'loginDestination',
      label: 'Login Route',
      render: (role) => (
        <code className="text-xs bg-gray-100 px-2 py-1 rounded">
          {role.loginDestination || '/dashboard'}
        </code>
      ),
    },
  ], []);
  
  // Action definitions with optimized handlers
  const actions: TableAction<any>[] = useMemo(() => [
    {
      label: 'Edit',
      icon: Settings,
      onClick: (role) => onEditRole?.(role),
      variant: 'outline',
      disabled: (role) => !role.isRemovable,
    },
    {
      label: 'Reset Permissions',
      icon: RotateCcw,
      onClick: async (role) => {
        try {
          // Call API to reset permissions
          await fetch(`/api/roles/${role.id}/reset-permissions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ roleName: role.name }),
          });
          invalidateCache('roles');
          await fetchRoles({ force: true });
        } catch (error) {
          console.error('Failed to reset permissions:', error);
        }
      },
      variant: 'outline',
      hidden: (role) => !role.isSystemRole,
    },
    {
      label: 'Delete',
      icon: Trash2,
      onClick: async (role) => {
        if (window.confirm(`Are you sure you want to delete the role "${role.name}"?`)) {
          await deleteRole(role.id);
        }
      },
      variant: 'destructive',
      disabled: (role) => !role.isRemovable,
    },
  ], [onEditRole, deleteRole, fetchRoles, invalidateCache]);
  
  // Refresh handler
  const handleRefresh = async () => {
    invalidateCache('roles');
    await fetchRoles({ force: true });
  };
  
  // Filter handlers
  const handleFilterChange = (newFilters: Record<string, any>) => {
    setFilters(newFilters);
  };
  
  // Analytics for the table header
  const roleAnalytics = useMemo(() => ({
    totalCount: analytics.totalRoles,
    activeCount: analytics.activeRoles,
    growth: 0, // Calculate from historical data if available
  }), [analytics]);
  
  return (
    <OptimizedDataTable
      data={roles}
      columns={columns}
      actions={actions}
      title="Roles"
      loading={isLoading('roles')}
      error={error}
      searchable={true}
      filterable={true}
      sortable={true}
      virtualized={roles.length > 50}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      sortConfig={sortConfig}
      onSortChange={setSortConfig}
      filters={filters}
      onFilterChange={handleFilterChange}
      onRefresh={handleRefresh}
      onAdd={onAddRole}
      emptyMessage="No roles found. Create your first role to get started."
      analytics={roleAnalytics}
      className="w-full"
    />
  );
}

export default OptimizedRolesTab;
