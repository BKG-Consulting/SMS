import React from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertCircle, RefreshCw, Settings, Trash2, ShieldCheck, Building2, Shield, Users } from 'lucide-react';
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


interface InstitutionDashboardProps {
  tenantId: string;
  className?: string;
}

export function InstitutionDashboard({ tenantId, className = '' }: InstitutionDashboardProps) {
  const {
    // State
    activeTab,
    setActiveTab,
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
    
    // CRUD actions
    deleteUser,
    deleteDepartment,
    deleteRole,
    
    // Quick actions
    quickActions,
  } = useInstitutionDashboard({ tenantId });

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
  ];

  const userColumns = [
    { key: 'firstName', label: 'First Name', sortable: true },
    { key: 'lastName', label: 'Last Name', sortable: true },
    { key: 'email', label: 'Email', sortable: true },
    {
      key: 'department',
      label: 'Department',
      render: (user: any) => user.department?.name || 'Not assigned',
    },
    {
      key: 'roles',
      label: 'Roles',
      render: (user: any) => 
        user.roles?.map((role: any) => role.name).join(', ') || 'No roles',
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
      disabled: (role: any) => role.isSystemRole,
    },
    {
      label: 'Delete',
      icon: Trash2,
      onClick: (role: any) => deleteRole(role.id),
      variant: 'destructive' as const,
      disabled: (role: any) => role.isSystemRole,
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
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="departments">Departments</TabsTrigger>
          <TabsTrigger value="roles">Roles</TabsTrigger>
          <TabsTrigger value="users">Users</TabsTrigger>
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
      </Tabs>

      {/* Form Modals */}
      {modalState.isOpen && modalState.type === 'department' && (
        <DepartmentFormModal
          isOpen={modalState.isOpen}
          onClose={closeModal}
          onSubmit={handleSubmit}
          department={modalState.mode === 'edit' ? modalState.data : undefined}
          hodCandidates={hodCandidates}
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