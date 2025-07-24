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

// Optimized Components
import { OptimizedRolesTab } from './tabs/OptimizedRolesTab';
import { OptimizedUsersTab } from './tabs/OptimizedUsersTab';
import { OptimizedDepartmentsTab } from './tabs/OptimizedDepartmentsTab';
import { OptimizedPermissionMatrixTab } from './tabs/OptimizedPermissionMatrixTab';
import { OptimizationDemoPanel } from './OptimizationDemoPanel';
import { useOptimizedInstitutionStore } from '@/store/optimizedInstitutionStore';
import { useTenantCacheManager } from '@/hooks/useTenantCacheManager';

interface InstitutionDashboardProps {
  tenantId: string;
  className?: string;
  useOptimizedComponents?: boolean; // Toggle between old and new components
}

export function InstitutionDashboard({ 
  tenantId, 
  className = '',
  useOptimizedComponents = true // Default to optimized components
}: InstitutionDashboardProps) {
  const [activeTab, setActiveTab] = useState('overview');
  const { branding } = useTenant();
  const { accessToken } = useAuthStore();
  const [analytics, setAnalytics] = useState<any>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  
  // Manage tenant cache clearing
  const { clearCache } = useTenantCacheManager();
  
  // Original dashboard hook (for backward compatibility)
  const {
    // State
    modalState,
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
    invalidateCache,
    
    // CRUD actions
    deleteUser,
    deleteDepartment,
    deleteRole,
    
    // Quick actions
    quickActions,
  } = useInstitutionDashboard({ tenantId });

  // Optimized store (for new components)
  const optimizedStore = useOptimizedInstitutionStore();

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

  // Initialize optimized store when using optimized components
  useEffect(() => {
    if (useOptimizedComponents) {
      optimizedStore.actions.initialize();
    }
  }, [useOptimizedComponents, optimizedStore.actions]);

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
      
      // If using optimized components, also update the optimized store
      if (useOptimizedComponents) {
        await optimizedStore.actions.fetchUsers({ force: true });
      }
      
    } catch (error) {
      // Revert optimistic update on error
      console.error('Error in handleSetDefaultRole:', error);
      toast.error('Failed to set default role');
      
      // Revert the optimistic update by refreshing data from server
      invalidateCache();
      setTimeout(async () => {
        try {
          await refreshData();
          if (useOptimizedComponents) {
            await optimizedStore.actions.fetchUsers({ force: true });
          }
          console.log('Data reverted after error');
        } catch (refreshError) {
          console.error('Error reverting data:', refreshError);
        }
      }, 500);
    }
  };

  // Enhanced modal handlers that sync both stores
  const handleOptimizedSubmit = async (data: any) => {
    // Get the type from modal state
    const type = modalState.type;
    
    // Call the original handler with just data
    await handleSubmit(data);
    
    // If using optimized components, also refresh the optimized store
    if (useOptimizedComponents) {
      try {
        // Invalidate relevant cache based on type
        switch (type) {
          case 'user':
            optimizedStore.actions.invalidateCache('users');
            break;
          case 'department':
            optimizedStore.actions.invalidateCache('departments');
            break;
          case 'role':
            optimizedStore.actions.invalidateCache('roles');
            break;
          default:
            optimizedStore.actions.invalidateCache('all');
        }
        
        // Refresh the data
        await optimizedStore.actions.refreshData();
      } catch (error) {
        console.error('Failed to refresh optimized store:', error);
      }
    }
  };

  // Enhanced delete handlers that sync both stores
  const handleOptimizedDeleteUser = async (userId: string) => {
    await deleteUser(userId);
    if (useOptimizedComponents) {
      await optimizedStore.actions.fetchUsers({ force: true });
    }
  };

  const handleOptimizedDeleteDepartment = async (departmentId: string) => {
    await deleteDepartment(departmentId);
    if (useOptimizedComponents) {
      await optimizedStore.actions.fetchDepartments({ force: true });
    }
  };

  const handleOptimizedDeleteRole = async (roleId: string) => {
    await deleteRole(roleId);
    if (useOptimizedComponents) {
      await optimizedStore.actions.fetchRoles({ force: true });
    }
  };

  // Enhanced HOD assignment that syncs both stores
  const handleOptimizedAssignHod = async (departmentId: string, userId: string) => {
    await handleAssignHod(departmentId, userId);
    if (useOptimizedComponents) {
      await optimizedStore.actions.fetchDepartments({ force: true });
      await optimizedStore.actions.fetchUsers({ force: true });
    }
  };

  // Loading state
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
      className={`space-y-6 ${className}`}
      style={{ background: branding?.primaryColor ? `${branding.primaryColor}11` : undefined }}
    >
      {/* Optimization Demo Panel - Only show when using optimized components */}
      {useOptimizedComponents && <OptimizationDemoPanel />}

      {/* Analytics Cards */}
      <div className="mb-8">
        {analyticsLoading ? (
          <LoadingSkeleton />
        ) : analytics ? (
          <AnalyticsCards analytics={analytics} branding={branding} />
        ) : null}
      </div>

      {/* Feature Highlights */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <FeatureCard
          icon={<Building2 className="h-5 w-5 text-white" />}
          iconBg={branding?.primaryColor || "#00A79D"}
          title="Department Management"
          description="Create and manage departments, assign heads, and track structure."
          primaryActionLabel="Add Department"
          onPrimaryAction={() => openModal('department', 'create')}
          secondaryActions={[{ label: 'View All', onClick: () => setActiveTab('departments') }]}
        />
        <FeatureCard
          icon={<Shield className="h-5 w-5 text-white" />}
          iconBg={branding?.secondaryColor || "#EF8201"}
          title="Role & Permissions"
          description="Define custom roles, assign permissions, and manage access."
          primaryActionLabel="Add Role"
          onPrimaryAction={() => openModal('role', 'create')}
          secondaryActions={[{ label: 'View All', onClick: () => setActiveTab('roles') }]}
        />
        <FeatureCard
          icon={<Users className="h-5 w-5 text-white" />}
          iconBg={branding?.primaryColor || "#00A79D"}
          title="User Management"
          description="Add, edit, and manage users with role assignments."
          primaryActionLabel="Add User"
          onPrimaryAction={() => openModal('user', 'create')}
          secondaryActions={[{ label: 'View All', onClick: () => setActiveTab('users') }]}
        />
      </div>

      {/* Main Content Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-5" style={{ background: branding?.primaryColor ? `${branding.primaryColor}22` : undefined }}>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="departments">Departments</TabsTrigger>
          <TabsTrigger value="roles">Roles</TabsTrigger>
          <TabsTrigger value="users">Users</TabsTrigger>
          <TabsTrigger value="permissions">Permissions</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <OverviewTab users={users} institution={institution} branding={branding} />
        </TabsContent>

        <TabsContent value="departments">
          {useOptimizedComponents ? (
            <OptimizedDepartmentsTab
              onAddDepartment={() => openModal('department', 'create')}
              onEditDepartment={(department) => openModal('department', 'edit', department)}
              onAssignHod={(department) => openHodModal(department)}
              active={activeTab === 'departments'}
            />
          ) : (
            <DepartmentsTab 
              onAddDepartment={() => openModal('department', 'create')} 
              active={activeTab === 'departments'} 
              branding={branding} 
            />
          )}
        </TabsContent>

        <TabsContent value="roles">
          {useOptimizedComponents ? (
            <OptimizedRolesTab
              onAddRole={() => openModal('role', 'create')}
              onEditRole={(role) => openModal('role', 'edit', role)}
              active={activeTab === 'roles'}
            />
          ) : (
            <RolesTab 
              onAddRole={() => openModal('role', 'create')} 
              active={activeTab === 'roles'} 
              branding={branding} 
            />
          )}
        </TabsContent>

        <TabsContent value="users">
          {useOptimizedComponents ? (
            <OptimizedUsersTab
              onAddUser={() => openModal('user', 'create')}
              onEditUser={(user) => openModal('user', 'edit', user)}
              onSetDefaultRole={handleSetDefaultRole}
              active={activeTab === 'users'}
            />
          ) : (
            <UsersTab 
              onAddUser={() => openModal('user', 'create')} 
              onEditUser={(user) => openModal('user', 'edit', user)} 
              active={activeTab === 'users'} 
              branding={branding} 
            />
          )}
        </TabsContent>

        <TabsContent value="permissions">
          {useOptimizedComponents ? (
            <OptimizedPermissionMatrixTab
              onAddRole={() => openModal('role', 'create')}
              onEditRole={(role) => openModal('role', 'edit', role)}
              active={activeTab === 'permissions'}
            />
          ) : (
            <PermissionMatrix 
              active={activeTab === 'permissions'} 
              branding={branding} 
            />
          )}
        </TabsContent>
      </Tabs>

      {/* Form Modals */}
      {modalState.isOpen && modalState.type === 'department' && (
        <DepartmentFormModal
          isOpen={modalState.isOpen}
          onClose={closeModal}
          onSubmit={handleOptimizedSubmit}
          department={modalState.mode === 'edit' ? modalState.data : undefined}
        />
      )}
      
      {modalState.isOpen && modalState.type === 'user' && (
        <UserFormModal
          isOpen={modalState.isOpen}
          onClose={closeModal}
          onSubmit={handleOptimizedSubmit}
          user={modalState.mode === 'edit' ? modalState.data : undefined}
          roles={roles}
          departments={departments}
        />
      )}
      
      {modalState.isOpen && modalState.type === 'role' && (
        <EnhancedRoleFormModal
          isOpen={modalState.isOpen}
          onClose={closeModal}
          onSubmit={handleOptimizedSubmit}
          role={modalState.mode === 'edit' ? modalState.data : undefined}
        />
      )}

      {/* HOD Assignment Modal */}
      <HodAssignmentModal
        isOpen={hodModal.open}
        department={hodModal.department}
        eligibleCandidates={hodModal.department ? getEligibleHodCandidates(hodModal.department) : []}
        onClose={closeHodModal}
        onAssign={handleOptimizedAssignHod}
        branding={branding}
      />
    </div>
  );
}
