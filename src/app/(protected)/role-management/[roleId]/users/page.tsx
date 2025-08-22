'use client';

import { useState, useMemo, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { 
  ArrowLeft, 
  Search, 
  Filter, 
  Shield, 
  Users,
  Settings,
  Eye,
  Edit,
  Plus,
  Building,
  Mail,
  Calendar,
  CheckCircle,
  XCircle
} from 'lucide-react';
import { useRoleManagement } from '@/domains/role-management/hooks/useRoleManagement';
import { useUserManagement } from '@/domains/user-management';

interface UserWithRole {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  verified: boolean;
  createdAt: string;
  updatedAt: string;
  userRoles?: Array<{
    id: string;
    isDefault: boolean;
    role: {
      id: string;
      name: string;
      description?: string;
    };
  }>;
  userDepartmentRoles?: Array<{
    id: string;
    isDefault: boolean;
    isPrimaryDepartment: boolean;
    department: {
      id: string;
      name: string;
    };
    role: {
      id: string;
      name: string;
      description?: string;
    };
  }>;
}

export default function RoleUsersPage() {
  const params = useParams();
  const router = useRouter();
  const roleId = params.roleId as string;
  
  const { getRole } = useRoleManagement();
  const { fetchUsers, users: allUsers } = useUserManagement();

  const [role, setRole] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('all');
  const [selectedRoleType, setSelectedRoleType] = useState('all');

  // Load role data
  useEffect(() => {
    if (roleId) {
      getRole(roleId)
        .then(setRole)
        .catch((error) => {
          console.error('Failed to load role:', error);
          if (error.message?.includes('Role not found')) {
            router.push('/role-management?error=role-not-found');
          }
        });
    }
  }, [roleId, getRole, router]);

  // Load users with this role
  useEffect(() => {
    const loadUsersWithRole = async () => {
      try {
        setLoading(true);
        console.log('Loading users with roleId:', roleId);
        // Use the existing fetchUsers method with roleId filter
        await fetchUsers({ roleId });
        console.log('Users loaded:', allUsers.length);
      } catch (error) {
        console.error('Failed to load users with role:', error);
      } finally {
        setLoading(false);
      }
    };

    if (roleId) {
      loadUsersWithRole();
    }
  }, [roleId, fetchUsers, allUsers.length]);

  // Get unique departments from users
  const departments = useMemo(() => {
    const deptSet = new Set<string>();
    allUsers.forEach((user: UserWithRole) => {
      user.userDepartmentRoles?.forEach(udr => {
        deptSet.add(udr.department.name);
      });
    });
    return Array.from(deptSet).sort();
  }, [allUsers]);

  // Filter users based on search and filters
  const filteredUsers = useMemo(() => {
    console.log('Filtering users:', {
      totalUsers: allUsers.length,
      searchQuery,
      selectedDepartment,
      selectedRoleType,
      roleId
    });

    let filtered = allUsers;

    // Filter by search query
    if (searchQuery) {
      filtered = filtered.filter((user: UserWithRole) => 
        user.firstName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.lastName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.email.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Filter by department
    if (selectedDepartment && selectedDepartment !== 'all') {
      filtered = filtered.filter((user: UserWithRole) =>
        user.userDepartmentRoles?.some(udr => udr.department.name?.trim() === selectedDepartment.trim())
      );
    }

    // Filter by role type (system vs department)
    if (selectedRoleType && selectedRoleType !== 'all') {
      if (selectedRoleType === 'system') {
        filtered = filtered.filter((user: UserWithRole) =>
          user.userRoles?.some(ur => ur.role.id === roleId)
        );
      } else if (selectedRoleType === 'department') {
        filtered = filtered.filter((user: UserWithRole) =>
          user.userDepartmentRoles?.some(udr => udr.role.id === roleId)
        );
      }
    }

    console.log('Filtered users result:', filtered.length);
    return filtered;
  }, [allUsers, searchQuery, selectedDepartment, selectedRoleType, roleId]);

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  const getRoleAssignmentInfo = (user: UserWithRole) => {
    const systemRole = user.userRoles?.find(ur => ur.role.id === roleId);
    const deptRole = user.userDepartmentRoles?.find(udr => udr.role.id === roleId);
    
    if (systemRole) {
      return {
        type: 'System Role',
        isDefault: systemRole.isDefault,
        department: null
      };
    }
    
    if (deptRole) {
      return {
        type: 'Department Role',
        isDefault: deptRole.isDefault,
        department: deptRole.department.name
      };
    }
    
    return null;
  };

  const handleViewUser = (user: UserWithRole) => {
    // TODO: Implement view user modal or navigation
    console.log('View user:', user);
  };

  const handleEditUser = (user: UserWithRole) => {
    // TODO: Implement edit user modal or navigation
    console.log('Edit user:', user);
  };

  const handleRemoveRole = (user: UserWithRole) => {
    // TODO: Implement remove role from user
    console.log('Remove role from user:', user);
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center py-12">
          <div className="flex items-center gap-3">
            <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
            <span className="text-gray-600">Loading users...</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            onClick={() => router.push('/role-management')}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Roles
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Users with Role: {role?.name}
            </h1>
            <p className="text-gray-600">
              {role?.description || 'Manage users who have this role assigned'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-sm">
            {filteredUsers.length} users
          </Badge>
        </div>
      </div>

      {/* Filters */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-4 w-4" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search users..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Department Filter */}
            <Select value={selectedDepartment} onValueChange={setSelectedDepartment}>
              <SelectTrigger>
                <SelectValue placeholder="All Departments" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Departments</SelectItem>
                {departments.map((dept) => (
                  <SelectItem key={dept} value={dept}>
                    {dept}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Role Type Filter */}
            <Select value={selectedRoleType} onValueChange={setSelectedRoleType}>
              <SelectTrigger>
                <SelectValue placeholder="All Role Types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Role Types</SelectItem>
                <SelectItem value="system">System Role</SelectItem>
                <SelectItem value="department">Department Role</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Users List */}
      <div className="space-y-4">
        {filteredUsers.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {searchQuery || selectedDepartment !== 'all' || selectedRoleType !== 'all' 
                  ? 'No users found' 
                  : 'No users with this role'}
              </h3>
              <p className="text-gray-600">
                {searchQuery || selectedDepartment !== 'all' || selectedRoleType !== 'all'
                  ? 'Try adjusting your filters'
                  : 'This role has not been assigned to any users yet'}
              </p>
            </CardContent>
          </Card>
        ) : (
          filteredUsers.map((user) => {
            const roleInfo = getRoleAssignmentInfo(user);
            
            return (
              <Card key={user.id}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    {/* User Info */}
                    <div className="flex items-center gap-4">
                      <Avatar className="h-12 w-12">
                        <AvatarFallback className="bg-blue-100 text-blue-600 font-medium">
                          {getInitials(user.firstName, user.lastName)}
                        </AvatarFallback>
                      </Avatar>
                      
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold text-gray-900">
                            {user.firstName} {user.lastName}
                          </h3>
                          {user.verified && (
                            <Badge variant="outline" className="text-xs">Verified</Badge>
                          )}
                          {roleInfo?.isDefault && (
                            <Badge variant="default" className="text-xs">Default</Badge>
                          )}
                        </div>
                        
                        <div className="flex items-center gap-4 text-sm text-gray-600">
                          <div className="flex items-center gap-1">
                            <Mail className="h-3 w-3" />
                            {user.email}
                          </div>
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            Joined {new Date(user.createdAt).toLocaleDateString()}
                          </div>
                        </div>

                        {/* Role Assignment Info */}
                        {roleInfo && (
                          <div className="flex items-center gap-2 mt-2">
                            <Badge variant="outline" className="text-xs">
                              {roleInfo.type}
                            </Badge>
                            {roleInfo.department && (
                              <div className="flex items-center gap-1 text-xs text-gray-500">
                                <Building className="h-3 w-3" />
                                {roleInfo.department}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2">
                      <Button 
                        size="sm" 
                        variant="outline" 
                        onClick={() => handleViewUser(user)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button 
                        size="sm" 
                        variant="outline" 
                        onClick={() => handleEditUser(user)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button 
                        size="sm" 
                        variant="outline" 
                        onClick={() => handleRemoveRole(user)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <XCircle className="h-4 w-4" />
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