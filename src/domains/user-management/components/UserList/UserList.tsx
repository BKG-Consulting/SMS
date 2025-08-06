import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Search, Edit, Trash2, Shield, Crown, Building, Users, Eye, Settings } from 'lucide-react';
import { User, Department, Role } from '../../types/user.types';

interface UserListProps {
  users: User[];
  departments: Department[];
  roles: Role[];
  loading?: boolean;
  onEditUser: (user: User) => void;
  onDeleteUser: (userId: string) => void;
  onViewUser: (user: User) => void;
  onManageRoles: (user: User) => void;
}

export function UserList({ 
  users, 
  departments, 
  roles, 
  loading = false,
  onEditUser,
  onDeleteUser,
  onViewUser,
  onManageRoles
}: UserListProps) {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredUsers = users.filter(user => 
    searchTerm === '' || 
    user.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getInitials = (firstName?: string, lastName?: string) => {
    const firstInitial = firstName && firstName.length > 0 ? firstName.charAt(0) : '';
    const lastInitial = lastName && lastName.length > 0 ? lastName.charAt(0) : '';
    return `${firstInitial}${lastInitial}`.toUpperCase() || 'U';
  };

  const getDefaultRole = (user: User) => {
    // Check userRoles first
    const defaultUserRole = user.userRoles?.find(ur => ur.isDefault)?.role;
    if (defaultUserRole) return defaultUserRole;
    
    // Check userDepartmentRoles
    const defaultDepartmentRole = user.userDepartmentRoles?.find(udr => udr.isDefault)?.role;
    if (defaultDepartmentRole) return defaultDepartmentRole;
    
    // Fallback to first available role
    const firstUserRole = user.userRoles?.[0]?.role;
    if (firstUserRole) return firstUserRole;
    
    const firstDepartmentRole = user.userDepartmentRoles?.[0]?.role;
    if (firstDepartmentRole) return firstDepartmentRole;
    
    return null;
  };

  const isUserHOD = (user: User) => {
    // Check userRoles
    const hasHODUserRole = user.userRoles?.some(ur => 
      ur.role.name === 'HOD' || ur.role.name === 'HOD_AUDITOR' || ur.role.name === 'HOD AUDITOR'
    );
    if (hasHODUserRole) return true;
    
    // Check userDepartmentRoles
    const hasHODDepartmentRole = user.userDepartmentRoles?.some(udr => 
      udr.role.name === 'HOD' || udr.role.name === 'HOD_AUDITOR' || udr.role.name === 'HOD AUDITOR'
    );
    if (hasHODDepartmentRole) return true;
    
    return false;
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[...Array(3)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-6">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-gray-200 rounded-full"></div>
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-1/4"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
        <Input
          placeholder="Search users by name or email..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Results Count */}
      <p className="text-sm text-gray-600">
        Showing {filteredUsers.length} of {users.length} users
      </p>

      {/* User List */}
      <div className="space-y-4">
        {filteredUsers.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No users found</h3>
              <p className="text-gray-600">
                {searchTerm ? 'Try adjusting your search' : 'No users have been created yet'}
              </p>
            </CardContent>
          </Card>
        ) : (
          filteredUsers.map((user) => {
            const defaultRole = getDefaultRole(user);
            const isHOD = isUserHOD(user);

            return (
              <Card key={user.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    {/* User Info */}
                    <div className="flex items-center space-x-4">
                      <Avatar className="h-12 w-12">
                        <AvatarFallback className="bg-blue-100 text-blue-600 font-medium">
                          {getInitials(user.firstName, user.lastName)}
                        </AvatarFallback>
                      </Avatar>
                      
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold text-gray-900">
                            {user.firstName || ''} {user.lastName || ''}
                          </h3>
                          {user.verified && (
                            <Badge variant="outline" className="text-xs">Verified</Badge>
                          )}
                          {isHOD && (
                            <Badge variant="destructive" className="text-xs">HOD</Badge>
                          )}
                        </div>
                        
                        <p className="text-sm text-gray-600 mb-2">{user.email}</p>
                        
                        {/* Departments */}
                        <div className="flex items-center gap-2 mb-2">
                          <Building className="h-3 w-3 text-gray-400" />
                          <div className="flex flex-wrap gap-1">
                            {user.userDepartmentRoles?.map((udr) => (
                              <Badge key={udr.department.id} variant="outline" className="text-xs">
                                {udr.department.name}
                              </Badge>
                            )) || (
                              <span className="text-xs text-gray-500">No departments assigned</span>
                            )}
                          </div>
                        </div>

                        {/* Roles */}
                        <div className="flex items-center gap-2">
                          <Shield className="h-3 w-3 text-gray-400" />
                          <div className="flex flex-wrap gap-1">
                            {/* User Roles */}
                            {user.userRoles?.map((ur) => (
                              <Badge 
                                key={`user-role-${ur.role.id}`} 
                                variant={ur.isDefault ? "default" : "outline"}
                                className="text-xs"
                              >
                                {ur.role.name}
                                {ur.isDefault && " (Default)"}
                              </Badge>
                            ))}
                            {/* Department Roles */}
                            {user.userDepartmentRoles?.map((udr) => (
                              <Badge 
                                key={`dept-role-${udr.role.id}`} 
                                variant={udr.isDefault ? "default" : "outline"}
                                className="text-xs"
                              >
                                {udr.role.name}
                                {udr.isDefault && " (Default)"}
                              </Badge>
                            ))}
                            {(!user.userRoles || user.userRoles.length === 0) && 
                             (!user.userDepartmentRoles || user.userDepartmentRoles.length === 0) && (
                              <span className="text-xs text-gray-500">No roles assigned</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2">
                      <Button size="sm" variant="outline" onClick={() => onViewUser(user)}>
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => onManageRoles(user)}>
                        <Settings className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => onEditUser(user)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button 
                        size="sm" 
                        variant="outline" 
                        onClick={() => onDeleteUser(user.id)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
} 