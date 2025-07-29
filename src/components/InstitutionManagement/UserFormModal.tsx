import { useState, useEffect, useMemo } from 'react';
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
import { useOptimizedInstitutionStore } from '@/store/optimizedInstitutionStore';

// If '@/components/ui/radio-group' does not exist, define fallback here:
// Remove this block if you have a real radio-group component
import * as React from 'react';
const RadioGroup = ({ value, onValueChange, children, className }: any) => (
  <div role="radiogroup" className={className}>{
    React.Children.map(children, child => {
      if (!React.isValidElement(child)) return child;
      const el = child as React.ReactElement<any>;
      return React.cloneElement(el, {
        checked: el.props.value === value,
        onChange: () => onValueChange(el.props.value)
      });
    })
  }</div>
);
const RadioGroupItem = ({ value, checked, onChange, children, className }: any) => (
  <label className={className + ' flex items-center gap-2 cursor-pointer'}>
    <input type="radio" value={value} checked={checked} onChange={onChange} className="accent-cyan-500" />
    {children}
  </label>
);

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
  roles?: Role[]; // Made optional - will use optimized store
  departments?: Department[]; // Made optional - will use optimized store
}

// Helper to determine if a role is tenant-scoped (not STAFF or HOD)
const isTenantScopedRole = (role: Role) => {
  if (!role || typeof role.name !== 'string') return false;
  const name = role.name.trim().toUpperCase();
  return name !== 'STAFF' && name !== 'HOD';
};

export function UserFormModal({ isOpen, onClose, onSubmit, user, departments: propDepartments, roles: propRoles }: UserFormModalProps) {
  const [loading, setLoading] = useState(false);
  
  // Get data from optimized store instead of props
  const optimizedStore = useOptimizedInstitutionStore();
  const departments = useMemo(() => propDepartments || optimizedStore.selectors.getAllDepartments(), [propDepartments, optimizedStore.selectors]);
  const roles = useMemo(() => propRoles || optimizedStore.selectors.getAllRoles(), [propRoles, optimizedStore.selectors]);
  
  // New: selectedDepartments is an array of department IDs
  const [selectedDepartments, setSelectedDepartments] = useState<string[]>([]);
  // New: departmentRolesMap maps departmentId to roleId
  const [departmentRolesMap, setDepartmentRolesMap] = useState<Record<string, string>>({});
  const [tenantRoleIds, setTenantRoleIds] = useState<string[]>([]);
  // Update defaultRole type to include departmentId for department roles
  const [defaultRole, setDefaultRole] = useState<{ id: string; type: 'userRole' | 'userDepartmentRole'; departmentId?: string } | null>(null);
  const [defaultRoleError, setDefaultRoleError] = useState<string | null>(null);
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
    setTenantRoleIds(user?.roles?.filter((role: Role) => isTenantScopedRole(role)).filter(Boolean).map((r: Role) => r?.id).filter(Boolean) || []);
    // Set defaultRole from user.defaultRole if present
    const anyUser = user as any;
    if (anyUser && anyUser.defaultRole) {
      const isTenant = roles.some((r: Role) => r.id === anyUser.defaultRole.id);
      setDefaultRole({ id: anyUser.defaultRole.id, type: isTenant ? 'userRole' : 'userDepartmentRole' });
    } else {
      setDefaultRole(null);
    }
  }, [user, reset, departments, roles]);

  // Fetch data when modal opens
  useEffect(() => {
    if (isOpen) {
      console.log('🔄 UserFormModal opened - ensuring fresh data...');
      // Fetch departments and roles if not already available
      if (departments.length === 0) {
        console.log('📁 Fetching departments for modal...');
        optimizedStore.actions.fetchDepartments({ force: false });
      }
      if (roles.length === 0) {
        console.log('🛡️ Fetching roles for modal...');
        optimizedStore.actions.fetchRoles({ force: false });
      }
    }
  }, [isOpen, departments.length, roles.length, optimizedStore.actions]);

  // Debug logs when modal opens
  useEffect(() => {
    if (isOpen) {
      console.log('--- UserFormModal Debug ---');
      console.log('roles:', roles);
      console.log('tenantRoleIds:', tenantRoleIds);
      console.log('selectedDepartments:', selectedDepartments);
      console.log('departmentRolesMap:', departmentRolesMap);
      console.log('defaultRole:', defaultRole);
      // Build RadioGroup options
      const tenantRoleOptions = roles.filter((r) => tenantRoleIds.includes(r.id)).map((r) => `userRole:${r.id}`);
      const deptRoleOptions = selectedDepartments.map(deptId => {
        const roleId = departmentRolesMap[deptId];
        return roleId ? `userDepartmentRole:${roleId}:${deptId}` : null;
      }).filter(Boolean);
      console.log('RadioGroup options:', [...tenantRoleOptions, ...deptRoleOptions]);
      console.log('RadioGroup value:', defaultRole ? `${defaultRole.type}:${defaultRole.id}` : '');
      console.log('--------------------------');
    }
  }, [isOpen, user, reset, roles, tenantRoleIds, selectedDepartments, departmentRolesMap, defaultRole]);

  // Also log when defaultRole changes
  useEffect(() => {
    console.log('defaultRole changed:', defaultRole);
  }, [defaultRole]);

  // Department options for select
  const departmentOptions = departments.map((dept: Department) => ({ value: dept.id, label: dept.name }));
  // Role options for department assignment (STAFF, HOD, etc. but not tenant-scoped roles)
  const departmentRoleOptions = roles.filter((r: Role) => !isTenantScopedRole(r));

  // Memoized assignedRoles for use in render and validation
  const assignedRoles = useMemo(() => [
    ...tenantRoleIds.map(id => ({ id, type: 'userRole' as const })),
    ...selectedDepartments.map(deptId => ({ id: departmentRolesMap[deptId], type: 'userDepartmentRole' as const })),
  ].filter(r => r.id), [tenantRoleIds, selectedDepartments, departmentRolesMap]);

  // In the submit handler (e.g., onFormSubmit or handleSubmit)
  const onFormSubmit = async (data: any) => {
    setLoading(true);
    setDefaultRoleError(null);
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
      // Unified default role validation
      if (assignedRoles.length > 0 && !defaultRole) {
        setDefaultRoleError('Please select a default role.');
        setLoading(false);
        return;
      }
      // Build the payload
      const payload = {
        ...data,
        departmentRoles,
        roleIds: filteredRoleIds,
        defaultRole: defaultRole ? { ...defaultRole } : undefined,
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
        newMap[id] = prev[id] || departmentRoleOptions.find((r: Role) => r.name.trim().toUpperCase() === 'STAFF')?.id || '';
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
              {departmentOptions.map((opt: any) => (
                <label key={opt.value} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedDepartments.includes(opt.value)}
                    onChange={e => {
                      if (e.target.checked) {
                        setSelectedDepartments(prev => [...prev, opt.value]);
                        setDepartmentRolesMap(prev => ({ ...prev, [opt.value]: departmentRoleOptions.find((r: Role) => r.name.trim().toUpperCase() === 'STAFF')?.id || '' }));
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
                const dept = departments.find((d: Department) => d.id === deptId);
                return dept ? (
                  <div key={dept.id} className="flex items-center gap-4">
                    <span className="font-medium text-gray-800 w-40">{dept.name}</span>
                    <Select
                      value={departmentRolesMap[dept.id] || departmentRoleOptions.find((r: Role) => r.name.trim().toUpperCase() === 'STAFF')?.id || ''}
                      onValueChange={roleId => handleDepartmentRoleChange(dept.id, roleId)}
                    >
                      <SelectTrigger className="w-40 border-gray-300 focus:ring-cyan-500">
                        <SelectValue placeholder="Select role..." />
                      </SelectTrigger>
                      <SelectContent>
                        {departmentRoleOptions.filter(Boolean).map((role: Role) => (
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
              {roles
                .filter((role: Role) => isTenantScopedRole(role))
                .filter((role: Role, idx: number, arr: Role[]) =>
                  arr.findIndex((r: Role) => r.name.trim().toUpperCase() === role.name.trim().toUpperCase()) === idx
                )
                .map((role: Role) => (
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
          {/* Default Role Selection UI (unified for both types) */}
          <div>
            <div className="mb-2 flex items-center gap-4">
              <Label className="text-gray-700">Default Role <span className="text-red-500">*</span></Label>
              <span className="text-gray-400 text-xs">(Choose one from assigned roles)</span>
            </div>
            <RadioGroup
              value={defaultRole ? (defaultRole.type === 'userRole' ? `userRole:${defaultRole.id}` : `userDepartmentRole:${defaultRole.id}:${defaultRole.departmentId}`) : ''}
              onValueChange={(val: string) => {
                if (!val) return setDefaultRole(null);
                const [type, id, departmentId] = val.split(':');
                if (type === 'userRole') {
                  setDefaultRole({ id, type: 'userRole' });
                } else {
                  setDefaultRole({ id, type: 'userDepartmentRole', departmentId });
                }
                setDefaultRoleError(null);
              }}
              className="flex flex-col gap-2"
            >
              {/* Institution roles */}
              {roles.filter((r: Role) => tenantRoleIds.includes(r.id)).map((role: Role) => (
                <RadioGroupItem
                  key={`userRole:${role.id}`}
                  value={`userRole:${role.id}`}
                  className="flex items-center gap-2"
                >
                  <span className="font-medium text-gray-800">{role.name}</span>
                  <span className="ml-2 text-xs text-cyan-600">Institution Role</span>
                </RadioGroupItem>
              ))}
              {/* Department roles */}
              {selectedDepartments.map(deptId => {
                const dept = departments.find((d: Department) => d.id === deptId);
                const role = roles.find((r: Role) => r.id === departmentRolesMap[deptId]);
                if (!dept || !role) return null;
                return (
                  <RadioGroupItem
                    key={`userDepartmentRole:${role.id}:${dept.id}`}
                    value={`userDepartmentRole:${role.id}:${dept.id}`}
                    className="flex items-center gap-2"
                  >
                    <span className="font-medium text-gray-800">{role.name}</span>
                    <span className="ml-2 text-xs text-cyan-600">Department Role</span>
                    <span className="ml-2 text-xs text-gray-500">({dept.name})</span>
                  </RadioGroupItem>
                );
              })}
              {assignedRoles.length === 0 && (
                <div className="text-gray-500 text-sm">Assign at least one role to set a default.</div>
              )}
            </RadioGroup>
            {defaultRoleError && <div className="text-red-500 text-xs mt-1">{defaultRoleError}</div>}
          </div>
          <Separator className="my-2" />
          <div className="bg-gray-50 rounded-lg p-4 mt-2">
            <div className="font-semibold text-gray-700 mb-2">Summary</div>
            <div className="text-sm text-gray-700">
              <div><b>Departments:</b> {selectedDepartments.map(deptId => {
                const dept = departments.find((d: Department) => d.id === deptId);
                const role = roles.find((r: Role) => r.id === departmentRolesMap[deptId]) || departmentRoleOptions.find((r: Role) => r.name.trim().toUpperCase() === 'STAFF');
                return dept && role && role.name ? `${dept.name} (${role.name})` : null;
              }).filter(Boolean).join(', ') || 'None'}</div>
              <div><b>Tenant Roles:</b> {tenantRoleIds.map(id => roles.find((r: Role) => r.id === id)?.name).filter(Boolean).join(', ') || 'None'}</div>
              <div><b>Default Role:</b> {defaultRole ? (defaultRole.type === 'userRole' ? (roles.find((r: Role) => r.id === defaultRole.id)?.name || ((user as any)?.userRoles?.find((ur: any) => ur.id === defaultRole.id)?.name) || 'Unknown') : (() => {
                const foundUdr = (user as any)?.userDepartmentRoles?.find((udr: any) => udr.role?.id === defaultRole.id && udr.department?.id === defaultRole.departmentId);
                if (foundUdr) return `${foundUdr.role?.name ?? ''}${foundUdr.department ? ` (${foundUdr.department.name})` : ''}`;
                // Fallback: try to find in roles and departments
                const fallbackRole = roles.find((r: Role) => r.id === defaultRole.id);
                const fallbackDept = departments.find((d: Department) => d.id === defaultRole.departmentId);
                return fallbackRole && fallbackDept ? `${fallbackRole.name} (${fallbackDept.name})` : 'Unknown';
              })()) : 'None'}</div>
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