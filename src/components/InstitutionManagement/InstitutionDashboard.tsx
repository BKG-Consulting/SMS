import React from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertCircle, RefreshCw, Settings, Trash2, ShieldCheck, Building2, Shield, Users, Star } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DepartmentFormModal } from './DepartmentFormModal';
import { UserFormModal } from './UserFormModal';
import { RoleFormModal } from './RoleFormModal';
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
import { useState } from 'react';
import { toast } from 'react-toastify';
import { userService } from '@/api/userService';
import { Switch } from '@/components/ui/switch';


interface InstitutionDashboardProps {
  tenantId: string;
  className?: string;
}

export function InstitutionDashboard({ tenantId, className = '' }: InstitutionDashboardProps) {
  const [activeTab, setActiveTab] = useState('overview');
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
    analytics,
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

  // Add handler for setting default role
  const handleSetDefaultRole = async (user: any, roleId: string, type: 'userRole' | 'userDepartmentRole') => {
    try {
      await userService.setDefaultRole(user.id, roleId, type);
      toast.success('Default role updated');
      invalidateCache(); // <-- Invalidate cache before refresh
      await refreshData();
      console.log('refreshData completed.');
    } catch (error) {
      toast.error('Failed to set default role');
      console.error('Error in handleSetDefaultRole:', error);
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
        // Institution/global roles
        const institutionRoles = Array.isArray(user.roles)
          ? user.roles.map((r: any) => r.name).filter(Boolean)
          : [];
        // Department roles
        const departmentRoles = Array.isArray(user.userDepartmentRoles)
          ? user.userDepartmentRoles.map((udr: any) =>
              udr.role?.name
                ? `${udr.role.name}${udr.department ? ` (${udr.department.name})` : ''}`
                : null
            ).filter(Boolean)
          : [];
        // Default role info
        const defaultRoleId = user.defaultRole?.id;
        const defaultRoleType = user.defaultRole?.type;
        return (
          <>
            {/* Institution roles with toggle */}
            {Array.isArray(user.roles) && user.roles.map((r: any, idx: number) => (
              <span key={r.id} style={{ marginRight: 8, display: 'inline-flex', alignItems: 'center' }}>
                {r.name}
                <Switch
                  checked={defaultRoleId === r.id && defaultRoleType === 'userRole'}
                  onCheckedChange={checked => {
                    if (checked) handleSetDefaultRole(user, r.id, 'userRole');
                  }}
                  disabled={defaultRoleId === r.id && defaultRoleType === 'userRole'}
                  className="ml-2"
                  aria-label={defaultRoleId === r.id && defaultRoleType === 'userRole' ? 'Current Default Role' : 'Make this the Default Role'}
                />
                {idx < institutionRoles.length - 1 || departmentRoles.length > 0 ? ', ' : ''}
              </span>
            ))}
            {/* Department roles with toggle */}
            {Array.isArray(user.userDepartmentRoles) && user.userDepartmentRoles.map((udr: any, idx: number) => (
              <span key={udr.id} style={{ marginRight: 8, display: 'inline-flex', alignItems: 'center' }}>
                {udr.role?.name}{udr.department ? ` (${udr.department.name})` : ''}
                {udr.role && (
                  <Switch
                    checked={defaultRoleId === udr.role.id && defaultRoleType === 'userDepartmentRole'}
                    onCheckedChange={checked => {
                      if (checked) handleSetDefaultRole(user, udr.role.id, 'userDepartmentRole');
                    }}
                    disabled={defaultRoleId === udr.role.id && defaultRoleType === 'userDepartmentRole'}
                    className="ml-2"
                    aria-label={defaultRoleId === udr.role.id && defaultRoleType === 'userDepartmentRole' ? 'Current Default Role' : 'Make this the Default Role'}
                  />
                )}
                {idx < departmentRoles.length - 1 ? ', ' : ''}
              </span>
            ))}
            {(institutionRoles.length === 0 && departmentRoles.length === 0) && '—'}
          </>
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
      onClick: (dept: any) => openModal('department', 'edit', dept),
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
      onClick: (role: any) => openModal('role', 'edit', role),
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
      onClick: (user: any) => openModal('user', 'edit', user),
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
  if (loading && !institution) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex items-center space-x-2">
          <RefreshCw className="h-6 w-6 animate-spin text-blue-500" />
          <span className="text-gray-600">Loading institution data...</span>
        </div>
      </div>
    );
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

  // Remove QuickActions and replace feature highlights with actionable cards
  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      <InstitutionHeader
        institution={institution}
        onRefresh={refreshData}
        loading={loading}
      />

      {/* Analytics Cards */}
      <AnalyticsCards analytics={analytics} />

      {/* Actionable Feature Highlights */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <FeatureCard
          icon={<Building2 className="h-5 w-5 text-white" />}
          iconBg="#00A79D"
          title="Department Management"
          description="Create and manage departments, assign heads, and track structure."
          primaryActionLabel="Add Department"
          onPrimaryAction={() => openModal('department', 'create')}
          secondaryActions={[
            { label: 'View All', onClick: () => setActiveTab('departments') }
          ]}
        />
        <FeatureCard
          icon={<Shield className="h-5 w-5 text-white" />}
          iconBg="#EF8201"
          title="Role & Permissions"
          description="Define custom roles, assign permissions, and manage access."
          primaryActionLabel="Add Role"
          onPrimaryAction={() => openModal('role', 'create')}
          secondaryActions={[
            { label: 'View All', onClick: () => setActiveTab('roles') }
          ]}
        />
        <FeatureCard
          icon={<Users className="h-5 w-5 text-white" />}
          iconBg="#00A79D"
          title="User Management"
          description="Add, edit, and manage users with role assignments."
          primaryActionLabel="Add User"
          onPrimaryAction={() => openModal('user', 'create')}
          secondaryActions={[
            { label: 'View All', onClick: () => setActiveTab('users') }
          ]}
        />
      </div>

      {/* Main Content Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="departments">Departments</TabsTrigger>
          <TabsTrigger value="roles">Roles</TabsTrigger>
          <TabsTrigger value="users">Users</TabsTrigger>
          <TabsTrigger value="permissions">Permissions</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <OverviewTab users={users} institution={institution} />
        </TabsContent>

        <TabsContent value="departments">
          <DepartmentsTab
            departments={departments}
            columns={departmentColumns}
            actions={departmentActions}
            onRefresh={refreshData}
            loading={loading}
            error={error}
          />
        </TabsContent>

        <TabsContent value="roles">
          <RolesTab
            roles={roles}
            columns={roleColumns}
            actions={roleActions}
            onRefresh={refreshData}
            loading={loading}
            error={error}
            active={activeTab === 'roles'}
          />
        </TabsContent>

        <TabsContent value="users">
          <UsersTab
            users={users}
            columns={userColumns}
            actions={userActions}
            onRefresh={refreshData}
            loading={loading}
            error={error}
          />
        </TabsContent>

        <TabsContent value="permissions">
          <PermissionMatrix active={activeTab === 'permissions'} />
        </TabsContent>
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
          roles={roles}
          departments={departments}
        />
      )}
      
      {modalState.isOpen && modalState.type === 'role' && (
        <RoleFormModal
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
      />
    </div>
  );
} 