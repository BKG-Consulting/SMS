import { useState } from 'react';
import { User } from '../../types/user.types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { 
  Users, 
  Edit, 
  Eye, 
  Trash2, 
  Shield, 
  MoreHorizontal, 
  Crown,
  Building,
  CheckCircle,
  XCircle,
  Loader2
} from 'lucide-react';

// Flexible type definitions that work with different domain types
interface FlexibleDepartment {
  id: string;
  name: string;
  code?: string;
  hodId?: string | null;
}

interface FlexibleRole {
  id: string;
  name: string;
  description?: string;
  roleScope?: string;
}

interface UserTableProps {
  users: User[];
  departments: FlexibleDepartment[];
  roles: FlexibleRole[];
  loading?: boolean;
  onEditUser?: (user: User) => void;
  onDeleteUser?: (userId: string) => void;
  onViewUser?: (user: User) => void;
  onManageRoles?: (user: User) => void;
}

export function UserTable({ 
  users, 
  departments, 
  roles, 
  loading = false,
  onEditUser,
  onDeleteUser,
  onViewUser,
  onManageRoles
}: UserTableProps) {
  const [deletingUsers, setDeletingUsers] = useState<Set<string>>(new Set());

  const handleDeleteUser = async (userId: string) => {
    if (!onDeleteUser) return;
    
    setDeletingUsers(prev => new Set(prev).add(userId));
    try {
      await onDeleteUser(userId);
    } finally {
      setDeletingUsers(prev => {
        const newSet = new Set(prev);
        newSet.delete(userId);
        return newSet;
      });
    }
  };

  const getUserRoles = (user: User) => {
    const allRoles = [
      ...(user.userRoles?.map(ur => ur.role.name) || []),
      ...(user.userDepartmentRoles?.map(udr => udr.role.name) || [])
    ];
    return [...new Set(allRoles)]; // Remove duplicates
  };

  const getUserDepartments = (user: User) => {
    return user.userDepartmentRoles?.map(udr => udr.department.name) || [];
  };

  const getDefaultRole = (user: User) => {
    return user.defaultRole?.name || 
           user.userRoles?.find(ur => ur.isDefault)?.role?.name ||
           user.userDepartmentRoles?.find(udr => udr.isDefault)?.role?.name ||
           'Not set';
  };

  const isHOD = (user: User) => {
    return user.userRoles?.some(ur => 
      ur.role.name === 'HOD' || ur.role.name === 'HOD_AUDITOR' || ur.role.name === 'HOD AUDITOR'
    ) || user.userDepartmentRoles?.some(udr => 
      udr.role.name === 'HOD' || udr.role.name === 'HOD_AUDITOR' || udr.role.name === 'HOD AUDITOR'
    );
  };

  // Ensure users have unique keys
  const getUniqueKey = (user: User, index: number) => {
    return user.id || user.email || `user-${index}`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-2" />
          <p className="text-gray-600">Loading users...</p>
        </div>
      </div>
    );
  }

  if (users.length === 0) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No users yet</h3>
          <p className="text-gray-600">Create your first user to get started.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg border shadow-sm">
      <Table>
        <TableHeader>
          <TableRow className="bg-gray-50">
            <TableHead className="font-semibold text-gray-900">User</TableHead>
            <TableHead className="font-semibold text-gray-900">Status</TableHead>
            <TableHead className="font-semibold text-gray-900">Roles</TableHead>
            <TableHead className="font-semibold text-gray-900">Departments</TableHead>
            <TableHead className="font-semibold text-gray-900">Default Role</TableHead>
            <TableHead className="font-semibold text-gray-900">Created</TableHead>
            <TableHead className="font-semibold text-gray-900 text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((user, index) => (
            <TableRow key={getUniqueKey(user, index)} className="hover:bg-gray-50">
              {/* User Info */}
              <TableCell>
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                    <span className="text-sm font-semibold text-blue-600">
                      {user.firstName?.charAt(0) || 'U'}{user.lastName?.charAt(0) || 'S'}
                    </span>
                  </div>
                  <div>
                    <div className="font-medium text-gray-900">
                      {user.firstName} {user.lastName}
                    </div>
                    <div className="text-sm text-gray-500">{user.email}</div>
                  </div>
                </div>
              </TableCell>

              {/* Status */}
              <TableCell>
                <div className="flex items-center space-x-2">
                  {user.verified ? (
                    <Badge variant="outline" className="text-green-600 border-green-200">
                      <CheckCircle className="h-3 w-3 mr-1" />
                      Verified
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-red-600 border-red-200">
                      <XCircle className="h-3 w-3 mr-1" />
                      Unverified
                    </Badge>
                  )}
                  {isHOD(user) && (
                    <Badge variant="destructive" className="text-xs">
                      <Crown className="h-3 w-3 mr-1" />
                      HOD
                    </Badge>
                  )}
                </div>
              </TableCell>

              {/* Roles */}
              <TableCell>
                <div className="flex flex-wrap gap-1">
                  {getUserRoles(user).slice(0, 2).map((roleName, roleIndex) => (
                    <Badge key={`${getUniqueKey(user, index)}-role-${roleIndex}`} variant="outline" className="text-xs">
                      <Shield className="h-3 w-3 mr-1" />
                      {roleName}
                    </Badge>
                  ))}
                  {getUserRoles(user).length > 2 && (
                    <Badge variant="secondary" className="text-xs">
                      +{getUserRoles(user).length - 2} more
                    </Badge>
                  )}
                </div>
              </TableCell>

              {/* Departments */}
              <TableCell>
                <div className="flex flex-wrap gap-1">
                  {getUserDepartments(user).slice(0, 2).map((deptName, deptIndex) => (
                    <Badge key={`${getUniqueKey(user, index)}-dept-${deptIndex}`} variant="outline" className="text-xs">
                      <Building className="h-3 w-3 mr-1" />
                      {deptName}
                    </Badge>
                  ))}
                  {getUserDepartments(user).length > 2 && (
                    <Badge variant="secondary" className="text-xs">
                      +{getUserDepartments(user).length - 2} more
                    </Badge>
                  )}
                </div>
              </TableCell>

              {/* Default Role */}
              <TableCell>
                <Badge variant="default" className="text-xs">
                  {getDefaultRole(user)}
                </Badge>
              </TableCell>

              {/* Created Date */}
              <TableCell>
                <div className="text-sm text-gray-500">
                  {new Date(user.createdAt).toLocaleDateString()}
                </div>
              </TableCell>

              {/* Actions */}
              <TableCell className="text-right">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="h-8 w-8 p-0">
                      <span className="sr-only">Open menu</span>
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {onViewUser && (
                      <DropdownMenuItem onClick={() => onViewUser(user)}>
                        <Eye className="mr-2 h-4 w-4" />
                        View Details
                      </DropdownMenuItem>
                    )}
                    {onEditUser && (
                      <DropdownMenuItem onClick={() => onEditUser(user)}>
                        <Edit className="mr-2 h-4 w-4" />
                        Edit User
                      </DropdownMenuItem>
                    )}
                    {onManageRoles && (
                      <DropdownMenuItem onClick={() => onManageRoles(user)}>
                        <Shield className="mr-2 h-4 w-4" />
                        Manage Roles
                      </DropdownMenuItem>
                    )}
                    {onDeleteUser && (
                      <DropdownMenuItem 
                        onClick={() => handleDeleteUser(user.id)}
                        className="text-red-600"
                        disabled={deletingUsers.has(user.id)}
                      >
                        {deletingUsers.has(user.id) ? (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="mr-2 h-4 w-4" />
                        )}
                        {deletingUsers.has(user.id) ? 'Deleting...' : 'Delete User'}
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
} 