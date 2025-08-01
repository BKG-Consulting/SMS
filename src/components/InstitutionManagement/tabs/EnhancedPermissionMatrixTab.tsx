import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { Shield, Eye, Edit, Plus, Save, RotateCcw, Search, Filter, User, Users, Crown } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { useOptimizedInstitutionStore } from '@/store/optimizedInstitutionStore';
import { motion, AnimatePresence } from 'framer-motion';

interface EnhancedPermissionMatrixTabProps {
  active?: boolean;
  onAddRole?: () => void;
  onEditRole?: (role: any) => void;
}

interface PermissionGroup {
  category: string;
  permissions: string[];
  description?: string;
}

interface UserPermission {
  id: string;
  userId: string;
  permissionId: string;
  allowed: boolean;
  grantedBy?: string;
  grantedAt: string;
  expiresAt?: string;
  reason?: string;
  permission: {
    id: string;
    module: string;
    action: string;
  };
  grantedByUser?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
}

const PERMISSION_GROUPS: PermissionGroup[] = [
  {
    category: 'User Management',
    description: 'Manage users, profiles, and authentication',
    permissions: [
      'users.create',
      'users.read',
      'users.update',
      'users.delete',
      'users.bulk_actions',
      'users.export',
      'profiles.read',
      'profiles.update',
    ],
  },
  {
    category: 'Role & Permission Management',
    description: 'Manage roles, permissions, and access control',
    permissions: [
      'roles.create',
      'roles.read',
      'roles.update',
      'roles.delete',
      'permissions.manage',
      'access_control.manage',
    ],
  },
  {
    category: 'Department Management',
    description: 'Manage departments and organizational structure',
    permissions: [
      'departments.create',
      'departments.read',
      'departments.update',
      'departments.delete',
      'departments.assign_hod',
      'departments.manage_members',
    ],
  },
  {
    category: 'Document Management',
    description: 'Manage documents, versions, and access',
    permissions: [
      'documents.create',
      'documents.read',
      'documents.update',
      'documents.delete',
      'documents.approve',
      'documents.download',
      'documents.bulk_actions',
    ],
  },
  {
    category: 'Audit & Compliance',
    description: 'Access audit logs and compliance features',
    permissions: [
      'audit.read',
      'audit.export',
      'compliance.manage',
      'reports.generate',
      'reports.view',
    ],
  },
  {
    category: 'System Administration',
    description: 'System-level administration and configuration',
    permissions: [
      'system.configure',
      'system.backup',
      'system.restore',
      'tenants.manage',
      'analytics.view',
      'settings.manage',
    ],
  },
];

export function EnhancedPermissionMatrixTab({ 
  active, 
  onAddRole, 
  onEditRole 
}: EnhancedPermissionMatrixTabProps) {
  const {
    // Data selectors
    selectors: { 
      getAllRoles, 
      getAllRolePermissions,
      getAllPermissions,
      isLoading,
      hasError 
    },
    // Actions
    actions: { 
      fetchRoles, 
      fetchRolePermissions,
      fetchPermissions,
      updateRolePermissions,
      toggleRolePermission,
      loadPermissionMatrix
    },
    error,
  } = useOptimizedInstitutionStore();
  
  // Local state
  const [originalMatrix, setOriginalMatrix] = useState<Record<string, string[]>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [hasChanges, setHasChanges] = useState(false);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('roles');
  const [users, setUsers] = useState<any[]>([]);
  const [userPermissions, setUserPermissions] = useState<UserPermission[]>([]);
  const [selectedUser, setSelectedUser] = useState<string>('');
  const [permissionDialogOpen, setPermissionDialogOpen] = useState(false);
  const [selectedPermission, setSelectedPermission] = useState<any>(null);
  const [permissionReason, setPermissionReason] = useState('');
  const [permissionExpiresAt, setPermissionExpiresAt] = useState('');
  const [permissionAction, setPermissionAction] = useState<'grant' | 'revoke'>('grant');
  
  // Memoized data from store
  const roles = useMemo(() => {
    try {
      const rolesData = getAllRoles() || [];
      return rolesData;
    } catch (error) {
      console.error('Error getting roles:', error);
      return [];
    }
  }, [getAllRoles]);
  
  const rolePermissions = useMemo(() => {
    try {
      const permissionsData = getAllRolePermissions() || {};
      return permissionsData;
    } catch (error) {
      console.error('Error getting role permissions:', error);
      return {};
    }
  }, [getAllRolePermissions]);
  
  const permissions = useMemo(() => {
    try {
      const perms = getAllPermissions() || {};
      return perms;
    } catch (error) {
      console.error('Error getting permissions:', error);
      return {};
    }
  }, [getAllPermissions]);
  
  // Fetch data when tab becomes active
  useEffect(() => {
    if (active) {
      loadPermissionMatrix().catch(error => {
        console.error('Failed to load permission matrix:', error);
      });
      fetchUsers();
      fetchUserPermissions();
    }
  }, [active, loadPermissionMatrix]);

  // Fetch users for user-specific permissions
  const fetchUsers = async () => {
    try {
      const response = await fetch('/api/users', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setUsers(data.users || []);
      }
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  };

  // Fetch user-specific permissions
  const fetchUserPermissions = async () => {
    try {
      const response = await fetch('/api/user-permissions/tenant', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        const allUserPermissions: UserPermission[] = [];
        data.users?.forEach((user: any) => {
          user.userPermissions?.forEach((up: UserPermission) => {
            allUserPermissions.push(up);
          });
        });
        setUserPermissions(allUserPermissions);
      }
    } catch (error) {
      console.error('Error fetching user permissions:', error);
    }
  };

  // Permission string to ID mapping
  const permissionStringToId = useMemo(() => {
    const mapping: Record<string, string> = {};
    let permissionArray: any[] = [];
    
    if (Array.isArray(permissions)) {
      permissionArray = permissions;
    } else if (typeof permissions === 'object' && permissions !== null) {
      permissionArray = Object.values(permissions);
    }
    
    permissionArray.forEach((permission: any) => {
      if (permission.id && permission.module && permission.action) {
        const permissionString = `${permission.module}:${permission.action}`;
        mapping[permissionString] = permission.id;
      }
    });
    
    return mapping;
  }, [permissions]);

  // Create permission groups from actual database permissions
  const permissionGroups = useMemo(() => {
    let permissionArray: any[] = [];
    
    if (Array.isArray(permissions)) {
      permissionArray = permissions;
    } else if (typeof permissions === 'object' && permissions !== null) {
      permissionArray = Object.values(permissions);
    }
    
    if (permissionArray.length === 0) return [];
    
    // Group permissions by module
    const moduleGroups: Record<string, any[]> = {};
    permissionArray.forEach((permission: any) => {
      const module = permission.module || 'other';
      if (!moduleGroups[module]) {
        moduleGroups[module] = [];
      }
      moduleGroups[module].push(permission);
    });
    
    // Convert to PermissionGroup format
    return Object.entries(moduleGroups).map(([module, perms]) => ({
      category: module.charAt(0).toUpperCase() + module.slice(1) + ' Management',
      description: `Manage ${module} related operations`,
      permissions: perms.map((p: any) => `${p.module}:${p.action}`)
    }));
  }, [permissions]);
  
  // Get all unique permissions from database
  const allPermissions = useMemo(() => {
    let permissionArray: any[] = [];
    
    if (Array.isArray(permissions)) {
      permissionArray = permissions;
    } else if (typeof permissions === 'object' && permissions !== null) {
      permissionArray = Object.values(permissions);
    }
    
    return permissionArray.map((p: any) => `${p.module}:${p.action}`);
  }, [permissions]);
  
  // Filter roles based on search
  const filteredRoles = useMemo(() => {
    if (!searchQuery) return roles;
    return roles.filter(role => 
      role.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      role.description?.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [roles, searchQuery]);

  // Filter users based on search
  const filteredUsers = useMemo(() => {
    if (!searchQuery) return users;
    return users.filter(user => 
      user.firstName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.lastName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.email?.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [users, searchQuery]);
  
  // Filter permission groups based on category
  const filteredGroups = useMemo(() => {
    if (!selectedCategory) return permissionGroups;
    return permissionGroups.filter(group => group.category === selectedCategory);
  }, [selectedCategory, permissionGroups]);
  
  // Check if role has permission
  const hasRolePermission = useCallback((roleId: string, permission: string) => {
    const permissionId = permissionStringToId[permission];
    if (!permissionId) return false;
    
    const currentRolePermissions = getAllRolePermissions();
    const rolePermissions = currentRolePermissions[roleId] || [];
    
    return rolePermissions.includes(permissionId);
  }, [permissionStringToId, getAllRolePermissions]);

  // Check if user has specific permission
  const hasUserPermission = useCallback((userId: string, permission: string) => {
    const permissionId = permissionStringToId[permission];
    if (!permissionId) return false;
    
    const userPerm = userPermissions.find(up => 
      up.userId === userId && 
      up.permissionId === permissionId
    );
    
    return userPerm?.allowed || false;
  }, [userPermissions, permissionStringToId]);

  // Get effective permission (user-specific overrides role-based)
  const getEffectivePermission = useCallback((userId: string, roleId: string, permission: string) => {
    // Check user-specific permission first
    const userPerm = hasUserPermission(userId, permission);
    if (userPerm !== null) return userPerm;
    
    // Fall back to role-based permission
    return hasRolePermission(roleId, permission);
  }, [hasUserPermission, hasRolePermission]);
  
  // Toggle role permission
  const toggleRolePermission = useCallback(async (roleId: string, permission: string) => {
    try {
      const permissionId = permissionStringToId[permission];
      if (!permissionId) {
        throw new Error(`Permission ID not found for: ${permission}`);
      }
      
      const currentRolePermissions = getAllRolePermissions();
      const hasPermissionNow = currentRolePermissions[roleId]?.includes(permissionId) || false;
      const newState = !hasPermissionNow;
      
      await toggleRolePermission(roleId, permissionId, newState);
      setHasChanges(true);
      
    } catch (error) {
      console.error('Failed to toggle role permission:', error);
    }
  }, [getAllRolePermissions, toggleRolePermission, permissionStringToId]);

  // Grant/revoke user permission
  const handleUserPermission = async () => {
    if (!selectedUser || !selectedPermission) return;

    try {
      const permissionId = permissionStringToId[selectedPermission];
      if (!permissionId) {
        throw new Error(`Permission ID not found for: ${selectedPermission}`);
      }

      const endpoint = permissionAction === 'grant' ? '/api/user-permissions/grant' : '/api/user-permissions/revoke';
      const body = {
        userId: selectedUser,
        permissionId,
        reason: permissionReason,
        ...(permissionExpiresAt && { expiresAt: permissionExpiresAt })
      };

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        },
        body: JSON.stringify(body)
      });

      if (response.ok) {
        setPermissionDialogOpen(false);
        setPermissionReason('');
        setPermissionExpiresAt('');
        fetchUserPermissions(); // Refresh user permissions
      } else {
        throw new Error('Failed to update user permission');
      }
    } catch (error) {
      console.error('Error updating user permission:', error);
    }
  };

  // Open permission dialog
  const openPermissionDialog = (userId: string, permission: string, action: 'grant' | 'revoke') => {
    setSelectedUser(userId);
    setSelectedPermission(permission);
    setPermissionAction(action);
    setPermissionDialogOpen(true);
  };

  // Save changes
  const handleSave = useCallback(async () => {
    setSaving(true);
    try {
      setOriginalMatrix(JSON.parse(JSON.stringify(rolePermissions)));
      setHasChanges(false);
    } catch (error) {
      console.error('Failed to finalize permission changes:', error);
    } finally {
      setSaving(false);
    }
  }, [rolePermissions]);
  
  // Reset changes
  const handleReset = useCallback(() => {
    setOriginalMatrix(JSON.parse(JSON.stringify(rolePermissions)));
    setHasChanges(false);
  }, [rolePermissions]);
  
  // Get role permission count
  const getRolePermissionCount = useCallback((roleId: string) => {
    return rolePermissions[roleId]?.length || 0;
  }, [rolePermissions]);
  
  // Get user permission count
  const getUserPermissionCount = useCallback((userId: string) => {
    return userPermissions.filter(up => up.userId === userId).length;
  }, [userPermissions]);
  
  // Get category permission count for role
  const getCategoryPermissionCount = useCallback((roleId: string, categoryPermissions: string[]) => {
    const currentRolePermissions = rolePermissions[roleId] || [];
    return categoryPermissions.filter(permission => {
      const permissionId = permissionStringToId[permission];
      return permissionId ? currentRolePermissions.includes(permissionId) : false;
    }).length;
  }, [rolePermissions, permissionStringToId]);

  if (isLoading('roles')) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading permission matrix...</p>
        </div>
      </div>
    );
  }
  
  if (roles.length === 0) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center text-gray-600">
            <p>No roles found. Please ensure roles are loaded.</p>
            <Button 
              onClick={() => fetchRoles({ force: true })} 
              variant="outline" 
              className="mt-4"
            >
              Load Roles
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }
  
  return (
    <div className="space-y-6">
      {/* Header with controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 flex items-center">
            <Shield className="mr-2 h-6 w-6" />
            Enhanced Permission Matrix
          </h2>
          <p className="text-gray-600 mt-1">
            Manage role permissions and user-specific overrides
          </p>
        </div>
        
        <div className="flex items-center space-x-2">
          <AnimatePresence>
            {hasChanges && (
              <motion.div 
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="flex items-center space-x-2"
              >
                <Button
                  onClick={handleReset}
                  variant="outline"
                  size="sm"
                  disabled={saving}
                >
                  <RotateCcw className="h-4 w-4 mr-1" />
                  Reset
                </Button>
                <Button
                  onClick={handleSave}
                  size="sm"
                  disabled={saving}
                  className="bg-green-600 hover:bg-green-700"
                >
                  <Save className="h-4 w-4 mr-1" />
                  {saving ? 'Saving...' : 'Save Changes'}
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
          
          {onAddRole && (
            <Button onClick={onAddRole}>
              <Plus className="h-4 w-4 mr-2" />
              Add Role
            </Button>
          )}
        </div>
      </div>
      
      {/* Tabs for Role vs User Permissions */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="roles" className="flex items-center gap-2">
            <Crown className="h-4 w-4" />
            Role Permissions
          </TabsTrigger>
          <TabsTrigger value="users" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            User Permissions
          </TabsTrigger>
        </TabsList>

        {/* Role Permissions Tab */}
        <TabsContent value="roles" className="space-y-6">
          {/* Search and filter controls */}
          <Card>
            <CardContent className="p-4">
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      placeholder="Search roles..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
                <div className="sm:w-64">
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">All Categories</option>
                    {permissionGroups.map(group => (
                      <option key={group.category} value={group.category}>
                        {group.category}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </CardContent>
          </Card>
          
          {/* Role Permission Matrix */}
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b bg-gray-50">
                      <th className="sticky left-0 bg-gray-50 px-6 py-4 text-left font-semibold text-gray-900 min-w-[200px]">
                        Permission
                      </th>
                      {filteredRoles.map(role => (
                        <th 
                          key={role.id} 
                          className="px-3 py-4 text-center font-semibold text-gray-900 min-w-[120px] border-l"
                        >
                          <div className="space-y-1">
                            <div className="text-sm">{role.name}</div>
                            <Badge variant="outline" className="text-xs">
                              {getRolePermissionCount(role.id)} perms
                            </Badge>
                            {onEditRole && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => onEditRole(role)}
                                className="h-6 w-6 p-0"
                              >
                                <Edit className="h-3 w-3" />
                              </Button>
                            )}
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredGroups.map(group => (
                      <React.Fragment key={group.category}>
                        {/* Category header */}
                        <tr className="bg-blue-50 border-b">
                          <td className="sticky left-0 bg-blue-50 px-6 py-3 font-semibold text-blue-900">
                            <div className="flex items-center space-x-2">
                              <span>{group.category}</span>
                              {group.description && (
                                <span className="text-xs text-blue-600 font-normal">
                                  ({group.description})
                                </span>
                              )}
                            </div>
                          </td>
                          {filteredRoles.map(role => (
                            <td key={role.id} className="px-3 py-3 text-center border-l">
                              <Badge 
                                variant="outline" 
                                className="text-xs bg-blue-100 text-blue-800"
                              >
                                {getCategoryPermissionCount(role.id, group.permissions)}/{group.permissions.length}
                              </Badge>
                            </td>
                          ))}
                        </tr>
                        
                        {/* Permission rows */}
                        {group.permissions.map(permission => (
                          <tr key={permission} className="border-b hover:bg-gray-50">
                            <td className="sticky left-0 bg-white hover:bg-gray-50 px-6 py-3 border-r">
                              <div className="flex items-center space-x-2">
                                <code className="text-sm text-gray-800 bg-gray-100 px-2 py-1 rounded">
                                  {permission}
                                </code>
                              </div>
                            </td>
                            {filteredRoles.map(role => (
                              <td key={role.id} className="px-3 py-3 text-center border-l">
                                <div className="flex items-center justify-center">
                                  <Checkbox
                                    checked={hasRolePermission(role.id, permission)}
                                    onCheckedChange={() => toggleRolePermission(role.id, permission)}
                                    className="h-4 w-4 data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600"
                                  />
                                </div>
                              </td>
                            ))}
                          </tr>
                        ))}
                      </React.Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* User Permissions Tab */}
        <TabsContent value="users" className="space-y-6">
          {/* Search controls */}
          <Card>
            <CardContent className="p-4">
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      placeholder="Search users..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
                <div className="sm:w-64">
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">All Categories</option>
                    {permissionGroups.map(group => (
                      <option key={group.category} value={group.category}>
                        {group.category}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </CardContent>
          </Card>
          
          {/* User Permission Matrix */}
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b bg-gray-50">
                      <th className="sticky left-0 bg-gray-50 px-6 py-4 text-left font-semibold text-gray-900 min-w-[200px]">
                        Permission
                      </th>
                      {filteredUsers.map(user => (
                        <th 
                          key={user.id} 
                          className="px-3 py-4 text-center font-semibold text-gray-900 min-w-[120px] border-l"
                        >
                          <div className="space-y-1">
                            <div className="text-sm">{user.firstName} {user.lastName}</div>
                            <div className="text-xs text-gray-500">{user.email}</div>
                            <Badge variant="outline" className="text-xs">
                              {getUserPermissionCount(user.id)} overrides
                            </Badge>
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredGroups.map(group => (
                      <React.Fragment key={group.category}>
                        {/* Category header */}
                        <tr className="bg-green-50 border-b">
                          <td className="sticky left-0 bg-green-50 px-6 py-3 font-semibold text-green-900">
                            <div className="flex items-center space-x-2">
                              <span>{group.category}</span>
                              <span className="text-xs text-green-600 font-normal">
                                (User-specific overrides)
                              </span>
                            </div>
                          </td>
                          {filteredUsers.map(user => (
                            <td key={user.id} className="px-3 py-3 text-center border-l">
                              <Badge 
                                variant="outline" 
                                className="text-xs bg-green-100 text-green-800"
                              >
                                {group.permissions.filter(permission => 
                                  hasUserPermission(user.id, permission)
                                ).length}/{group.permissions.length}
                              </Badge>
                            </td>
                          ))}
                        </tr>
                        
                        {/* Permission rows */}
                        {group.permissions.map(permission => (
                          <tr key={permission} className="border-b hover:bg-gray-50">
                            <td className="sticky left-0 bg-white hover:bg-gray-50 px-6 py-3 border-r">
                              <div className="flex items-center space-x-2">
                                <code className="text-sm text-gray-800 bg-gray-100 px-2 py-1 rounded">
                                  {permission}
                                </code>
                              </div>
                            </td>
                            {filteredUsers.map(user => {
                              const hasPermission = hasUserPermission(user.id, permission);
                              return (
                                <td key={user.id} className="px-3 py-3 text-center border-l">
                                  <div className="flex items-center justify-center space-x-1">
                                    <Checkbox
                                      checked={hasPermission}
                                      onCheckedChange={() => {
                                        if (hasPermission) {
                                          openPermissionDialog(user.id, permission, 'revoke');
                                        } else {
                                          openPermissionDialog(user.id, permission, 'grant');
                                        }
                                      }}
                                      className="h-4 w-4 data-[state=checked]:bg-green-600 data-[state=checked]:border-green-600"
                                    />
                                    {hasPermission && (
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => openPermissionDialog(user.id, permission, 'revoke')}
                                        className="h-6 w-6 p-0 text-green-600"
                                      >
                                        <Edit className="h-3 w-3" />
                                      </Button>
                                    )}
                                  </div>
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </React.Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
      
      {/* Summary Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Roles</p>
                <p className="text-2xl font-bold text-gray-900">{roles.length}</p>
              </div>
              <Crown className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Users</p>
                <p className="text-2xl font-bold text-gray-900">{users.length}</p>
              </div>
              <Users className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Permissions</p>
                <p className="text-2xl font-bold text-gray-900">{allPermissions.length}</p>
              </div>
              <Eye className="h-8 w-8 text-purple-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">User Overrides</p>
                <p className="text-2xl font-bold text-gray-900">{userPermissions.length}</p>
              </div>
              <Shield className="h-8 w-8 text-orange-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Permission Dialog */}
      <Dialog open={permissionDialogOpen} onOpenChange={setPermissionDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {permissionAction === 'grant' ? 'Grant Permission' : 'Revoke Permission'}
            </DialogTitle>
            <DialogDescription>
              {permissionAction === 'grant' 
                ? 'Grant this permission to the user (overrides role-based permissions)'
                : 'Revoke this permission from the user (reverts to role-based permissions)'
              }
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Permission</label>
              <p className="text-sm text-gray-600 bg-gray-100 p-2 rounded">
                {selectedPermission}
              </p>
            </div>
            
            <div>
              <label className="text-sm font-medium">User</label>
              <p className="text-sm text-gray-600 bg-gray-100 p-2 rounded">
                {users.find(u => u.id === selectedUser)?.firstName} {users.find(u => u.id === selectedUser)?.lastName}
              </p>
            </div>
            
            <div>
              <label className="text-sm font-medium">Reason</label>
              <Textarea
                value={permissionReason}
                onChange={(e) => setPermissionReason(e.target.value)}
                placeholder="Why are you granting/revoking this permission?"
                rows={3}
              />
            </div>
            
            <div>
              <label className="text-sm font-medium">Expires At (Optional)</label>
              <Input
                type="datetime-local"
                value={permissionExpiresAt}
                onChange={(e) => setPermissionExpiresAt(e.target.value)}
                placeholder="Leave empty for permanent permission"
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setPermissionDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleUserPermission}
              className={permissionAction === 'grant' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}
            >
              {permissionAction === 'grant' ? 'Grant Permission' : 'Revoke Permission'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default EnhancedPermissionMatrixTab; 