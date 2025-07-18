import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Role, User, Department } from '@/types/institution';
import { Separator } from '@/components/ui/separator';
import { X } from 'lucide-react';
import axios from 'axios';
import { Switch } from '@/components/ui/switch';

type UserFormFields = Omit<User, 'roles'> & {
  password?: string;
  roleIds: string[];
};

interface DepartmentAssignment {
  departmentId: string;
  roleId: string;
}

interface UserFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: any) => Promise<void>;
  user?: User;
  roles: Role[];
  departments: Department[];
}

// Helper to determine if a role is tenant-scoped (not STAFF or HOD)
const isTenantScopedRole = (role: Role) => {
  const name = role.name.trim().toUpperCase();
  return name !== 'STAFF' && name !== 'HOD';
};

export function UserFormModal({ isOpen, onClose, onSubmit, user, departments, roles }: UserFormModalProps) {
  const [loading, setLoading] = useState(false);
  // New: selectedDepartments is an array of department IDs
  const [selectedDepartments, setSelectedDepartments] = useState<string[]>([]);
  // New: departmentRolesMap maps departmentId to roleId
  const [departmentRolesMap, setDepartmentRolesMap] = useState<Record<string, string>>({});
  const [tenantRoleIds, setTenantRoleIds] = useState<string[]>([]);
  const [defaultRole, setDefaultRole] = useState<{ id: string; type: 'userRole' | 'userDepartmentRole' } | null>(null);
  const { register, handleSubmit, formState: { errors }, reset } = useForm({
    defaultValues: user ? {
      ...user,
      password: '',
    } : {
      firstName: '',
      lastName: '',
      email: '',
      password: '',
    },
  });

  useEffect(() => {
    reset(user ? {
      ...user,
      password: '',
    } : {
      firstName: '',
      lastName: '',
      email: '',
      password: '',
    });
    // Initialize selectedDepartments and departmentRolesMap from user (edit mode)
    if (user && Array.isArray(user.userDepartmentRoles)) {
      const deptIds = user.userDepartmentRoles.filter(Boolean).map((dr: any) => dr?.departmentId).filter(Boolean);
      setSelectedDepartments(deptIds);
      const map: Record<string, string> = {};
      user.userDepartmentRoles.filter(Boolean).forEach((dr: any) => {
        if (dr?.departmentId && dr?.roleId) {
          map[dr.departmentId] = dr.roleId;
        }
      });
      setDepartmentRolesMap(map);
    } else {
      setSelectedDepartments([]);
      setDepartmentRolesMap({});
    }
    setTenantRoleIds(user?.roles?.filter(isTenantScopedRole).filter(Boolean).map(r => r?.id).filter(Boolean) || []);
    // Set defaultRole from user.defaultRole if present
    const anyUser = user as any;
    if (anyUser && anyUser.defaultRole) {
      const isTenant = roles.some(r => r.id === anyUser.defaultRole.id);
      setDefaultRole({ id: anyUser.defaultRole.id, type: isTenant ? 'userRole' : 'userDepartmentRole' });
    } else {
      setDefaultRole(null);
    }
  }, [user, reset, departments, roles]);

  // Department options for select
  const departmentOptions = departments.map(dept => ({ value: dept.id, label: dept.name }));
  // Role options for department assignment (STAFF, HOD, etc. but not tenant-scoped roles)
  const departmentRoleOptions = roles.filter(r => !isTenantScopedRole(r));

  // In the submit handler (e.g., onFormSubmit or handleSubmit)
  const onFormSubmit = async (data: any) => {
    setLoading(true);
    try {
      // Build departmentRoles array as before
      const departmentRoles = selectedDepartments.map((deptId: string) => ({
        departmentId: deptId,
        roleId: departmentRolesMap[deptId],
        isPrimaryDepartment: false,
        isPrimaryRole: false,
      }));

      // Get all department roleIds
      const departmentRoleIds = Array.isArray(departmentRoles)
        ? departmentRoles.map((dr: any) => dr.roleId)
        : [];
      // Use tenantRoleIds from state, not data.roleIds
      const filteredRoleIds = tenantRoleIds.filter((roleId: string) => !departmentRoleIds.includes(roleId));
      // Build the payload
      const payload = {
        ...data,
        departmentRoles,
        roleIds: filteredRoleIds,
      };

      await onSubmit(payload);
      reset();
      onClose();
      toast.success('User created successfully');
    } catch (error: any) {
      toast.error(error.message || 'Failed to create user');
    } finally {
      setLoading(false);
    }
  };

  // Handle department select change
  const handleDepartmentSelect = (deptIds: string[]) => {
    setSelectedDepartments(deptIds);
    // Remove roles for unselected departments
    setDepartmentRolesMap(prev => {
      const newMap: Record<string, string> = {};
      deptIds.forEach(id => {
        newMap[id] = prev[id] || departmentRoleOptions.find(r => r.name.trim().toUpperCase() === 'STAFF')?.id || '';
      });
      return newMap;
    });
  };

  // Handle role select for a department
  const handleDepartmentRoleChange = (departmentId: string, roleId: string) => {
    setDepartmentRolesMap(prev => ({ ...prev, [departmentId]: roleId }));
  };

  const handleTenantRoleToggle = (roleId: string) => {
    setTenantRoleIds(prev =>
      prev.includes(roleId) ? prev.filter(id => id !== roleId) : [...prev, roleId]
    );
  };

  // Handler to set default role
  const handleSetDefaultRole = async (roleId: string, type: 'userRole' | 'userDepartmentRole') => {
    if (!user) return;
    try {
      await axios.patch(`https://dualdauth.onrender.com/api/users/${user.id}/default-role`, { roleId, type });
      setDefaultRole({ id: roleId, type });
      toast.success('Default role updated');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to set default role');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px] bg-white/95 backdrop-blur-md rounded-2xl shadow-xl animate-fade-in">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 text-gray-400 hover:text-gray-700 focus:outline-none"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-gray-800">
            {user ? 'Edit User' : 'Add User'}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="firstName" className="text-gray-700">First Name *</Label>
              <Input
                id="firstName"
                {...register('firstName', { required: 'First name is required' })}
                placeholder="e.g., Jane"
                className="border-gray-300 focus:ring-cyan-500"
                autoFocus
              />
              {errors.firstName && <p className="text-red-500 text-sm">{errors.firstName.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="lastName" className="text-gray-700">Last Name *</Label>
              <Input
                id="lastName"
                {...register('lastName', { required: 'Last name is required' })}
                placeholder="e.g., Doe"
                className="border-gray-300 focus:ring-cyan-500"
              />
              {errors.lastName && <p className="text-red-500 text-sm">{errors.lastName.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="email" className="text-gray-700">Email *</Label>
              <Input
                id="email"
                type="email"
                {...register('email', { required: 'Email is required' })}
                placeholder="e.g., jane.doe@example.com"
                className="border-gray-300 focus:ring-cyan-500"
              />
              {errors.email && <p className="text-red-500 text-sm">{errors.email.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-gray-700">Password *</Label>
              <Input
                id="password"
                type="password"
                {...register('password', { required: !user ? 'Password is required' : false })}
                placeholder="Password"
                className="border-gray-300 focus:ring-cyan-500"
              />
              {errors.password && <p className="text-red-500 text-sm">{errors.password.message}</p>}
            </div>
          </div>
          <Separator className="my-2" />
          <div>
            <div className="mb-2 flex items-center gap-4">
              <Label className="text-gray-700">Department Assignments</Label>
            </div>
            {/* Custom multi-select for departments */}
            <div className="flex flex-wrap gap-3 mb-2">
              {departmentOptions.map(opt => (
                <label key={opt.value} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedDepartments.includes(opt.value)}
                    onChange={e => {
                      if (e.target.checked) {
                        setSelectedDepartments(prev => [...prev, opt.value]);
                        setDepartmentRolesMap(prev => ({ ...prev, [opt.value]: departmentRoleOptions.find(r => r.name.trim().toUpperCase() === 'STAFF')?.id || '' }));
                      } else {
                        setSelectedDepartments(prev => prev.filter(id => id !== opt.value));
                        setDepartmentRolesMap(prev => {
                          const newMap = { ...prev };
                          delete newMap[opt.value];
                          return newMap;
                        });
                      }
                    }}
                    className="accent-cyan-500"
                  />
                  <span className="text-gray-800 font-medium">{opt.label}</span>
                </label>
              ))}
            </div>
            {/* For each selected department, show a role select */}
            <div className="mt-4 space-y-2">
              {selectedDepartments.map(deptId => {
                const dept = departments.find(d => d.id === deptId);
                return dept ? (
                  <div key={dept.id} className="flex items-center gap-4">
                    <span className="font-medium text-gray-800 w-40">{dept.name}</span>
                    <Select
                      value={departmentRolesMap[dept.id] || departmentRoleOptions.find(r => r.name.trim().toUpperCase() === 'STAFF')?.id || ''}
                      onValueChange={roleId => handleDepartmentRoleChange(dept.id, roleId)}
                    >
                      <SelectTrigger className="w-40 border-gray-300 focus:ring-cyan-500">
                        <SelectValue placeholder="Select role..." />
                      </SelectTrigger>
                      <SelectContent>
                        {departmentRoleOptions.filter(Boolean).map(role => (
                          <SelectItem key={role?.id} value={role?.id}>{role?.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ) : null;
              })}
            </div>
          </div>
          <Separator className="my-2" />
          <div>
            <div className="mb-2 flex items-center gap-4">
              <Label className="text-gray-700">Institution Roles</Label>
            </div>
            <div className="flex flex-wrap gap-3">
              {roles.filter(isTenantScopedRole).map(role => (
                role && (
                  <label key={role.id} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tenantRoleIds.includes(role.id)}
                      onChange={() => handleTenantRoleToggle(role.id)}
                      className="accent-cyan-500"
                    />
                    <span className="text-gray-800 font-medium">{role.name}</span>
                  </label>
                )
              ))}
            </div>
          </div>
          <Separator className="my-2" />
          {/* Show current default role - prominent and above the Default Role section */}
          {defaultRole && (
            <div className="flex flex-col items-center mb-4">
              <span className="text-gray-700 font-semibold text-base mb-1">Current Default Role</span>
              <span className="bg-cyan-200 text-cyan-900 px-4 py-2 rounded-full text-lg font-bold shadow">
                {defaultRole.type === 'userRole'
                  ? (roles.find(r => r.id === defaultRole.id)?.name || ((user as any)?.userRoles?.find((ur: any) => ur.id === defaultRole.id)?.name) || 'Unknown')
                  : (() => {
                      const udr = (user as any)?.userDepartmentRoles?.find((udr: any) => udr.role?.id === defaultRole.id);
                      return udr ? `${udr.role?.name ?? ''}${udr.department ? ` (${udr.department.name})` : ''}` : 'Unknown';
                    })()
                }
              </span>
            </div>
          )}
          {/* Default Role Selection UI */}
          <div>
            <div className="mb-2 flex items-center gap-4">
              <Label className="text-gray-700">Default Role</Label>
            </div>
            <div className="flex flex-col gap-2">
              {/* Institution Roles (userRoles) */}
              {user?.userRoles && user.userRoles.length > 0 && (
                <div>
                  <div className="font-medium text-gray-800 mb-1">Institution Roles</div>
                  {user.userRoles.filter(Boolean).map((ur: any) => (
                    ur?.role && (
                      <label key={ur.role.id} className="flex items-center gap-2 cursor-pointer">
                        <Switch
                          checked={defaultRole?.id === ur.role.id && defaultRole?.type === 'userRole'}
                          onCheckedChange={checked => {
                            if (checked) handleSetDefaultRole(ur.role.id, 'userRole');
                          }}
                          disabled={defaultRole?.id === ur.role.id && defaultRole?.type === 'userRole'}
                          className="accent-cyan-500"
                        />
                        <span className="text-gray-800">{ur.role.name}</span>
                        {defaultRole?.id === ur.role.id && defaultRole?.type === 'userRole' && (
                          <span className="ml-2 text-xs text-cyan-600 font-semibold">(Default)</span>
                        )}
                      </label>
                    )
                  ))}
                </div>
              )}
              {/* Department Roles (userDepartmentRoles) */}
              {user?.userDepartmentRoles && user.userDepartmentRoles.length > 0 && (
                <div>
                  <div className="font-medium text-gray-800 mb-1 mt-2">Department Roles</div>
                  {user.userDepartmentRoles.filter(Boolean).map((udr: any) => (
                    udr?.role && (
                      <label key={udr.id} className="flex items-center gap-2 cursor-pointer">
                        <Switch
                          checked={defaultRole?.id === udr.role.id && defaultRole?.type === 'userDepartmentRole'}
                          onCheckedChange={checked => {
                            if (checked) handleSetDefaultRole(udr.role.id, 'userDepartmentRole');
                          }}
                          disabled={defaultRole?.id === udr.role.id && defaultRole?.type === 'userDepartmentRole'}
                          className="accent-cyan-500"
                        />
                        <span className="text-gray-800">{udr.role.name} {udr.department ? `(${udr.department.name})` : ''}</span>
                        {defaultRole?.id === udr.role.id && defaultRole?.type === 'userDepartmentRole' && (
                          <span className="ml-2 text-xs text-cyan-600 font-semibold">(Default)</span>
                        )}
                      </label>
                    )
                  ))}
                </div>
              )}
              {(!user?.userRoles?.length && !user?.userDepartmentRoles?.length) && (
                <div className="text-gray-500 text-sm">No roles assigned yet.</div>
              )}
            </div>
          </div>
          <Separator className="my-2" />
          <div className="bg-gray-50 rounded-lg p-4 mt-2">
            <div className="font-semibold text-gray-700 mb-2">Summary</div>
            <div className="text-sm text-gray-700">
              <div><b>Departments:</b> {selectedDepartments.map(deptId => {
                const dept = departments.find(d => d.id === deptId);
                const role = roles.find(r => r.id === departmentRolesMap[deptId]) || departmentRoleOptions.find(r => r.name.trim().toUpperCase() === 'STAFF');
                return dept && role && role.name ? `${dept.name} (${role.name})` : null;
              }).filter(Boolean).join(', ') || 'None'}</div>
              <div><b>Tenant Roles:</b> {tenantRoleIds.map(id => roles.find(r => r.id === id)?.name).filter(Boolean).join(', ') || 'None'}</div>
            </div>
          </div>
          <DialogFooter className="mt-6 flex flex-col gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="border-gray-300 hover:bg-gray-100 w-full"
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-cyan-500 hover:bg-cyan-600 text-white w-full font-semibold text-base py-2.5"
              disabled={loading}
            >
              {loading ? <span className="animate-spin mr-2">⏳</span> : null}
              {user ? 'Update' : 'Add'} User
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}