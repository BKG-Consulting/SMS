'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { 
  Building, 
  Shield, 
  Users, 
  BarChart3, 
  Plus, 
  Settings,
  Crown,
  Briefcase,
  Home,
  TrendingUp
} from 'lucide-react';
import { UserFormModal, useUserManagement } from '@/domains/user-management';
import { UserTable } from '@/domains/user-management/components/UserTable/UserTable';
import { DepartmentFormModal, useDepartmentManagement } from '@/domains/department-management';
import { DepartmentTable } from '@/domains/department-management/components/DepartmentTable/DepartmentTable';
import { useRoleManagement } from '@/domains/role-management/hooks/useRoleManagement';
import { RoleFormModal } from '@/domains/role-management/components/RoleForm/RoleFormModal';
import { toast } from 'react-hot-toast';

import { RoleTable } from '@/domains/role-management/components/RoleTable/RoleTable';
import { User } from '@/domains/user-management/types/user.types';
import { Role, CreateRoleData } from '@/domains/role-management/types/role.types';
import { Department } from '@/domains/department-management/types/department.types';

interface DashboardStats {
  departments: number;
  roles: number;
  users: number;
  activeUsers: number;
}

export default function InstitutionManagementDashboard() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('overview');
  const [showUserModal, setShowUserModal] = useState(false);
  const [showViewUserModal, setShowViewUserModal] = useState(false);
  const [showManageRolesModal, setShowManageRolesModal] = useState(false);
  const [showDepartmentModal, setShowDepartmentModal] = useState(false);
  const [showCreateRoleModal, setShowCreateRoleModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [selectedDepartment, setSelectedDepartment] = useState<Department | null>(null);
  
  // User management hook
  const userManagement = useUserManagement();
  
  // Role management hook
  const roleManagement = useRoleManagement();
  
  // Department management hook
  const departmentManagement = useDepartmentManagement();
  
  // Real stats from data
  const stats: DashboardStats = {
    departments: departmentManagement.departments.length,
    roles: roleManagement.roles.length,
    users: userManagement.users.length,
    activeUsers: userManagement.users.filter(user => user.verified).length
  };

  const handleTabChange = (value: string) => {
    setActiveTab(value);
    // Update URL without page reload
    window.history.pushState({}, '', `/manage-institutions?tab=${value}`);
  };

  // User action handlers
  const handleViewUser = (user: User) => {
    setSelectedUser(user);
    setShowViewUserModal(true);
  };

  const handleEditUser = (user: User) => {
    setSelectedUser(user);
    setShowUserModal(true);
  };

  const handleCreateUser = () => {
    setSelectedUser(null);
    // Refresh departments and roles before opening modal to ensure we have latest data
    departmentManagement.refreshDepartments();
    roleManagement.fetchRoles();
    setShowUserModal(true);
  };

  const handleManageRoles = (user: User) => {
    setSelectedUser(user);
    setShowManageRolesModal(true);
  };

  const handleDeleteUser = async (userId: string) => {
    if (confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
      await userManagement.deleteUser(userId);
    }
  };

  const handleCloseModals = () => {
    setShowUserModal(false);
    setShowViewUserModal(false);
    setShowManageRolesModal(false);
    setShowDepartmentModal(false);
    setShowCreateRoleModal(false);
    setSelectedUser(null);
    setSelectedDepartment(null);
  };

  const handleUserSubmit = async (userData: any) => {
    try {
      console.log('handleUserSubmit called with:', userData);
      
      if (selectedUser) {
        // Use comprehensive update for existing users
        // The userData from UserFormModal contains { userId, basicInfo, roleUpdates, departmentUpdates }
        const { userId, ...updateData } = userData;
        await userManagement.updateUserComprehensive(selectedUser.id, updateData);
      } else {
        // For new users, userData contains the basic user info
        await userManagement.createUser(userData);
      }
      
      // Close modal and refresh data
      handleCloseModals();
      
      // Refresh both users and departments to ensure state is synchronized
      setTimeout(() => {
        userManagement.fetchUsers();
        departmentManagement.refreshDepartments();
      }, 500);
    } catch (error) {
      // Error is already handled in the hook, just don't close modal
      console.error('User operation failed:', error);
    }
  };

  // Department action handlers
  const handleCreateDepartment = () => {
    setSelectedDepartment(null);
    setShowDepartmentModal(true);
  };

  const handleEditDepartment = (department: Department) => {
    setSelectedDepartment(department);
    setShowDepartmentModal(true);
  };

  const handleDeleteDepartment = async (departmentId: string) => {
    if (confirm('Are you sure you want to delete this department? This action cannot be undone.')) {
      await departmentManagement.deleteDepartment(departmentId);
    }
  };

  const handleDepartmentSubmit = async (departmentData: any) => {
    try {
      if (selectedDepartment) {
        await departmentManagement.updateDepartment(selectedDepartment.id, departmentData);
      } else {
        await departmentManagement.createDepartment(departmentData);
      }
      // Modal will close automatically after success
      
      // Refresh both departments and users to ensure state is synchronized
      setTimeout(() => {
        departmentManagement.refreshDepartments();
        userManagement.fetchUsers();
      }, 500);
    } catch (error) {
      // Error is already handled in the hook, just don't close modal
      console.error('Department operation failed:', error);
    }
  };

  const handleCreateRole = async (roleData: CreateRoleData) => {
    try {
      await roleManagement.createRole(roleData);
      // Modal will close automatically after success
    } catch (error) {
      // Error is already handled in the hook, just don't close modal
      console.error('Role creation failed:', error);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
          <Building className="h-8 w-8 text-blue-600" />
          Institution Management
        </h1>
        <p className="text-gray-600 mt-2">
          Manage your institution's departments, roles, users, and permissions in one centralized location.
        </p>
      </div>

      {/* Debug User Info */}
      

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Departments</CardTitle>
            <Building className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.departments}</div>
            <p className="text-xs text-muted-foreground">
              Active departments
            </p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Roles</CardTitle>
            <Shield className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.roles}</div>
            <p className="text-xs text-muted-foreground">
              Defined roles
            </p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <Users className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.users}</div>
            <p className="text-xs text-muted-foreground">
              Registered users
            </p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Users</CardTitle>
            <TrendingUp className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.activeUsers}</div>
            <p className="text-xs text-muted-foreground">
              Currently active
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Tabs */}
      <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview" className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="departments" className="flex items-center gap-2">
            <Building className="h-4 w-4" />
            Departments
          </TabsTrigger>
          <TabsTrigger value="roles" className="flex items-center gap-2">
            <Shield className="h-4 w-4" />
            Roles & Permissions
          </TabsTrigger>
          <TabsTrigger value="users" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            Users
          </TabsTrigger>
          <TabsTrigger value="settings" className="flex items-center gap-2">
            <Settings className="h-4 w-4" />
            Settings
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Recent Activity */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Recent Activity
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">New user registered</p>
                      <p className="text-xs text-gray-500">John Doe joined IT Department</p>
                    </div>
                    <span className="text-xs text-gray-400">2 min ago</span>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                    <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">Role updated</p>
                      <p className="text-xs text-gray-500">HOD_AUDITOR permissions modified</p>
                    </div>
                    <span className="text-xs text-gray-400">15 min ago</span>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                    <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">Department created</p>
                      <p className="text-xs text-gray-500">Marketing Department added</p>
                    </div>
                    <span className="text-xs text-gray-400">1 hour ago</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Plus className="h-5 w-5" />
                  Quick Actions
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 gap-3">
                  <Button 
                    variant="outline" 
                    className="justify-start h-12"
                    onClick={() => setActiveTab('users')}
                  >
                    <Users className="h-4 w-4 mr-3" />
                    Add New User
                  </Button>
                  <Button 
                    variant="outline" 
                    className="justify-start h-12"
                    onClick={() => setActiveTab('departments')}
                  >
                    <Building className="h-4 w-4 mr-3" />
                    Create Department
                  </Button>
                  <Button 
                    variant="outline" 
                    className="justify-start h-12"
                    onClick={() => setActiveTab('roles')}
                  >
                    <Shield className="h-4 w-4 mr-3" />
                    Manage Roles
                  </Button>
                  <Button 
                    variant="outline" 
                    className="justify-start h-12"
                    onClick={() => setActiveTab('users')}
                  >
                    <Crown className="h-4 w-4 mr-3" />
                    Assign HOD
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Departments Tab */}
        <TabsContent value="departments" className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Departments</h2>
              <p className="text-gray-600">Manage your institution's organizational structure</p>
            </div>
            <Button 
              className="bg-blue-600 hover:bg-blue-700"
              onClick={handleCreateDepartment}
            >
              <Plus className="h-4 w-4 mr-2" />
              Create Department
            </Button>
          </div>
          
          {departmentManagement.loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                <span className="text-gray-600">Loading departments...</span>
              </div>
            </div>
          ) : departmentManagement.departments.length === 0 ? (
            <div className="text-center py-12">
              <Building className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No departments yet</h3>
              <p className="text-gray-600 mb-6">Get started by creating your first department</p>
              <Button
                onClick={handleCreateDepartment}
                className="bg-blue-600 hover:bg-blue-700"
              >
                <Plus className="h-4 w-4 mr-2" />
                Create Your First Department
              </Button>
            </div>
          ) : (
          <DepartmentTable 
              departments={departmentManagement.departments}
              loading={departmentManagement.loading}
              onEditDepartment={handleEditDepartment}
              onDeleteDepartment={handleDeleteDepartment}
              onManageUsers={(departmentId) => {
                // TODO: Navigate to department users management page
                console.log('Manage users for department:', departmentId);
              }}
            />
          )}
        </TabsContent>

        {/* Roles Tab */}
        <TabsContent value="roles" className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Roles & Permissions</h2>
              <p className="text-gray-600">Define and manage access control for your institution</p>
            </div>
            <Button 
              className="bg-blue-600 hover:bg-blue-700"
              onClick={() => setShowCreateRoleModal(true)}
            >
              <Plus className="h-4 w-4 mr-2" />
              Create Role
            </Button>
          </div>
          
          {roleManagement.loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                <span className="text-gray-600">Loading roles...</span>
                </div>
                </div>
          ) : roleManagement.roles.length === 0 ? (
            <div className="text-center py-12">
              <Shield className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No roles yet</h3>
              <p className="text-gray-600 mb-6">Get started by creating your first role</p>
              <Button
                onClick={() => setShowCreateRoleModal(true)}
                className="bg-blue-600 hover:bg-blue-700"
              >
                <Plus className="h-4 w-4 mr-2" />
                Create Your First Role
                  </Button>
                </div>
          ) : (
            <RoleTable
              roles={roleManagement.roles}
              loading={roleManagement.loading}
                  onEdit={(role) => router.push(`/role-management/${role.id}`)}
                  onDelete={roleManagement.deleteRole}
                  onManagePermissions={(roleId) => router.push(`/role-management/${roleId}/permissions`)}
                  onViewUsers={(roleId) => router.push(`/role-management/${roleId}/users`)}
                />
          )}
        </TabsContent>

        {/* Users Tab */}
        <TabsContent value="users" className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Users</h2>
              <p className="text-gray-600">Manage user accounts and role assignments with improved STAFF role auto-assignment</p>
            </div>
            <Button 
              className="bg-blue-600 hover:bg-blue-700"
              onClick={handleCreateUser}
            >
              <Plus className="h-4 w-4 mr-2" />
              Add User
            </Button>
          </div>
          
          <UserTable
            users={userManagement.users}
            departments={departmentManagement.departments}
            roles={roleManagement.roles}
            loading={userManagement.loading}
            onEditUser={handleEditUser}
            onDeleteUser={handleDeleteUser}
            onViewUser={handleViewUser}
            onManageRoles={handleManageRoles}
          />
        </TabsContent>

        {/* Settings Tab */}
        <TabsContent value="settings" className="space-y-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Institution Settings</h2>
            <p className="text-gray-600">Configure your institution's preferences and policies</p>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>General Settings</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-500">General institution settings will be configured here</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Security Settings</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-500">Security and access control settings will be configured here</p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* User Form Modal */}
      <UserFormModal
        isOpen={showUserModal}
        onClose={handleCloseModals}
        onSubmit={handleUserSubmit}
        departments={departmentManagement.departments}
        roles={roleManagement.roles}
        loading={userManagement.creating || userManagement.updating}
        user={selectedUser}
      />
      
      {/* Debug info */}
      {showUserModal && (
        <div className="fixed bottom-4 right-4 bg-blue-100 p-4 rounded-lg text-xs">
          <div>Departments: {departmentManagement.departments.length}</div>
          <div>Roles: {roleManagement.roles.length}</div>
          <div>Loading: {departmentManagement.loading ? 'Yes' : 'No'}</div>
        </div>
      )}

      {/* Department Form Modal */}
      <DepartmentFormModal
        isOpen={showDepartmentModal}
        onClose={handleCloseModals}
        onSubmit={handleDepartmentSubmit}
        department={selectedDepartment}
        loading={departmentManagement.creating || departmentManagement.updating}
      />

      {/* Create Role Modal */}
      <RoleFormModal
        isOpen={showCreateRoleModal}
        onClose={handleCloseModals}
        onSubmit={handleCreateRole}
        loading={roleManagement.creating}
      />

      {/* View User Modal */}
      {selectedUser && (
        <Dialog open={showViewUserModal} onOpenChange={setShowViewUserModal}>
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                User Details - {selectedUser?.firstName || 'Unknown'} {selectedUser?.lastName || 'User'}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-6">
              {/* User Profile Section */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    Profile Information
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
                      <span className="text-xl font-semibold text-blue-600">
                        {selectedUser?.firstName?.charAt(0) || 'U'}{selectedUser?.lastName?.charAt(0) || 'S'}
                      </span>
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl font-semibold">
                        {selectedUser?.firstName || 'Unknown'} {selectedUser?.lastName || 'User'}
                      </h3>
                      <p className="text-gray-600">{selectedUser?.email || 'No email'}</p>
                      <div className="flex gap-2 mt-2">
                        {selectedUser?.verified && (
                          <Badge variant="outline" className="text-green-600">✓ Verified</Badge>
                        )}
                        {selectedUser?.userDepartmentRoles?.some(udr => 
                          udr.role.name === 'HOD' || udr.role.name === 'HOD_AUDITOR' || udr.role.name === 'HOD AUDITOR'
                        ) && (
                          <Badge variant="destructive">👑 HOD</Badge>
                        )}
                        {selectedUser?.defaultRole && (
                          <Badge variant="default">🎯 Default: {selectedUser?.defaultRole?.name}</Badge>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Departments & Roles Section */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Departments */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Building className="h-4 w-4" />
                      Department Assignments
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {selectedUser?.userDepartmentRoles?.map((udr) => (
                        <div key={udr.department.id} className="flex items-center justify-between p-3 border rounded-lg">
                          <div>
                            <div className="font-medium">{udr.department.name}</div>
                            <div className="text-sm text-gray-500">
                              Role: {udr.role.name}
                              {udr.isPrimaryDepartment && " (Primary)"}
                              {udr.isDefault && " (Default Role)"}
                            </div>
                          </div>
                          <div className="flex gap-1">
                            {udr.isPrimaryDepartment && (
                              <Badge variant="secondary" className="text-xs">Primary</Badge>
                            )}
                            {udr.isDefault && (
                              <Badge variant="default" className="text-xs">Default</Badge>
                            )}
                          </div>
                        </div>
                      )) || (
                        <p className="text-gray-500 text-center py-4">No departments assigned</p>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* System Roles */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Shield className="h-4 w-4" />
                      System Roles
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {selectedUser?.userRoles?.map((ur) => (
                        <div key={ur.role.id} className="flex items-center justify-between p-3 border rounded-lg">
                          <div>
                            <div className="font-medium">{ur.role.name}</div>
                            <div className="text-sm text-gray-500">
                              {ur.role.description || 'System-wide role'}
                            </div>
                          </div>
                          <div className="flex gap-1">
                            {ur.isDefault && (
                              <Badge variant="default" className="text-xs">Default</Badge>
                            )}
                            <Badge variant="outline" className="text-xs">{ur.role.roleScope}</Badge>
                          </div>
                        </div>
                      )) || (
                        <p className="text-gray-500 text-center py-4">No system roles assigned</p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Permissions Section */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Crown className="h-4 w-4" />
                    Effective Permissions ({selectedUser?.effectivePermissions?.length || 0})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {selectedUser?.effectivePermissions && selectedUser.effectivePermissions.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {selectedUser?.effectivePermissions.map((permission) => (
                        <div key={permission.id} className="p-3 border rounded-lg">
                          <div className="font-medium text-sm">{permission.module}</div>
                          <div className="text-xs text-gray-500">{permission.action}</div>
                          {permission.description && (
                            <div className="text-xs text-gray-400 mt-1">{permission.description}</div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-500 text-center py-4">No permissions assigned</p>
                  )}
                </CardContent>
              </Card>

              {/* Account Information */}
              <Card>
                <CardHeader>
                  <CardTitle>Account Information</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-500">Account Created:</span>
                      <p className="font-medium">{new Date(selectedUser?.createdAt || Date.now()).toLocaleDateString()}</p>
                    </div>
                    <div>
                      <span className="text-gray-500">Last Updated:</span>
                      <p className="font-medium">{new Date(selectedUser?.updatedAt || Date.now()).toLocaleDateString()}</p>
                    </div>
                    <div>
                      <span className="text-gray-500">Total Roles:</span>
                      <p className="font-medium">
                        {(selectedUser?.userRoles?.length || 0) + (selectedUser?.userDepartmentRoles?.length || 0)}
                      </p>
                    </div>
                    <div>
                      <span className="text-gray-500">Departments:</span>
                      <p className="font-medium">{selectedUser?.userDepartmentRoles?.length || 0}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Manage Roles Modal */}
      {selectedUser && (
        <Dialog open={showManageRolesModal} onOpenChange={setShowManageRolesModal}>
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Manage Roles for {selectedUser?.firstName || 'Unknown'} {selectedUser?.lastName || 'User'}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-6">
              {/* Default Role Section */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Crown className="h-4 w-4" />
                    Default Role (Login Routing)
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <p className="text-sm text-gray-600">
                      The default role determines where the user will be routed after login. 
                      Only one role can be set as default.
                    </p>
                    
                    {/* Current Default Role */}
                    <div className="p-4 border rounded-lg bg-blue-50">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium">Current Default Role:</div>
                          <div className="text-sm text-gray-600">
                            {selectedUser.defaultRole ? (
                              <>
                                <Badge variant="default" className="mr-2">{selectedUser.defaultRole.name}</Badge>
                                {selectedUser.defaultRole.description}
                              </>
                            ) : (
                              <span className="text-red-500">No default role set</span>
                            )}
                          </div>
                        </div>
                        {selectedUser.defaultRole && (
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => {
                              // TODO: Implement change default role
                              console.log('Change default role');
                            }}
                          >
                            Change Default
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Current Roles Section */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* System Roles */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Shield className="h-4 w-4" />
                      System Roles ({selectedUser?.userRoles?.length || 0})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {selectedUser?.userRoles?.map((ur) => (
                        <div key={ur.role.id} className="flex items-center justify-between p-3 border rounded-lg">
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-medium">{ur.role.name}</span>
                              {ur.isDefault && (
                                <Badge variant="default" className="text-xs">Default</Badge>
                              )}
                            </div>
                            <div className="text-sm text-gray-500 mt-1">
                              {ur.role.description || 'System-wide role'}
                            </div>
                          </div>
                          <div className="flex gap-2">
                            {!ur.isDefault && (
                              <Button 
                                size="sm" 
                                variant="outline"
                                onClick={() => {
                                  // TODO: Implement set as default
                                  console.log('Set as default:', ur.role.id);
                                }}
                              >
                                Set Default
                              </Button>
                            )}
                            <Button 
                              size="sm" 
                              variant="outline" 
                              className="text-red-600 hover:text-red-700"
                              onClick={() => {
                                // TODO: Implement remove role
                                console.log('Remove system role:', ur.role.id);
                              }}
                            >
                              Remove
                            </Button>
                          </div>
                        </div>
                      )) || (
                        <p className="text-gray-500 text-center py-4">No system roles assigned</p>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Department Roles */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Building className="h-4 w-4" />
                      Department Roles ({selectedUser?.userDepartmentRoles?.length || 0})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {selectedUser?.userDepartmentRoles?.map((udr) => (
                        <div key={udr.role.id} className="flex items-center justify-between p-3 border rounded-lg">
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-medium">{udr.role.name}</span>
                              {udr.isDefault && (
                                <Badge variant="default" className="text-xs">Default</Badge>
                              )}
                              {udr.isPrimaryDepartment && (
                                <Badge variant="secondary" className="text-xs">Primary Dept</Badge>
                              )}
                            </div>
                            <div className="text-sm text-gray-500 mt-1">
                              Department: {udr.department.name}
                            </div>
                          </div>
                          <div className="flex gap-2">
                            {!udr.isDefault && (
                              <Button 
                                size="sm" 
                                variant="outline"
                                onClick={() => {
                                  // TODO: Implement set as default
                                  console.log('Set as default:', udr.role.id);
                                }}
                              >
                                Set Default
                              </Button>
                            )}
                            <Button 
                              size="sm" 
                              variant="outline" 
                              className="text-red-600 hover:text-red-700"
                              onClick={() => {
                                // TODO: Implement remove role
                                console.log('Remove department role:', udr.role.id);
                              }}
                            >
                              Remove
                            </Button>
                          </div>
                        </div>
                      )) || (
                        <p className="text-gray-500 text-center py-4">No department roles assigned</p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Available Roles Section */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Plus className="h-4 w-4" />
                    Available Roles to Assign
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {roleManagement.roles
                      .filter(role => {
                        // Filter out roles already assigned
                        const hasSystemRole = selectedUser?.userRoles?.some(ur => ur.role.id === role.id);
                        const hasDeptRole = selectedUser?.userDepartmentRoles?.some(udr => udr.role.id === role.id);
                        return !hasSystemRole && !hasDeptRole;
                      })
                      .map((role) => (
                        <div key={role.id} className="flex items-center justify-between p-3 border rounded-lg">
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-medium">{role.name}</span>
                              <Badge variant="outline" className="text-xs">{role.roleScope}</Badge>
                            </div>
                            <div className="text-sm text-gray-500 mt-1">
                              {role.description || `${role.roleScope} role`}
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => {
                                // TODO: Implement assign role
                                console.log('Assign role:', role.id);
                              }}
                            >
                              Assign
                            </Button>
                            {role.roleScope === 'department' && (
                              <Button 
                                size="sm" 
                                variant="outline"
                                onClick={() => {
                                  // TODO: Implement assign to department
                                  console.log('Assign to department:', role.id);
                                }}
                              >
                                Assign to Dept
                              </Button>
                            )}
                          </div>
                        </div>
                      ))}
                    {roleManagement.roles.filter(role => {
                      const hasSystemRole = selectedUser?.userRoles?.some(ur => ur.role.id === role.id);
                      const hasDeptRole = selectedUser?.userDepartmentRoles?.some(udr => udr.role.id === role.id);
                      return !hasSystemRole && !hasDeptRole;
                    }).length === 0 && (
                      <p className="text-gray-500 text-center py-4">All available roles are already assigned</p>
                    )}
                  </div>
                </CardContent>
              </Card>

              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={handleCloseModals}>
                  Close
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
} 