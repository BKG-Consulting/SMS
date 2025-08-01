import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { Shield, Edit, Save, RotateCcw, Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useOptimizedInstitutionStore } from '@/store/optimizedInstitutionStore';
import { hasRolePermission } from '@/utils/permissionUtils';
import { motion, AnimatePresence } from 'framer-motion';

interface OptimizedPermissionMatrixTabProps {
  active?: boolean;
  onAddRole?: () => void;
  onEditRole?: (role: any) => void;
}

interface PermissionGroup {
  category: string;
  permissions: string[];
  description?: string;
}

const PERMISSION_GROUPS: PermissionGroup[] = [
  {
    category: 'User Management',
    description: 'Manage users, profiles, and authentication',
    permissions: [
      'user:create',
      'user:read',
      'user:update',
      'user:delete',
      'user:approve',
      'user:assign',
      'user:submit',
      'user:review',
      'user:publish',
      'user:export',
      'user:archive',
      'user:hod-approve',
      'user:notify',
    ],
  },
  {
    category: 'Role & Permission Management',
    description: 'Manage roles, permissions, and access control',
    permissions: [
      'role:create',
      'role:read',
      'role:update',
      'role:delete',
      'role:approve',
      'role:assign',
      'role:submit',
      'role:review',
      'role:publish',
    ],
  },
  {
    category: 'Department Management',
    description: 'Manage departments and organizational structure',
    permissions: [
      'department:create',
      'department:read',
      'department:update',
      'department:delete',
      'department:approve',
      'department:assign',
      'department:submit',
      'department:review',
      'department:publish',
      'department:export',
    ],
  },
  {
    category: 'Document Management',
    description: 'Manage documents, versions, and access',
    permissions: [
      'document:create',
      'document:read',
      'document:update',
      'document:delete',
      'document:approve',
      'document:assign',
      'document:submit',
      'document:review',
      'document:publish',
      'document:export',
      'document:archive',
      'document:hod-approve',
    ],
  },
  {
    category: 'Audit Management',
    description: 'Manage audit programs and audits',
    permissions: [
      'audit:create',
      'audit:read',
      'audit:update',
      'audit:delete',
      'audit:approve',
      'audit:assign',
      'audit:submit',
      'audit:review',
      'audit:publish',
      'audit:export',
      'audit:notify',
    ],
  },
  {
    category: 'Audit Program Management',
    description: 'Manage audit programs and planning',
    permissions: [
      'auditProgram:create',
      'auditProgram:read',
      'auditProgram:update',
      'auditProgram:delete',
      'auditProgram:approve',
      'auditProgram:assign',
      'auditProgram:submit',
      'auditProgram:review',
      'auditProgram:publish',
      'auditProgram:export',
    ],
  },
  {
    category: 'Notification Management',
    description: 'Manage notifications and communications',
    permissions: [
      'notification:create',
      'notification:read',
      'notification:update',
      'notification:delete',
      'notification:approve',
      'notification:assign',
      'notification:submit',
      'notification:review',
      'notification:publish',
      'notification:export',
    ],
  },
  {
    category: 'Dashboard & Analytics',
    description: 'Access dashboard and analytics features',
    permissions: [
      'dashboard:read',
      'dashboard:export',
    ],
  },
  {
    category: 'Feedback Management',
    description: 'Manage feedback and reporting',
    permissions: [
      'feedback:create',
      'feedback:read',
      'feedback:update',
      'feedback:delete',
      'feedback:approve',
      'feedback:assign',
      'feedback:submit',
      'feedback:review',
      'feedback:publish',
      'feedback:export',
    ],
  },
  {
    category: 'Tenant Management',
    description: 'Manage tenant settings and configuration',
    permissions: [
      'tenant:create',
      'tenant:read',
      'tenant:update',
      'tenant:delete',
      'tenant:approve',
      'tenant:assign',
      'tenant:submit',
      'tenant:review',
      'tenant:publish',
      'tenant:export',
    ],
  },
];

export function OptimizedPermissionMatrixTab({ 
  active, 
  onAddRole, 
  onEditRole 
}: OptimizedPermissionMatrixTabProps) {
  // Store selectors and actions
  const {
      getAllRoles, 
      getAllPermissions,
    getAllRolePermissions,
      isLoading,
    hasError,
    error,
    toggleRolePermission,
    loadPermissionMatrix,
    seedRolePermissions,
    refreshPermissionMatrix
  } = useOptimizedInstitutionStore(state => ({
    getAllRoles: state.selectors.getAllRoles,
    getAllPermissions: state.selectors.getAllPermissions,
    getAllRolePermissions: state.selectors.getAllRolePermissions,
    isLoading: state.selectors.isLoading,
    hasError: state.selectors.hasError,
    error: state.error,
    toggleRolePermission: state.actions.toggleRolePermission,
    loadPermissionMatrix: state.actions.loadPermissionMatrix,
    seedRolePermissions: state.actions.seedRolePermissions,
    refreshPermissionMatrix: state.actions.refreshPermissionMatrix
  }));

  // Local state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [hasChanges, setHasChanges] = useState(false);
  const [saving, setSaving] = useState(false);
  const [originalMatrix, setOriginalMatrix] = useState<Record<string, string[]>>({});
  
  // Memoized data from store (declared before useEffect hooks)
  const roles = useMemo(() => {
    try {
      const rolesData = getAllRoles() || [];
      console.log('Roles loaded:', rolesData.length, 'roles');
      return rolesData;
    } catch (error) {
      console.error('Error getting roles:', error);
      return [];
    }
  }, [getAllRoles]);
  
  const rolePermissions = useMemo(() => {
    try {
      const permissionsData = getAllRolePermissions() || {};
      console.log('Role permissions loaded:', Object.keys(permissionsData).length, 'roles with permissions');
      return permissionsData;
    } catch (error) {
      console.error('Error getting role permissions:', error);
      return {};
    }
  }, [getAllRolePermissions]);
  
  const permissions = useMemo(() => {
    try {
      const perms = getAllPermissions() || {};
      console.log('Permissions Debug:', {
        permissionsObject: perms,
        permissionsCount: Object.keys(perms).length,
        isArray: Array.isArray(perms),
        firstPermission: Array.isArray(perms) ? perms[0] : Object.values(perms)[0]
      });
      return perms;
    } catch (error) {
      console.error('Error getting permissions:', error);
      return {};
    }
  }, [getAllPermissions]);
  
  // Fetch roles and permissions when tab becomes active
  useEffect(() => {
    if (active) {
      try {
        console.log('Permission Matrix Tab activated - loading permission matrix...');
        // Use the new loadPermissionMatrix function instead of individual calls
        loadPermissionMatrix().catch(error => {
          console.error('Failed to load permission matrix:', error);
        });
        
      } catch (error) {
        console.error('Failed to load permission matrix:', error);
      }
    }
  }, [active, loadPermissionMatrix]);
  
  // Initialize permission matrix from roles and role permissions
  useEffect(() => {
    // Store the original role permissions for comparison
    setOriginalMatrix(JSON.parse(JSON.stringify(rolePermissions)));
  }, [rolePermissions]);

  // Permission string to ID mapping
  const permissionStringToId = useMemo(() => {
    const mapping: Record<string, string> = {};
    
    // Handle both object and array formats
    if (Array.isArray(permissions)) {
      permissions.forEach(permission => {
        const key = `${permission.module}:${permission.action}`;
        mapping[key] = permission.id;
      });
    } else if (typeof permissions === 'object' && permissions !== null) {
      Object.values(permissions).forEach((permission: any) => {
        const key = `${permission.module}:${permission.action}`;
        mapping[key] = permission.id;
      });
    }
    
    console.log('Permission string to ID mapping:', Object.keys(mapping).length, 'mappings');
    return mapping;
  }, [permissions]);

  // Create permission groups from actual database permissions
  const permissionGroups = useMemo(() => {
    let permissionArray: any[] = [];
    
    // Handle both object and array formats
    if (Array.isArray(permissions)) {
      permissionArray = permissions;
    } else if (typeof permissions === 'object' && permissions !== null) {
      permissionArray = Object.values(permissions);
    }
    
    console.log('Permission Groups Debug:', {
      permissionsType: typeof permissions,
      isArray: Array.isArray(permissions),
      permissionArrayLength: permissionArray.length,
      samplePermission: permissionArray[0]
    });
    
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
    
    // Handle both object and array formats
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
  
  // Filter permission groups based on category
  const filteredGroups = useMemo(() => {
    if (!selectedCategory) return permissionGroups;
    return permissionGroups.filter(group => group.category === selectedCategory);
  }, [selectedCategory, permissionGroups]);
  
  // Check if role has permission
  const hasPermission = useCallback((roleId: string, permission: string) => {
    // Convert permission string to permission ID for comparison
    const permissionId = permissionStringToId[permission];
    if (!permissionId) {
      console.warn('Permission ID not found for permission string:', permission);
      return false;
    }
    
    // Get current role permissions from store (which uses permission IDs)
    const currentRolePermissions = getAllRolePermissions();
    const rolePermissions = currentRolePermissions[roleId] || [];
    
    // Check if the permission ID is in the role's permissions
    const hasPermission = rolePermissions.includes(permissionId);
    
    console.log('Permission check:', {
      roleId,
      permissionString: permission,
      permissionId,
      rolePermissions,
      hasPermission
    });
    
    return hasPermission;
  }, [permissionStringToId, getAllRolePermissions]);
  
  // Toggle permission for role
  const togglePermission = useCallback(async (roleId: string, permission: string) => {
    try {
      // Convert permission string to permission ID
      const permissionId = permissionStringToId[permission];
      if (!permissionId) {
        console.error('Permission ID not found for permission string:', permission);
        throw new Error(`Permission ID not found for: ${permission}`);
      }
      
      console.log('Permission mapping:', { 
        permissionString: permission, 
        permissionId, 
        roleId 
      });
      
      // Debug: Check if role exists in store before proceeding
      const currentRolePermissions = getAllRolePermissions();
      const allRoles = getAllRoles();
      const roleExists = allRoles.some(role => role.id === roleId);
      
      console.log('Role validation:', {
        roleId,
        roleExists,
        totalRolesInStore: allRoles.length,
        roleIdsInStore: allRoles.map(r => r.id),
        roleNamesInStore: allRoles.map(r => r.name)
      });
      
      if (!roleExists) {
        console.error('Role not found in store, attempting to refresh roles...');
        // Try to refresh roles from the store
        // await fetchRoles({ force: true }); // This line was removed from the new_code
        
        // Check again after refresh
        const refreshedRoles = getAllRoles();
        const roleExistsAfterRefresh = refreshedRoles.some(role => role.id === roleId);
        
        if (!roleExistsAfterRefresh) {
          throw new Error(`Role with ID ${roleId} not found in store even after refresh. Available roles: ${refreshedRoles.map(r => r.name).join(', ')}`);
        }
      }
      
      // Get current permission state from store using permission ID
      const hasPermissionNow = currentRolePermissions[roleId]?.includes(permissionId) || false;
      const newState = !hasPermissionNow;
      
      console.log('Toggling permission:', { 
        roleId, 
        permissionString: permission, 
        permissionId,
        from: hasPermissionNow, 
        to: newState 
      });
      
      // Use the store's toggleRolePermission with permission ID for real-time updates
      await toggleRolePermission(roleId, permissionId, newState);
      
      console.log('Permission toggled successfully');
      
      // Mark as having changes for UI feedback (save button state)
      setHasChanges(true);
      
    } catch (error) {
      console.error('Failed to toggle permission:', error);
      // The store should have already rolled back the change
      // We could show a toast notification here if needed
    }
  }, [getAllRolePermissions, getAllRoles, toggleRolePermission, permissionStringToId]);
  
  // Save changes (now mostly just resets the UI state since changes are persisted in real-time)
  const handleSave = useCallback(async () => {
    setSaving(true);
    try {
      // Since individual changes are now persisted in real-time via toggleRolePermission,
      // we mainly need to update the original matrix and reset the hasChanges flag
      
      console.log('Finalizing permission matrix changes...');
      
      // Update the original matrix to match current state
      setOriginalMatrix(JSON.parse(JSON.stringify(rolePermissions)));
      setHasChanges(false);
      
      console.log('Permission matrix changes finalized');
      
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
  
  // Check if roles are actually loaded
  if (roles.length === 0) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center text-gray-600">
            <p>No roles found. Please ensure roles are loaded.</p>
            <Button 
              onClick={() => { /* fetchRoles({ force: true }) */ }} 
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
  
  if (hasError()) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center text-red-600">
            <p>Failed to load permission matrix: {error || 'Unknown error'}</p>
            <Button 
              onClick={() => { /* fetchRoles({ force: true }) */ }} 
              variant="outline" 
              className="mt-4"
            >
              Try Again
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
              Add Role
            </Button>
          )}
        </div>
      </div>
      
      {/* Main Content */}
      <Tabs defaultValue="roles" className="space-y-6">
        <TabsList className="grid w-full grid-cols-1">
          <TabsTrigger value="roles" className="flex items-center gap-2">
            <Shield className="h-4 w-4" />
            Role Permissions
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
      
      {/* Permission Matrix */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="sticky left-0 bg-gray-50 px-6 py-4 text-left font-semibold text-gray-900 min-w-[200px]">
                    Role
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
                        {filteredRoles.map(role => {
                          // Check if role exists in store before rendering checkbox
                          const roleExists = roles.some(r => r.id === role.id);
                          
                          return (
                            <td key={role.id} className="px-3 py-3 text-center border-l">
                              <div className="flex items-center justify-center">
                                <Checkbox
                                  checked={hasPermission(role.id, permission)}
                                  onChange={(e) => {
                                    if (roleExists) {
                                      console.log('Toggling permission:', { roleId: role.id, permission, checked: e.target.checked });
                                      togglePermission(role.id, permission);
                                    } else {
                                      console.error(`Cannot toggle permission for role ${role.id} - role not found in store`);
                                    }
                                  }}
                                  disabled={!roleExists}
                                  className="h-4 w-4 data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600 disabled:opacity-50"
                                />
                                {process.env.NODE_ENV === 'development' && (
                                  <span className="ml-1 text-xs text-gray-400">
                                    {hasPermission(role.id, permission) ? '✓' : '✗'}
                                    {!roleExists && ' (NF)'}
                                  </span>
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
      
      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Roles</p>
                <p className="text-2xl font-bold text-gray-900">{roles.length}</p>
              </div>
              <Shield className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Permissions</p>
                <p className="text-2xl font-bold text-gray-900">{Object.keys(permissionStringToId).length}</p>
              </div>
              <Shield className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Role Permissions</p>
                <p className="text-2xl font-bold text-gray-900">{Object.values(rolePermissions).reduce((total, perms) => total + perms.length, 0)}</p>
              </div>
              <Shield className="h-8 w-8 text-orange-600" />
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* Debug Information */}
      {process.env.NODE_ENV === 'development' && (
        <Card>
          <CardContent className="p-4">
            <h3 className="text-lg font-semibold mb-2">Debug Information</h3>
            <div className="text-sm space-y-2">
              <p><strong>Debug Information</strong></p>
              <p><strong>Roles loaded:</strong> {roles.length}</p>
              <p><strong>Permissions loaded:</strong> {Object.keys(permissionStringToId).length}</p>
              <p><strong>Role permissions loaded:</strong> {Object.keys(rolePermissions).length}</p>
              <p><strong>Permission string to ID mapping:</strong> {Object.keys(permissionStringToId).length} mappings</p>
              <p><strong>Roles in store:</strong></p>
              {roles.map(role => (
                <div key={role.id} className="ml-4">
                  <p className="font-medium">{role.name} (ID: {role.id}):</p>
                  <p className="ml-4 text-xs">
                    Permissions: {rolePermissions[role.id]?.length || 0}
                    {rolePermissions[role.id]?.length > 0 && ` - ${rolePermissions[role.id].slice(0, 3).join(', ')}${rolePermissions[role.id].length > 3 ? '...' : ''}`}
                  </p>
                </div>
              ))}
              <p><strong>Store state:</strong></p>
              <p className="ml-4 text-xs">Loading roles: {isLoading('roles')}</p>
              <p className="ml-4 text-xs">Loading permissions: {isLoading('permissions')}</p>
              <p className="ml-4 text-xs">Loading role permissions: {isLoading('rolePermissions')}</p>
              <p className="ml-4 text-xs">Has error: {hasError()}</p>
              <p className="ml-4 text-xs">Error message: {error}</p>
              
              {/* Debug Actions */}
              <div className="mt-4 space-y-2">
                <p><strong>Debug Actions:</strong></p>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      try {
                        console.log('Manually triggering permission seeding...');
                        await seedRolePermissions();
                        console.log('Permission seeding completed');
                        // Refresh the permission matrix data
                        await loadPermissionMatrix();
                      } catch (error) {
                        console.error('Failed to seed permissions:', error);
                      }
                    }}
                    disabled={isLoading('rolePermissions')}
                  >
                    {isLoading('rolePermissions') ? 'Seeding...' : 'Seed Permissions'}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      try {
                        console.log('Manually refreshing permission matrix...');
                        await refreshPermissionMatrix();
                        console.log('Permission matrix refreshed');
                      } catch (error) {
                        console.error('Failed to refresh permission matrix:', error);
                      }
                    }}
                    disabled={isLoading('rolePermissions')}
                  >
                    {isLoading('rolePermissions') ? 'Refreshing...' : 'Refresh Matrix'}
                  </Button>
            </div>
            </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* User Permission Dialog */}
      {/* This section was removed from the new_code */}
    </div>
  );
}

export default OptimizedPermissionMatrixTab;
