import React, { useEffect, useState, useCallback } from 'react';
import { Shield, User, Plus, Save, Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';

interface UserPermissionMatrixTabProps {
  active?: boolean;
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
}

export function UserPermissionMatrixTab({ active }: UserPermissionMatrixTabProps) {
  const [users, setUsers] = useState<any[]>([]);
  const [userPermissions, setUserPermissions] = useState<UserPermission[]>([]);
  const [permissions, setPermissions] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUser, setSelectedUser] = useState<string>('');
  const [permissionDialogOpen, setPermissionDialogOpen] = useState(false);
  const [selectedPermission, setSelectedPermission] = useState<string>('');
  const [permissionReason, setPermissionReason] = useState('');
  const [permissionExpiresAt, setPermissionExpiresAt] = useState('');
  const [permissionAction, setPermissionAction] = useState<'grant' | 'revoke'>('grant');
  const [loading, setLoading] = useState(false);

  // Fetch data when tab becomes active
  useEffect(() => {
    if (active) {
      fetchUsers();
      fetchUserPermissions();
      fetchPermissions();
    }
  }, [active]);

  // Fetch users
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

  // Fetch user permissions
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

  // Fetch permissions
  const fetchPermissions = async () => {
    try {
      const response = await fetch('/api/roles/permissions', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setPermissions(data.permissions || []);
      }
    } catch (error) {
      console.error('Error fetching permissions:', error);
    }
  };

  // Filter users based on search
  const filteredUsers = users.filter(user => 
    user.firstName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    user.lastName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    user.email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Check if user has specific permission
  const hasUserPermission = useCallback((userId: string, permissionId: string) => {
    const userPerm = userPermissions.find(up => 
      up.userId === userId && 
      up.permissionId === permissionId
    );
    return userPerm?.allowed || false;
  }, [userPermissions]);

  // Get user permission count
  const getUserPermissionCount = useCallback((userId: string) => {
    return userPermissions.filter(up => up.userId === userId).length;
  }, [userPermissions]);

  // Handle permission grant/revoke
  const handleUserPermission = async () => {
    if (!selectedUser || !selectedPermission) return;

    setLoading(true);
    try {
      const endpoint = permissionAction === 'grant' ? '/api/user-permissions/grant' : '/api/user-permissions/revoke';
      const body = {
        userId: selectedUser,
        permissionId: selectedPermission,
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
    } finally {
      setLoading(false);
    }
  };

  // Open permission dialog
  const openPermissionDialog = (userId: string, permissionId: string, action: 'grant' | 'revoke') => {
    setSelectedUser(userId);
    setSelectedPermission(permissionId);
    setPermissionAction(action);
    setPermissionDialogOpen(true);
  };

  // Group permissions by module
  const permissionGroups = permissions.reduce((groups, permission) => {
    const module = permission.module;
    if (!groups[module]) {
      groups[module] = [];
    }
    groups[module].push(permission);
    return groups;
  }, {} as Record<string, any[]>);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 flex items-center">
            <User className="mr-2 h-6 w-6" />
            User Permission Matrix
          </h2>
          <p className="text-gray-600 mt-1">
            Grant or revoke specific permissions for individual users
          </p>
        </div>
      </div>
      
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
                {Object.entries(permissionGroups).map(([module, modulePermissions]) => (
                  <React.Fragment key={module}>
                    {/* Module header */}
                    <tr className="bg-blue-50 border-b">
                      <td className="sticky left-0 bg-blue-50 px-6 py-3 font-semibold text-blue-900">
                        {module.charAt(0).toUpperCase() + module.slice(1)} Management
                      </td>
                      {filteredUsers.map(user => (
                        <td key={user.id} className="px-3 py-3 text-center border-l">
                          <Badge 
                            variant="outline" 
                            className="text-xs bg-blue-100 text-blue-800"
                          >
                            {modulePermissions.filter(permission => 
                              hasUserPermission(user.id, permission.id)
                            ).length}/{modulePermissions.length}
                          </Badge>
                        </td>
                      ))}
                    </tr>
                    
                    {/* Permission rows */}
                    {modulePermissions.map(permission => (
                      <tr key={permission.id} className="border-b hover:bg-gray-50">
                        <td className="sticky left-0 bg-white hover:bg-gray-50 px-6 py-3 border-r">
                          <div className="flex items-center space-x-2">
                            <code className="text-sm text-gray-800 bg-gray-100 px-2 py-1 rounded">
                              {permission.module}:{permission.action}
                            </code>
                          </div>
                        </td>
                        {filteredUsers.map(user => {
                          const hasPermission = hasUserPermission(user.id, permission.id);
                          return (
                            <td key={user.id} className="px-3 py-3 text-center border-l">
                              <div className="flex items-center justify-center space-x-1">
                                <Checkbox
                                  checked={hasPermission}
                                  onCheckedChange={() => {
                                    if (hasPermission) {
                                      openPermissionDialog(user.id, permission.id, 'revoke');
                                    } else {
                                      openPermissionDialog(user.id, permission.id, 'grant');
                                    }
                                  }}
                                  className="h-4 w-4 data-[state=checked]:bg-green-600 data-[state=checked]:border-green-600"
                                />
                                {hasPermission && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => openPermissionDialog(user.id, permission.id, 'revoke')}
                                    className="h-6 w-6 p-0 text-green-600"
                                  >
                                    <Shield className="h-3 w-3" />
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
      
      {/* Summary Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Users</p>
                <p className="text-2xl font-bold text-gray-900">{users.length}</p>
              </div>
              <User className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Permissions</p>
                <p className="text-2xl font-bold text-gray-900">{permissions.length}</p>
              </div>
              <Shield className="h-8 w-8 text-green-600" />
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
              <Plus className="h-8 w-8 text-orange-600" />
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
                {permissions.find(p => p.id === selectedPermission)?.module}:{permissions.find(p => p.id === selectedPermission)?.action}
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
              disabled={loading}
              className={permissionAction === 'grant' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}
            >
              {loading ? 'Processing...' : (permissionAction === 'grant' ? 'Grant Permission' : 'Revoke Permission')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default UserPermissionMatrixTab; 