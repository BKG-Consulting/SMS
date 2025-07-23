import React, { useEffect, useMemo } from 'react';
import { Plus, Mail, Crown, Settings, Trash2, UserCheck, UserX } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import OptimizedDataTable from '../OptimizedDataTable';
import { useOptimizedInstitutionStore } from '@/store/optimizedInstitutionStore';
import { TableColumn, TableAction } from '@/types/institution';
import { userService } from '@/api/userService';

interface OptimizedUsersTabProps {
  onAddUser?: () => void;
  onEditUser?: (user: any) => void;
  onSetDefaultRole?: (user: any, roleId: string, type: "userRole" | "userDepartmentRole") => Promise<void>;
  active?: boolean;
}

export function OptimizedUsersTab({ onAddUser, onEditUser, onSetDefaultRole, active }: OptimizedUsersTabProps) {
  const {
    // Data selectors
    selectors: { 
      getAllUsers, 
      getActiveUsers, 
      getAnalytics,
      isLoading,
      hasError 
    },
    // Actions
    actions: { 
      fetchUsers, 
      deleteUser, 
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
  
  // Fetch users when tab becomes active
  useEffect(() => {
    if (active) {
      fetchUsers({ force: false });
    }
  }, [active, fetchUsers]);
  
  // Memoized data to prevent unnecessary re-renders
  const users = useMemo(() => getAllUsers(), [getAllUsers]);
  const analytics = useMemo(() => getAnalytics(), [getAnalytics]);
  
  // Optimized role render function
  const renderUserRoles = useMemo(() => (user: any) => {
    const defaultRoleId = user.defaultRole?.id;
    const defaultRoleType = user.defaultRole?.type;
    
    // Institution/global roles
    const institutionRoles = Array.isArray(user.roles)
      ? user.roles.map((r: any) => ({
          ...r,
          isDefault: defaultRoleId === r.id && defaultRoleType === 'userRole',
          type: 'userRole' as const
        }))
      : [];
    
    // Department roles
    const departmentRoles = Array.isArray(user.userDepartmentRoles)
      ? user.userDepartmentRoles.map((udr: any) => ({
          ...udr.role,
          department: udr.department,
          isDefault: defaultRoleId === udr.role?.id && defaultRoleType === 'userDepartmentRole',
          type: 'userDepartmentRole'
        })).filter((r: any) => r.id)
      : [];
    
    const allRoles = [...institutionRoles, ...departmentRoles];
    
    if (allRoles.length === 0) return <span className="text-gray-400">—</span>;
    
    return (
      <div className="space-y-1 max-w-xs">
        {allRoles.slice(0, 3).map((role: any, idx: number) => (
          <div key={`${role.id}-${role.type}`} className="flex items-center space-x-2">
            <Badge 
              variant={role.isDefault ? 'default' : 'secondary'}
              className={`text-xs ${role.isDefault ? 'bg-green-100 text-green-800 border-green-200' : ''}`}
            >
              {role.name}
              {role.department && (
                <span className="ml-1 text-gray-500">({role.department.name})</span>
              )}
              {role.isDefault && (
                <Crown className="h-3 w-3 ml-1" />
              )}
            </Badge>
          </div>
        ))}
        {allRoles.length > 3 && (
          <Badge variant="outline" className="text-xs">
            +{allRoles.length - 3} more
          </Badge>
        )}
      </div>
    );
  }, []);
  
  // Column definitions with optimized renders
  const columns: TableColumn<any>[] = useMemo(() => [
    { 
      key: 'name', 
      label: 'Name', 
      sortable: true,
      render: (user: any) => (
        <div className="flex items-center space-x-3">
          <div className="flex-shrink-0">
            <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center">
              <span className="text-sm font-medium text-blue-600">
                {user.firstName?.[0]}{user.lastName?.[0]}
              </span>
            </div>
          </div>
          <div>
            <div className="font-medium text-gray-900">
              {user.firstName} {user.lastName}
            </div>
            <div className="text-sm text-gray-500 flex items-center">
              <Mail className="h-3 w-3 mr-1" />
              {user.email}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'departments',
      label: 'Department(s)',
      render: (user: any) => {
        const departments = Array.isArray(user.userDepartmentRoles) && user.userDepartmentRoles.length > 0
          ? user.userDepartmentRoles.map((udr: any) => udr.department?.name).filter(Boolean)
          : [];
        
        if (departments.length === 0) return <span className="text-gray-400">—</span>;
        
        return (
          <div className="space-y-1">
            {departments.slice(0, 2).map((dept: string, idx: number) => (
              <Badge key={idx} variant="outline" className="text-xs">
                {dept}
              </Badge>
            ))}
            {departments.length > 2 && (
              <Badge variant="outline" className="text-xs">
                +{departments.length - 2} more
              </Badge>
            )}
          </div>
        );
      },
    },
    {
      key: 'roles',
      label: 'Role(s)',
      render: renderUserRoles,
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (user: any) => (
        <div className="flex items-center space-x-2">
          <Badge 
            variant={user.isActive ? 'default' : 'secondary'}
            className={user.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}
          >
            {user.isActive ? (
              <>
                <UserCheck className="h-3 w-3 mr-1" />
                Active
              </>
            ) : (
              <>
                <UserX className="h-3 w-3 mr-1" />
                Inactive
              </>
            )}
          </Badge>
          {user.verified && (
            <Badge variant="outline" className="text-xs text-blue-600 border-blue-200">
              Verified
            </Badge>
          )}
        </div>
      ),
    },
    {
      key: 'lastLogin',
      label: 'Last Login',
      sortable: true,
      render: (user: any) => (
        <span className="text-sm text-gray-600">
          {user.lastLoginAt 
            ? new Date(user.lastLoginAt).toLocaleDateString()
            : 'Never'
          }
        </span>
      ),
    },
    {
      key: 'createdAt',
      label: 'Created',
      sortable: true,
      render: (user: any) => (
        <span className="text-sm text-gray-600">
          {new Date(user.createdAt).toLocaleDateString()}
        </span>
      ),
    },
  ], [renderUserRoles]);
  
  // Action definitions with optimized handlers
  const actions: TableAction<any>[] = useMemo(() => [
    {
      label: 'Edit',
      icon: Settings,
      onClick: (user: any) => onEditUser?.(user),
      variant: 'outline',
    },
    {
      label: 'Set Default Role',
      icon: Crown,
      onClick: async (user: any) => {
        // This would open a modal or dropdown to select default role
        console.log('Set default role for:', user);
      },
      variant: 'outline',
      hidden: (user: any) => !user.roles || user.roles.length === 0,
    },
    {
      label: (user: any) => user.isActive ? 'Deactivate' : 'Activate',
      icon: (user: any) => user.isActive ? UserX : UserCheck,
      onClick: async (user: any) => {
        try {
          await userService.updateUser(user.id, { isActive: !user.isActive });
          invalidateCache('users');
          await fetchUsers({ force: true });
        } catch (error) {
          console.error('Failed to update user status:', error);
        }
      },
      variant: 'outline',
    },
    {
      label: 'Delete',
      icon: Trash2,
      onClick: async (user: any) => {
        if (window.confirm(`Are you sure you want to delete user "${user.firstName} ${user.lastName}"?`)) {
          await deleteUser(user.id);
        }
      },
      variant: 'destructive',
    },
  ], [onEditUser, deleteUser, fetchUsers, invalidateCache]);
  
  // Refresh handler
  const handleRefresh = async () => {
    invalidateCache('users');
    await fetchUsers({ force: true });
  };
  
  // Filter handlers
  const handleFilterChange = (newFilters: Record<string, any>) => {
    setFilters(newFilters);
  };
  
  // Analytics for the table header
  const userAnalytics = useMemo(() => ({
    totalCount: analytics.totalUsers,
    activeCount: analytics.activeUsers,
    growth: analytics.userGrowth || 0,
  }), [analytics]);
  
  return (
    <OptimizedDataTable
      data={users}
      columns={columns}
      actions={actions}
      title="Users"
      loading={isLoading('users')}
      error={error}
      searchable={true}
      filterable={true}
      sortable={true}
      virtualized={users.length > 50}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      sortConfig={sortConfig}
      onSortChange={setSortConfig}
      filters={filters}
      onFilterChange={handleFilterChange}
      onRefresh={handleRefresh}
      onAdd={onAddUser}
      emptyMessage="No users found. Add your first user to get started."
      analytics={userAnalytics}
      className="w-full"
    />
  );
}

export default OptimizedUsersTab;
