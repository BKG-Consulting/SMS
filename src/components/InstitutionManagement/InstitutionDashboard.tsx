import React, { useEffect, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, RefreshCw, Settings, Trash2, ShieldCheck, Building2, Shield, Users, Star, Crown } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DepartmentFormModal } from './DepartmentFormModal';
import { UserFormModal } from './UserFormModal';
import { RoleFormModal } from './RoleFormModal';
import { EnhancedRoleFormModal } from './EnhancedRoleFormModal';
import { InstitutionHeader } from './InstitutionHeader';
import { AnalyticsCards } from './AnalyticsCards';
import { QuickActions } from './QuickActions';
import { OverviewTab } from './OverviewTab';
import { HodAssignmentModal } from './HodAssignmentModal';
import { DepartmentsTab } from './tabs/DepartmentsTab';
import { RolesTab } from './tabs/RolesTab';
import { UsersTab } from './tabs/UsersTab';
import { useInstitutionDashboard } from '@/hooks/useInstitutionDashboard';
import { FeatureCard } from './FeatureCard';
import { PermissionMatrix } from './tabs/PermissionMatrix';
import { toast } from 'react-toastify';
import { userService } from '@/api/userService';
import { Switch } from '@/components/ui/switch';
import { useInstitutionBaseStore } from '@/store/institutionBaseStore';
import { LoadingSkeleton } from './LoadingSkeleton';
import { useTenant } from '@/context/tenant-context';
import { useAuthStore } from '@/store/authStore';
import { fetchInstitutionAnalytics } from '@/api/tenantService';
import { useTenantCacheManager } from '@/hooks/useTenantCacheManager';


interface InstitutionDashboardProps {
  tenantId: string;
  className?: string;
}

export function InstitutionDashboard({ tenantId, className = '' }: InstitutionDashboardProps) {
  const [activeTab, setActiveTab] = useState('overview');
  const { branding } = useTenant();
  const { accessToken } = useAuthStore();
  const [analytics, setAnalytics] = useState<any>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  
  // Manage tenant cache clearing
  const { clearCache } = useTenantCacheManager();
  
  // Add cache invalidation for modal opening
  const openModalWithCacheInvalidation = (type: 'department' | 'role' | 'user', mode: 'create' | 'edit', data?: any) => {
    // Always invalidate cache before opening modals to ensure fresh data
    invalidateCache();
    clearCache(); // Also clear optimized store cache
    // Small delay to ensure cache invalidation completes
    setTimeout(() => {
      openModal(type, mode, data);
    }, 100);
  };

  // Modal state
  const modalState = {
    isOpen: false,
    type: null as 'department' | 'role' | 'user' | null,
    mode: 'create' as 'create' | 'edit',
    data: undefined as any
  };

  const {
    // State
    modalState: hookModalState,
    hodModal,
    institution,
    users,
    departments,
    roles,
    loading,
    error,
    hodCandidates,
    
    // Actions
    openModal,
    closeModal,
    handleSubmit,
    openHodModal,
    closeHodModal,
    handleAssignHod,
    getEligibleHodCandidates,
    refreshData,
    invalidateCache, // <-- Use this
    
    // CRUD actions
    deleteUser,
    deleteDepartment,
    deleteRole,
    
    // Quick actions
    quickActions,
  } = useInstitutionDashboard({ tenantId });

  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '';

  useEffect(() => {
    async function loadAnalytics() {
      if (!tenantId || !accessToken) return;
      setAnalyticsLoading(true);
      try {
        const data = await fetchInstitutionAnalytics(tenantId, accessToken);
        // Map backend fields to InstitutionAnalytics interface
        setAnalytics({
          totalUsers: data.userCount ?? 0,
          activeUsers: data.activeUserCount ?? 0,
          userGrowth: Array.isArray(data.userGrowth) && data.userGrowth.length > 0 ? data.userGrowth[data.userGrowth.length - 1]._count?.id ?? 0 : 0,
          totalDepartments: data.departmentCount ?? 0,
          activeDepartments: data.activeDepartmentCount ?? data.departmentCount ?? 0,
          departmentUtilization: data.departmentUtilization ?? 0,
          totalRoles: data.roleCount ?? 0,
          activeRoles: data.activeRoleCount ?? data.roleCount ?? 0,
        });
      } catch (e) {
        setAnalytics(null);
      } finally {
        setAnalyticsLoading(false);
      }
    }
    loadAnalytics();
  }, [tenantId, accessToken]);

  // Add handler for setting default role with optimistic updates
  const handleSetDefaultRole = async (user: any, roleId: string, type: 'userRole' | 'userDepartmentRole') => {
    try {
      // Optimistic update - immediately update the UI
      const updatedUser = {
        ...user,
        defaultRole: {
          id: roleId,
          type: type
        }
      };
      
      // Update the user in the store immediately
      const currentUsers = users.map(u => 
        u.id === user.id ? updatedUser : u
      );
      
      // Update the store with the optimistic change
      useInstitutionBaseStore.setState({ users: currentUsers });
      
      // Make the API call
      const response = await userService.setDefaultRole(user.id, roleId, type);
      console.log('API Response:', response);
      
      // Show success message
      toast.success('Default role updated successfully');
      
      // Keep the optimistic update - don't refresh immediately
      // The optimistic update will persist until the next manual refresh or page reload
      // This ensures the UI stays consistent with the user's action
      
    } catch (error) {
      // Revert optimistic update on error
      console.error('Error in handleSetDefaultRole:', error);
      toast.error('Failed to set default role');
      
      // Revert the optimistic update by refreshing data from server
      invalidateCache();
      setTimeout(async () => {
        try {
          await refreshData();
          console.log('Data reverted after error');
        } catch (refreshError) {
          console.error('Error reverting data:', refreshError);
        }
      }, 500);
    }
  };

  // Table configurations - temporarily hardcoded for testing
  const departmentColumns = [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'code', label: 'Code', sortable: true },
    {
      key: 'hod',
      label: 'Head of Department',
      render: (dept: any) => 
        dept.hod ? `${dept.hod.firstName} ${dept.hod.lastName}` : 'Not assigned',
    },
    {
      key: 'isActive',
      label: 'Status',
      render: (dept: any) => 
        dept.isActive ? 'Active' : 'Inactive',
    },
  ];

  const roleColumns = [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'description', label: 'Description' },
    {
      key: 'isSystemRole',
      label: 'Type',
      render: (role: any) => 
        role.isSystemRole ? 'System' : 'Custom',
    },
    {
      key: 'isActive',
      label: 'Status',
      render: (role: any) => 
        role.isActive ? 'Active' : 'Inactive',
    },
    {
      key: 'loginDestination',
      label: 'Login Destination',
      render: (role: any) => role.loginDestination || '-',
    },
    {
      key: 'defaultContext',
      label: 'Default Context',
      render: (role: any) => role.defaultContext || '-',
    },
    {
      key: 'isDefault',
      label: 'Default',
      render: (role: any) => role.isDefault ? '✔️' : '',
    },
    {
      key: 'isRemovable',
      label: 'Removable',
      render: (role: any) => role.isRemovable ? '✔️' : '❌',
    },
  ];

  const userColumns = [
    { key: 'firstName', label: 'First Name', sortable: true },
    { key: 'lastName', label: 'Last Name', sortable: true },
    { key: 'email', label: 'Email', sortable: true },
    {
      key: 'departments',
      label: 'Department(s)',
      render: (user: any) =>
        Array.isArray(user.userDepartmentRoles) && user.userDepartmentRoles.length > 0
          ? user.userDepartmentRoles.map((udr: any) => udr.department?.name).filter(Boolean).join(', ')
          : '—',
    },
    {
      key: 'roles',
      label: 'Role(s)',
      render: (user: any) => {
        // Default role info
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
            })).filter((r: any) => r.id) // Filter out roles without IDs
          : [];
        
        const allRoles = [...institutionRoles, ...departmentRoles];
        
        if (allRoles.length === 0) return '—';
        
        return (
          <div className="space-y-1">
            {allRoles.map((role, idx) => (
              <div key={`${role.id}-${role.type}`} className="flex items-center justify-between group">
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-gray-700">
                    {role.name}
                    {role.department && (
                      <span className="text-gray-500 text-xs ml-1">
                        ({role.department.name})
                      </span>
                    )}
                  </span>
                  {role.isDefault && (
                    <Badge variant="default" className="text-xs bg-green-100 text-green-800 border-green-200 flex items-center gap-1">
                      <div className="w-1.5 h-1.5 bg-green-600 rounded-full animate-pulse"></div>
                      Default
                    </Badge>
                  )}
                </div>
                {!role.isDefault && (
                  <button
                    onClick={() => handleSetDefaultRole(user, role.id, role.type)}
                    className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 text-xs text-blue-600 hover:text-blue-800 font-medium flex items-center gap-1 hover:bg-blue-50 px-2 py-1 rounded"
                    title="Set as default role"
                  >
                    <Crown className="h-3 w-3" />
                    Set as Default
                  </button>
                )}
              </div>
            ))}
          </div>
        );
      },
    },
    {
      key: 'isActive',
      label: 'Status',
      render: (user: any) =>
        user.isActive ? 'Active' : 'Inactive',
    },
  ];

  const departmentActions = [
    {
      label: 'Edit',
      icon: Settings,
      onClick: (dept: any) => openModalWithCacheInvalidation('department', 'edit', dept),
      variant: 'outline' as const,
    },
    {
      label: 'Delete',
      icon: Trash2,
      onClick: (dept: any) => deleteDepartment(dept.id),
      variant: 'destructive' as const,
      disabled: (dept: any) => false,
    },
    {
      label: 'Make HOD',
      icon: ShieldCheck,
      onClick: (dept: any) => openHodModal(dept),
      variant: 'default' as const,
      disabled: (dept: any) => getEligibleHodCandidates(dept).length === 0,
      hidden: (dept: any) => false,
    },
  ];

  const roleActions = [
    {
      label: 'Edit',
      icon: Settings,
      onClick: (role: any) => openModalWithCacheInvalidation('role', 'edit', role),
      variant: 'outline' as const,
      disabled: (role: any) => role.isRemovable === false,
    },
    {
      label: 'Delete',
      icon: Trash2,
      onClick: (role: any) => deleteRole(role.id),
      variant: 'destructive' as const,
      disabled: (role: any) => role.isRemovable === false,
    },
  ];

  const userActions = [
    {
      label: 'Edit',
      icon: Settings,
      onClick: (user: any) => openModalWithCacheInvalidation('user', 'edit', user),
      variant: 'outline' as const,
    },
    {
      label: 'Delete',
      icon: Trash2,
      onClick: (user: any) => deleteUser(user.id),
      variant: 'destructive' as const,
    },
  ];

  // Loading state
  // Show skeleton overlay if loading and no institution data yet
  if (loading && !institution) {
    return <LoadingSkeleton />;
  }

  // Error state
  if (error && !institution) {
    return (
      <Alert variant="destructive" className="max-w-2xl mx-auto">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          Failed to load institution data: {error}
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div
      className={`flex flex-col space-y-3 h-full ${className}`}
      style={{ background: branding?.primaryColor ? `${branding.primaryColor}11` : undefined }}
    >
      {/* Analytics Cards */}
      <div className="flex-shrink-0">
        {analyticsLoading ? (
          <LoadingSkeleton />
        ) : analytics ? (
          <AnalyticsCards analytics={analytics} branding={branding} />
        ) : null}
      </div>
      {/* Feature Highlights */}
      <div className="flex-shrink-0 grid grid-cols-1 md:grid-cols-3 gap-3">
        <FeatureCard
          icon={<Building2 className="h-5 w-5 text-white" />}
          iconBg={branding?.primaryColor || "#00A79D"}
          title="Department Management"
          description="Create and manage departments, assign heads, and track structure."
          primaryActionLabel="Add Department"
          onPrimaryAction={() => openModalWithCacheInvalidation('department', 'create')}
          secondaryActions={[{ label: 'View All', onClick: () => setActiveTab('departments') }]}
        />
        <FeatureCard
          icon={<Shield className="h-5 w-5 text-white" />}
          iconBg={branding?.secondaryColor || "#EF8201"}
          title="Role & Permissions"
          description="Define custom roles, assign permissions, and manage access."
          primaryActionLabel="Add Role"
          onPrimaryAction={() => openModalWithCacheInvalidation('role', 'create')}
          secondaryActions={[{ label: 'View All', onClick: () => setActiveTab('roles') }]}
        />
        <FeatureCard
          icon={<Users className="h-5 w-5 text-white" />}
          iconBg={branding?.primaryColor || "#00A79D"}
          title="User Management"
          description="Add, edit, and manage users with role assignments."
          primaryActionLabel="Add User"
          onPrimaryAction={() => openModalWithCacheInvalidation('user', 'create')}
          secondaryActions={[{ label: 'View All', onClick: () => setActiveTab('users') }]}
        />
      </div>
      {/* Main Content Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex flex-col flex-1 min-h-0 space-y-3">
        <div className="flex-shrink-0 w-full overflow-x-auto">
          <TabsList 
            className="flex w-full min-w-max md:grid md:grid-cols-5 gap-1 p-1" 
            style={{ background: branding?.primaryColor ? `${branding.primaryColor}22` : undefined }}
          >
            <TabsTrigger value="overview" className="flex-shrink-0 whitespace-nowrap">Overview</TabsTrigger>
            <TabsTrigger value="departments" className="flex-shrink-0 whitespace-nowrap">Departments</TabsTrigger>
            <TabsTrigger value="roles" className="flex-shrink-0 whitespace-nowrap">Roles</TabsTrigger>
            <TabsTrigger value="users" className="flex-shrink-0 whitespace-nowrap">Users</TabsTrigger>
            <TabsTrigger value="permissions" className="flex-shrink-0 whitespace-nowrap">Permissions</TabsTrigger>
          </TabsList>
        </div>
        <div className="flex-1 min-h-0 overflow-hidden">
          <TabsContent value="overview" className="h-full overflow-y-auto data-[state=inactive]:hidden">
            <OverviewTab branding={branding} />
          </TabsContent>
          <TabsContent value="departments" className="h-full overflow-y-auto data-[state=inactive]:hidden">
            <DepartmentsTab onAddDepartment={() => openModalWithCacheInvalidation('department', 'create')} active={activeTab === 'departments'} branding={branding} />
          </TabsContent>
          <TabsContent value="roles" className="h-full overflow-y-auto data-[state=inactive]:hidden">
            <RolesTab onAddRole={() => openModalWithCacheInvalidation('role', 'create')} active={activeTab === 'roles'} branding={branding} />
          </TabsContent>
          <TabsContent value="users" className="h-full overflow-y-auto data-[state=inactive]:hidden">
            <UsersTab onAddUser={() => openModalWithCacheInvalidation('user', 'create')} onEditUser={(user) => openModalWithCacheInvalidation('user', 'edit', user)} active={activeTab === 'users'} branding={branding} />
          </TabsContent>
          <TabsContent value="permissions" className="h-full overflow-y-auto data-[state=inactive]:hidden">
            <PermissionMatrix active={activeTab === 'permissions'} branding={branding} />
          </TabsContent>
        </div>
      </Tabs>
      {/* Form Modals */}
      {modalState.isOpen && modalState.type === 'department' && (
        <DepartmentFormModal
          isOpen={modalState.isOpen}
          onClose={closeModal}
          onSubmit={handleSubmit}
          department={modalState.mode === 'edit' ? modalState.data : undefined}
        />
      )}
      
      {modalState.isOpen && modalState.type === 'user' && (
        <UserFormModal
          isOpen={modalState.isOpen}
          onClose={closeModal}
          onSubmit={handleSubmit}
          user={modalState.mode === 'edit' ? modalState.data : undefined}
        />
      )}
      
      {modalState.isOpen && modalState.type === 'role' && (
        <EnhancedRoleFormModal
          isOpen={modalState.isOpen}
          onClose={closeModal}
          onSubmit={handleSubmit}
          role={modalState.mode === 'edit' ? modalState.data : undefined}
        />
      )}
      {/* HOD Assignment Modal */}
      <HodAssignmentModal
        isOpen={hodModal.open}
        department={hodModal.department}
        eligibleCandidates={hodModal.department ? getEligibleHodCandidates(hodModal.department) : []}
        onClose={closeHodModal}
        onAssign={handleAssignHod}
        branding={branding}
      />
    </div>
  );
}