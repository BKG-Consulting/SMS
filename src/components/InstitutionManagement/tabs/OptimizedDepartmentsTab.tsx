import React, { useEffect, useMemo } from 'react';
import { Plus, Building, Users, Settings, Trash2, UserCheck, MapPin } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import OptimizedDataTable from '../OptimizedDataTable';
import { useOptimizedInstitutionStore } from '@/store/optimizedInstitutionStore';
import { TableColumn, TableAction } from '@/types/institution';

interface OptimizedDepartmentsTabProps {
  onAddDepartment?: () => void;
  onEditDepartment?: (department: any) => void;
  onAssignHod?: (department: any) => void;
  active?: boolean;
}

export function OptimizedDepartmentsTab({ 
  onAddDepartment, 
  onEditDepartment, 
  onAssignHod,
  active 
}: OptimizedDepartmentsTabProps) {
  const {
    // Data selectors
    selectors: { 
      getAllDepartments, 
      getActiveDepartments, 
      getUsersByDepartment,
      getAnalytics,
      isLoading,
      hasError 
    },
    // Actions
    actions: { 
      fetchDepartments, 
      deleteDepartment, 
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
  
  // Fetch departments when tab becomes active
  useEffect(() => {
    if (active) {
      fetchDepartments({ force: false });
    }
  }, [active, fetchDepartments]);
  
  // Memoized data to prevent unnecessary re-renders
  const departments = useMemo(() => getAllDepartments(), [getAllDepartments]);
  const analytics = useMemo(() => getAnalytics(), [getAnalytics]);
  
  // Column definitions with optimized renders
  const columns: TableColumn<any>[] = useMemo(() => [
    { 
      key: 'name', 
      label: 'Department', 
      sortable: true,
      render: (department) => (
        <div className="flex items-center space-x-3">
          <div className="flex-shrink-0">
            <div className="h-8 w-8 rounded-lg bg-blue-100 flex items-center justify-center">
              <Building className="h-4 w-4 text-blue-600" />
            </div>
          </div>
          <div>
            <div className="font-medium text-gray-900">
              {department.name}
            </div>
            <div className="text-sm text-gray-500">
              Code: {department.code || 'N/A'}
            </div>
          </div>
        </div>
      ),
    },
    { 
      key: 'description', 
      label: 'Description', 
      render: (department) => (
        <span className="text-gray-600 text-sm line-clamp-2">
          {department.description || 'No description available'}
        </span>
      ),
    },
    {
      key: 'hod',
      label: 'Head of Department',
      render: (department) => {
        if (department.hod) {
          return (
            <div className="flex items-center space-x-2">
              <div className="h-6 w-6 rounded-full bg-green-100 flex items-center justify-center">
                <UserCheck className="h-3 w-3 text-green-600" />
              </div>
              <span className="text-sm font-medium">
                {department.hod.firstName} {department.hod.lastName}
              </span>
            </div>
          );
        }
        
        return (
          <div className="flex items-center space-x-2">
            <div className="h-6 w-6 rounded-full bg-gray-100 flex items-center justify-center">
              <Users className="h-3 w-3 text-gray-400" />
            </div>
            <span className="text-sm text-gray-500">Not assigned</span>
            <Button
              size="sm"
              variant="outline"
              onClick={() => onAssignHod?.(department)}
              className="text-xs"
            >
              Assign
            </Button>
          </div>
        );
      },
    },
    {
      key: 'users',
      label: 'Members',
      render: (department) => {
        const users = getUsersByDepartment(department.id);
        const userCount = users.length;
        
        return (
          <div className="flex items-center space-x-2">
            <Users className="h-4 w-4 text-gray-400" />
            <span className="text-sm text-gray-600">
              {userCount} {userCount === 1 ? 'member' : 'members'}
            </span>
          </div>
        );
      },
    },
    {
      key: 'campus',
      label: 'Campus',
      render: (department) => (
        department.campus ? (
          <div className="flex items-center space-x-2">
            <MapPin className="h-4 w-4 text-gray-400" />
            <span className="text-sm text-gray-600">
              {department.campus.name}
            </span>
          </div>
        ) : (
          <span className="text-gray-400 text-sm">—</span>
        )
      ),
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (department) => (
        <Badge 
          variant={department.isActive ? 'default' : 'secondary'}
          className={department.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}
        >
          {department.isActive ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      key: 'createdAt',
      label: 'Created',
      sortable: true,
      render: (department) => (
        <span className="text-sm text-gray-600">
          {new Date(department.createdAt).toLocaleDateString()}
        </span>
      ),
    },
  ], [getUsersByDepartment, onAssignHod]);
  
  // Action definitions with optimized handlers
  const actions: TableAction<any>[] = useMemo(() => [
    {
      label: 'Edit',
      icon: Settings,
      onClick: (department) => onEditDepartment?.(department),
      variant: 'outline',
    },
    {
      label: 'Assign HOD',
      icon: UserCheck,
      onClick: (department) => onAssignHod?.(department),
      variant: 'outline',
      hidden: (department) => !!department.hod,
    },
    {
      label: 'Change HOD',
      icon: Users,
      onClick: (department) => onAssignHod?.(department),
      variant: 'outline',
      hidden: (department) => !department.hod,
    },
    {
      label: 'View Members',
      icon: Users,
      onClick: (department) => {
        // This would navigate to a filtered users view or open a modal
        console.log('View members for:', department);
      },
      variant: 'outline',
    },
    {
      label: 'Delete',
      icon: Trash2,
      onClick: async (department) => {
        const users = getUsersByDepartment(department.id);
        
        if (users.length > 0) {
          alert(`Cannot delete department "${department.name}" because it has ${users.length} members. Please reassign or remove all members first.`);
          return;
        }
        
        if (window.confirm(`Are you sure you want to delete the department "${department.name}"?`)) {
          await deleteDepartment(department.id);
        }
      },
      variant: 'destructive',
      disabled: (department) => {
        const users = getUsersByDepartment(department.id);
        return users.length > 0;
      },
    },
  ], [onEditDepartment, onAssignHod, deleteDepartment, getUsersByDepartment]);
  
  // Refresh handler
  const handleRefresh = async () => {
    invalidateCache('departments');
    await fetchDepartments({ force: true });
  };
  
  // Filter handlers
  const handleFilterChange = (newFilters: Record<string, any>) => {
    setFilters(newFilters);
  };
  
  // Analytics for the table header
  const departmentAnalytics = useMemo(() => ({
    totalCount: analytics.totalDepartments,
    activeCount: analytics.activeDepartments,
    growth: 0, // Calculate from historical data if available
  }), [analytics]);
  
  return (
    <OptimizedDataTable
      data={departments}
      columns={columns}
      actions={actions}
      title="Departments"
      loading={isLoading('departments')}
      error={error}
      searchable={true}
      filterable={true}
      sortable={true}
      virtualized={departments.length > 50}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      sortConfig={sortConfig}
      onSortChange={setSortConfig}
      filters={filters}
      onFilterChange={handleFilterChange}
      onRefresh={handleRefresh}
      onAdd={onAddDepartment}
      emptyMessage="No departments found. Create your first department to get started."
      analytics={departmentAnalytics}
      className="w-full"
    />
  );
}

export default OptimizedDepartmentsTab;
