import React, { useEffect, useState } from 'react';
import { DataTable } from '../DataTable';
import { Plus, Crown } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/context/auth-context';
import { userService } from '@/api/userService';

interface UsersTabProps {
  onAddUser?: () => void;
  active?: boolean;
  onEditUser?: (user: any) => void;
  branding?: any;
}

export function UsersTab({ onAddUser, onEditUser, branding }: UsersTabProps) {
  const { user } = useAuth();
  const tenantId = user?.tenantId;
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!tenantId) return;
    console.log('UsersTab useEffect', { tenantId });
    setLoading(true);
    setError(null);
    userService.getUsersForTenant(tenantId)
      .then(res => setUsers(res.users || []))
      .catch((err: Error) => setError(err.message || 'Failed to fetch users'))
      .finally(() => setLoading(false));
  }, [tenantId]);

  if (!tenantId) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[300px] bg-white/80 rounded-xl shadow-lg">
        <span className="animate-spin text-cyan-500 mb-2"><Plus className="h-8 w-8" /></span>
        <span className="text-gray-500">Loading user/tenant...</span>
      </div>
    );
  }

  // Columns definition
  const columns = [
    { key: 'firstName', label: 'First Name', sortable: true },
    { key: 'lastName', label: 'Last Name', sortable: true },
    { key: 'email', label: 'Email', sortable: true },
    {
      key: 'departments',
      label: 'Department(s)',
      render: (user: any) =>
        Array.isArray(user.userDepartmentRoles) && user.userDepartmentRoles.length > 0
          ? user.userDepartmentRoles.map((udr: any) => udr.department?.name).filter(Boolean).join(', ')
          : '\u2014',
    },
    {
      key: 'roles',
      label: 'Role(s)',
      render: (user: any) => {
        const defaultRoleId = user.defaultRole?.id;
        const defaultRoleType = user.defaultRole?.type;
        const institutionRoles = Array.isArray(user.userRoles)
          ? user.userRoles.map((r: any) => ({
              ...r,
              isDefault: defaultRoleId === r.id && defaultRoleType === 'userRole',
              type: 'userRole' as const
            }))
          : [];
        const departmentRoles = Array.isArray(user.userDepartmentRoles)
          ? user.userDepartmentRoles.map((udr: any) => ({
              ...udr.role,
              department: udr.department,
              isDefault: defaultRoleId === udr.role?.id && defaultRoleType === 'userDepartmentRole',
              type: 'userDepartmentRole'
            })).filter((r: any) => r.id)
          : [];
        const allRoles = [...institutionRoles, ...departmentRoles];
        if (allRoles.length === 0) return '\u2014';
        return (
          <div className="space-y-1">
            {allRoles.map((role: any, idx: number) => (
              <div key={`${role.id}-${role.type}-${role.department?.id || ''}`} className="flex items-center justify-between group">
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-gray-700">
                    {role.name}
                    {role.department && (
                      <span className="text-gray-500 text-xs ml-1">({role.department.name})</span>
                    )}
                  </span>
                  {role.isDefault && (
                    <Badge variant="default" className="text-xs bg-green-100 text-green-800 border-green-200 flex items-center gap-1">
                      <div className="w-1.5 h-1.5 bg-green-600 rounded-full animate-pulse"></div>
                      Default
                    </Badge>
                  )}
                </div>
              </div>
            ))}
          </div>
        );
      },
    },
    {
      key: 'isActive',
      label: 'Status',
      render: (user: any) => user.isActive ? 'Active' : 'Inactive',
    },
  ];

  // Actions for DataTable
  const actions = [
    {
      label: 'Edit',
      icon: undefined,
      onClick: (user: any) => onEditUser ? onEditUser(user) : undefined,
      variant: 'outline' as const,
    },
    // Add delete or other actions as needed
  ];

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[300px] bg-white/80 rounded-xl shadow-lg">
        <span className="animate-spin text-cyan-500 mb-2"><Plus className="h-8 w-8" /></span>
        <span className="text-gray-500">Loading users...</span>
      </div>
    );
  }
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[300px] bg-white/80 rounded-xl shadow-lg">
        <span className="text-red-500 mb-2"><Plus className="h-8 w-8" /></span>
        <span className="text-gray-500">{error}</span>
      </div>
    );
  }
  if (!users || users.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[300px] bg-white/80 rounded-xl shadow-lg">
        <span className="text-cyan-500 mb-2"><Plus className="h-8 w-8" /></span>
        <span className="text-gray-500">No users found. Click 'Add User' to create one.</span>
      </div>
    );
  }

  return (
    <div className="relative">
      <DataTable
        data={users}
        columns={columns}
        title="Users"
        actions={actions}
        loading={loading}
        error={error}
      />
      {/* Floating Add User Button */}
      {onAddUser && (
        <button
          className="fixed bottom-10 right-10 z-50 bg-cyan-600 hover:bg-cyan-700 text-white rounded-full shadow-lg p-4 transition-all duration-200 flex items-center gap-2"
          onClick={onAddUser}
        >
          <Plus className="h-5 w-5" />
          <span className="hidden md:inline">Add User</span>
        </button>
      )}
    </div>
  );
}