import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { 
  Users, 
  Building2, 
  Shield, 
  TrendingUp, 
  Activity,
  Plus,
  Settings,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  Clock,
  UserPlus,
  Building,
  ShieldCheck,
  Trash2
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { 
  Institution, 
  User, 
  Department as DepartmentType, 
  Role as RoleType 
} from '@/types/institution';
import { DataTable } from './DataTable';
import { ModernFormModal } from './ModernFormModal';
import { formFieldConfigs } from './ModernFormModal';
import { useInstitutionStore, useInstitutionSelectors } from '@/store/institutionStore';
import { DepartmentFormModal } from './DepartmentFormModal';
import { UserFormModal } from './UserFormModal';
import { RoleFormModal } from './RoleFormModal';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useInstitutionManagement } from '@/hooks/useInstitutionManagement';
import { useAuthStore } from '@/store/authStore';

interface InstitutionDashboardProps {
  tenantId: string;
  className?: string;
}

export function InstitutionDashboard({ tenantId, className = '' }: InstitutionDashboardProps) {
  const [activeTab, setActiveTab] = useState('overview');
  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    type: 'department' | 'role' | 'user' | null;
    mode: 'create' | 'edit';
    data?: any;
  }>({
    isOpen: false,
    type: null,
    mode: 'create',
  });

  // HOD Modal state
  const [hodModal, setHodModal] = useState<{ open: boolean; department: DepartmentType | null }>({ open: false, department: null });
  const [selectedHodId, setSelectedHodId] = useState<string>('');

  // Store selectors - only use basic selectors to avoid infinite loops
  const institution = useInstitutionSelectors.institution();
  const users = useInstitutionSelectors.users();
  const departments = useInstitutionSelectors.departments();
  const roles = useInstitutionSelectors.roles();
  const loading = useInstitutionSelectors.loading();
  const error = useInstitutionSelectors.error();

  // Ensure all users have a 'roles' array mapped from 'userRoles' if needed
  const normalizedUsers = useMemo(() => {
    return users.map(u => {
      if (!u.roles && u.userRoles) {
        return { ...u, roles: u.userRoles.map(ur => ur.role) };
      }
      return u;
    });
  }, [users]);

  // Computed values using useMemo to avoid infinite loops
  const activeUsers = useMemo(() => normalizedUsers.filter(user => user.isActive), [normalizedUsers]);
  const activeDepartments = useMemo(() => departments.filter(dept => dept.isActive), [departments]);
  const activeRoles = useMemo(() => roles.filter(role => role.isActive), [roles]);
  const systemRoles = useMemo(() => roles.filter(role => role.isSystemRole), [roles]);
  const customRoles = useMemo(() => roles.filter(role => !role.isSystemRole), [roles]);

  // HOD candidates: users with HOD role and active
  const hodCandidates = useMemo(() => {
    const hodRole = roles.find(r => r.name.trim().toUpperCase() === 'HOD');
    if (!hodRole) return [];
    return normalizedUsers.filter(u =>
      u.roles && u.roles.some(r => r.id === hodRole.id) && u.isActive
    );
  }, [normalizedUsers, roles]);

  // Store actions
  const {
    fetchInstitutionDetails,
    createDepartment,
    updateDepartment,
    deleteDepartment,
    createRole,
    updateRole,
    deleteRole,
    createUser,
    updateUser,
    deleteUser,
    setLoading,
    setError,
  } = useInstitutionStore();

  // Get token for API calls
  const accessToken = useAuthStore(state => state.accessToken);
  // Use the management hook for HOD action
  const { handleSetDepartmentHOD } = useInstitutionManagement({ tenantId, token: accessToken || undefined });

  // Load data on mount
  useEffect(() => {
    if (tenantId) {
      fetchInstitutionDetails(tenantId);
    }
  }, [tenantId, fetchInstitutionDetails]);

  // Analytics data
  const analytics = useMemo(() => ({
    totalUsers: users.length,
    activeUsers: activeUsers.length,
    totalDepartments: departments.length,
    activeDepartments: activeDepartments.length,
    totalRoles: roles.length,
    activeRoles: activeRoles.length,
    userGrowth: Math.round((activeUsers.length / Math.max(users.length, 1)) * 100),
    departmentUtilization: Math.round((activeDepartments.length / Math.max(departments.length, 1)) * 100),
  }), [users.length, activeUsers.length, departments.length, activeDepartments.length, roles.length, activeRoles.length]);

  // Quick actions
  const quickActions = useMemo(() => [
    {
      label: 'Add Department',
      icon: Building,
      onClick: () => openModal('department', 'create'),
      variant: 'default' as const,
    },
    {
      label: 'Add Role',
      icon: ShieldCheck,
      onClick: () => openModal('role', 'create'),
      variant: 'outline' as const,
    },
    {
      label: 'Add User',
      icon: UserPlus,
      onClick: () => openModal('user', 'create'),
      variant: 'outline' as const,
    },
    {
      label: 'Settings',
      icon: Settings,
      onClick: () => setActiveTab('settings'),
      variant: 'ghost' as const,
    },
  ], []);

  // Modal handlers
  const openModal = (type: 'department' | 'role' | 'user', mode: 'create' | 'edit', data?: any) => {
    setModalState({ isOpen: true, type, mode, data });
  };

  const closeModal = () => {
    setModalState({ isOpen: false, type: null, mode: 'create' });
  };

  const handleSubmit = async (data: any) => {
    setLoading(true);
    try {
      switch (modalState.type) {
        case 'department':
          if (modalState.mode === 'create') {
            await createDepartment(data);
          } else {
            await updateDepartment(modalState.data.id, data);
          }
          break;
        case 'role':
          if (modalState.mode === 'create') {
            await createRole(data);
          } else {
            await updateRole(modalState.data.id, data);
          }
          break;
        case 'user':
          if (modalState.mode === 'create') {
            await createUser(data);
          } else {
            await updateUser(modalState.data.id, data);
          }
          break;
      }
      closeModal();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Table configurations
  const departmentColumns = useMemo(() => [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'code', label: 'Code', sortable: true },
    {
      key: 'hod',
      label: 'Head of Department',
      render: (dept: DepartmentType) => 
        dept.hod ? `${dept.hod.firstName} ${dept.hod.lastName}` : 'Not assigned',
    },
    {
      key: 'isActive',
      label: 'Status',
      render: (dept: DepartmentType) => (
        <Badge variant={dept.isActive ? 'default' : 'secondary'}>
          {dept.isActive ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
  ], []);

  const roleColumns = useMemo(() => [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'description', label: 'Description' },
    {
      key: 'isSystemRole',
      label: 'Type',
      render: (role: RoleType) => (
        <Badge variant={role.isSystemRole ? 'destructive' : 'outline'}>
          {role.isSystemRole ? 'System' : 'Custom'}
        </Badge>
      ),
    },
    {
      key: 'isActive',
      label: 'Status',
      render: (role: RoleType) => (
        <Badge variant={role.isActive ? 'default' : 'secondary'}>
          {role.isActive ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
  ], []);

  const userColumns = useMemo(() => [
    { key: 'firstName', label: 'First Name', sortable: true },
    { key: 'lastName', label: 'Last Name', sortable: true },
    { key: 'email', label: 'Email', sortable: true },
    {
      key: 'department',
      label: 'Department',
      render: (user: User) => user.department?.name || 'Not assigned',
    },
    {
      key: 'roles',
      label: 'Roles',
      render: (user: User) => (
        <div className="flex flex-wrap gap-1">
          {user.roles.slice(0, 2).map((role) => (
            <Badge key={role.id} variant="outline" className="text-xs">
              {role.name}
            </Badge>
          ))}
          {user.roles.length > 2 && (
            <Badge variant="secondary" className="text-xs">
              +{user.roles.length - 2}
            </Badge>
          )}
        </div>
      ),
    },
    {
      key: 'isActive',
      label: 'Status',
      render: (user: User) => (
        <Badge variant={user.isActive ? 'default' : 'secondary'}>
          {user.isActive ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
  ], []);

  // HOD candidates for a department
  const getEligibleHodCandidates = (dept: DepartmentType) => {
    const hodRole = roles.find(r => r.name.trim().toUpperCase() === 'HOD');
    if (!hodRole) return [];
    return normalizedUsers.filter(u =>
      u.roles && u.roles.some(r => r.id === hodRole.id) &&
      u.isActive &&
      u.departmentId === dept.id &&
      (!dept.hod || u.id !== dept.hod.id)
    );
  };

  // Add Make HOD action to department actions
  const departmentActions = [
    {
      label: 'Edit',
      icon: Settings,
      onClick: (dept: DepartmentType) => openModal('department', 'edit', dept),
      variant: 'outline' as const,
    },
    {
      label: 'Delete',
      icon: Trash2,
      onClick: (dept: DepartmentType) => deleteDepartment(dept.id),
      variant: 'destructive' as const,
      disabled: (dept: DepartmentType) => false,
    },
    {
      label: 'Make HOD',
      icon: ShieldCheck,
      onClick: (dept: DepartmentType) => {
        setSelectedHodId('');
        setHodModal({ open: true, department: dept });
      },
      variant: 'default' as const,
      disabled: (dept: DepartmentType) => getEligibleHodCandidates(dept).length === 0,
      hidden: (dept: DepartmentType) => false,
    },
  ];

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
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            {institution?.name || 'Institution Dashboard'}
          </h1>
          <p className="text-gray-600 mt-1">
            Manage your institution's departments, roles, and users
          </p>
        </div>
        
        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchInstitutionDetails(tenantId)}
            disabled={loading}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Analytics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="bg-gradient-to-r from-blue-500 to-blue-600 text-white">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Users</CardTitle>
              <Users className="h-4 w-4" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{analytics.totalUsers}</div>
              <p className="text-xs text-blue-100">
                {analytics.activeUsers} active ({analytics.userGrowth}%)
              </p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="bg-gradient-to-r from-green-500 to-green-600 text-white">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Departments</CardTitle>
              <Building2 className="h-4 w-4" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{analytics.totalDepartments}</div>
              <p className="text-xs text-green-100">
                {analytics.activeDepartments} active ({analytics.departmentUtilization}%)
              </p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Card className="bg-gradient-to-r from-purple-500 to-purple-600 text-white">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Roles</CardTitle>
              <Shield className="h-4 w-4" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{analytics.totalRoles}</div>
              <p className="text-xs text-purple-100">
                {analytics.activeRoles} active
              </p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Card className="bg-gradient-to-r from-orange-500 to-orange-600 text-white">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Growth</CardTitle>
              <TrendingUp className="h-4 w-4" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">+{analytics.userGrowth}%</div>
              <p className="text-xs text-orange-100">
                User growth this month
              </p>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {quickActions.map((action, index) => (
              <motion.div
                key={action.label}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.1 * index }}
              >
                <Button
                  variant={action.variant}
                  className="w-full h-20 flex flex-col items-center justify-center space-y-2"
                  onClick={action.onClick}
                >
                  <action.icon className="h-6 w-6" />
                  <span className="text-sm">{action.label}</span>
                </Button>
              </motion.div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Main Content Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="departments">Departments</TabsTrigger>
          <TabsTrigger value="roles">Roles</TabsTrigger>
          <TabsTrigger value="users">Users</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Recent Activity */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Activity className="h-5 w-5" />
                  <span>Recent Activity</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {users.slice(0, 5).map((user) => (
                    <div key={user.id} className="flex items-center space-x-3">
                      <div className="h-8 w-8 rounded-full bg-gray-200 flex items-center justify-center">
                        <span className="text-sm font-medium">
                          {user.firstName[0]}{user.lastName[0]}
                        </span>
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium">
                          {user.firstName} {user.lastName}
                        </p>
                        <p className="text-xs text-gray-500">
                          Joined {new Date(user.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <Badge variant={user.isActive ? 'default' : 'secondary'}>
                        {user.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Institution Stats */}
            <Card>
              <CardHeader>
                <CardTitle>Institution Statistics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Institution Type</span>
                    <Badge variant="outline">{institution?.type}</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Status</span>
                    <Badge variant={institution?.status === 'ACTIVE' ? 'default' : 'secondary'}>
                      {institution?.status}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Domain</span>
                    <span className="text-sm font-medium">{institution?.domain}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Established</span>
                    <span className="text-sm font-medium">
                      {institution?.establishedYear || 'Not specified'}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="departments">
          <DataTable
            data={departments}
            columns={departmentColumns}
            title="Departments"
            actions={departmentActions}
            onRefresh={() => fetchInstitutionDetails(tenantId)}
            loading={loading}
            error={error}
          />
        </TabsContent>

        <TabsContent value="roles">
          <DataTable
            data={roles}
            columns={roleColumns}
            title="Roles"
            actions={[
              {
                label: 'Edit',
                icon: Settings,
                onClick: (role) => openModal('role', 'edit', role),
                variant: 'outline',
                disabled: (role) => role.isSystemRole,
              },
              {
                label: 'Delete',
                icon: Trash2,
                onClick: (role) => deleteRole(role.id),
                variant: 'destructive',
                disabled: (role) => role.isSystemRole,
              },
            ]}
            onRefresh={() => fetchInstitutionDetails(tenantId)}
            loading={loading}
            error={error}
          />
        </TabsContent>

        <TabsContent value="users">
          <DataTable
            data={users}
            columns={userColumns}
            title="Users"
            actions={[
              {
                label: 'Edit',
                icon: Settings,
                onClick: (user) => openModal('user', 'edit', user),
                variant: 'outline',
              },
              {
                label: 'Delete',
                icon: Trash2,
                onClick: (user) => deleteUser(user.id),
                variant: 'destructive',
              },
            ]}
            onRefresh={() => fetchInstitutionDetails(tenantId)}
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

      {/* Make HOD Modal */}
      <Dialog open={hodModal.open} onOpenChange={open => setHodModal({ open, department: open ? hodModal.department : null })}>
        <DialogContent className="sm:max-w-[400px] bg-white/95 backdrop-blur-md">
          <DialogHeader>
            <DialogTitle>Assign Head of Department</DialogTitle>
          </DialogHeader>
          {hodModal.department && (
            <form
              onSubmit={async e => {
                e.preventDefault();
                if (!selectedHodId || !hodModal.department) return;
                await handleSetDepartmentHOD(hodModal.department.id, selectedHodId);
                setHodModal({ open: false, department: null });
              }}
              className="space-y-4"
            >
              <Select
                value={selectedHodId}
                onValueChange={setSelectedHodId}
              >
                <SelectTrigger className="border-gray-300 focus:ring-cyan-500">
                  <SelectValue placeholder="Select HOD" />
                </SelectTrigger>
                <SelectContent>
                  {hodModal.department && getEligibleHodCandidates(hodModal.department).map(user => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.firstName} {user.lastName} ({user.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setHodModal({ open: false, department: null })}>
                  Cancel
                </Button>
                <Button type="submit" disabled={!selectedHodId}>
                  Assign as HOD
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
} 