import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { X, Save, Plus, Shield, Crown, Users, Building, Loader2, CheckCircle, Edit, Check } from 'lucide-react';
import { CreateUserData, User } from '../../types/user.types';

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

interface UserFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (userData: CreateUserData | any) => Promise<User | void>;
  departments: FlexibleDepartment[];
  roles: FlexibleRole[];
  loading?: boolean;
  user?: User | null;
}

export function UserFormModal({ 
  isOpen, 
  onClose, 
  onSubmit, 
  departments, 
  roles, 
  loading = false,
  user = null
}: UserFormModalProps) {
  const [selectedDepartment, setSelectedDepartment] = useState<string>('');
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const [defaultRoleId, setDefaultRoleId] = useState<string>('');
  const [isEditMode, setIsEditMode] = useState(false);

  const { register, handleSubmit, formState: { errors }, reset, setValue } = useForm<CreateUserData>({
    defaultValues: {
      email: '',
      firstName: '',
      lastName: '',
      departmentId: '',
      roleIds: [],
      defaultRoleId: '',
      password: ''
    }
  });

  // Find STAFF role
  const staffRole = roles.find(role => role.name === 'STAFF');

  // Debug logging for departments and roles
  useEffect(() => {
    console.log('UserFormModal - Departments updated:', {
      departmentsCount: departments.length,
      departments: departments.map(d => ({ id: d.id, name: d.name, code: d.code }))
    });
  }, [departments]);

  useEffect(() => {
    console.log('UserFormModal - Roles updated:', {
      rolesCount: roles.length,
      roles: roles.map(r => ({ id: r.id, name: r.name, description: r.description }))
    });
  }, [roles]);

  // Log when modal opens/closes
  useEffect(() => {
    console.log('UserFormModal - Modal state changed:', {
      isOpen,
      departmentsCount: departments.length,
      rolesCount: roles.length,
      user: user ? { id: user.id, name: `${user.firstName} ${user.lastName}` } : null
    });
  }, [isOpen, departments.length, roles.length, user]);

  // Initialize form when user prop changes
  useEffect(() => {
    console.log('UserFormModal - User prop changed:', {
      user: user ? { id: user.id, name: `${user.firstName} ${user.lastName}`, email: user.email } : null,
      isEditMode: !!user,
      departmentsCount: departments.length,
      rolesCount: roles.length
    });

    if (user) {
      setIsEditMode(true);
      setValue('firstName', user.firstName || '');
      setValue('lastName', user.lastName || '');
      setValue('email', user.email || '');
      
      // Set current roles
      const currentRoleIds = [
        ...(user.userRoles?.map(ur => ur.roleId) || []),
        ...(user.userDepartmentRoles?.map(udr => udr.roleId) || [])
      ];
      setSelectedRoles(currentRoleIds);
      
      // Set default role
      const defaultRole = user.defaultRole || user.userRoles?.find(ur => ur.isDefault)?.role || user.userDepartmentRoles?.find(udr => udr.isDefault)?.role;
      if (defaultRole) {
        setDefaultRoleId(defaultRole.id);
      }
      
      // Set primary department
      const primaryDept = user.userDepartmentRoles?.find(udr => udr.isPrimaryDepartment);
      if (primaryDept) {
        setSelectedDepartment(primaryDept.departmentId);
        setValue('departmentId', primaryDept.departmentId);
      }
    } else {
      setIsEditMode(false);
      reset();
      setSelectedRoles([]);
      setDefaultRoleId('');
      setSelectedDepartment('');
    }
  }, [user, setValue, reset, departments.length, roles.length]);

  // Handle department selection
  const handleDepartmentChange = (departmentId: string) => {
    console.log('Department selected:', departmentId);
    setSelectedDepartment(departmentId);
    setValue('departmentId', departmentId);
    
    // Auto-assign STAFF role for new users
    if (!isEditMode && staffRole) {
      console.log('Auto-assigning STAFF role:', staffRole.id);
      const newRoles = [staffRole.id];
      setSelectedRoles(newRoles);
      setDefaultRoleId(staffRole.id);
    }
  };

  // Handle role selection with card-based UI
  const handleRoleToggle = (roleId: string) => {
    console.log('Role toggle:', roleId);
    setSelectedRoles(prev => {
      if (prev.includes(roleId)) {
        const newRoles = prev.filter(id => id !== roleId);
        // If we're removing the default role, set the first remaining role as default
        if (defaultRoleId === roleId && newRoles.length > 0) {
          setDefaultRoleId(newRoles[0]);
        } else if (newRoles.length === 0) {
          setDefaultRoleId('');
        }
        return newRoles;
      } else {
        const newRoles = [...prev, roleId];
        // If no default role is set, set this as default
        if (!defaultRoleId) {
          setDefaultRoleId(roleId);
        }
        return newRoles;
      }
    });
  };

  // Update default role when selected roles change
  useEffect(() => {
    if (selectedRoles.length > 0 && !selectedRoles.includes(defaultRoleId)) {
      setDefaultRoleId(selectedRoles[0]);
    }
  }, [selectedRoles, defaultRoleId]);

  const handleFormSubmit = async (data: CreateUserData) => {
    console.log('Submitting form with data:', {
      ...data,
      departmentId: selectedDepartment,
      roleIds: selectedRoles,
      defaultRoleId
    });
    
    try {
      if (isEditMode && user) {
        const updateData = {
          userId: user.id,
          basicInfo: {
            firstName: data.firstName,
            lastName: data.lastName,
            email: data.email,
            departmentId: selectedDepartment
          },
          roleUpdates: {
            addRoles: selectedRoles.map(roleId => ({
              roleId,
              isDefault: roleId === defaultRoleId
            })),
            setDefaultRole: defaultRoleId
          },
          departmentUpdates: {
            addDepartments: selectedDepartment ? [{
              departmentId: selectedDepartment,
              roleId: defaultRoleId,
              isPrimary: true,
              isDefault: true
            }] : []
          }
        };
        await onSubmit(updateData);
      } else {
        const userData = {
          ...data,
          departmentId: selectedDepartment,
          roleIds: selectedRoles,
          defaultRoleId,
          password: data.password
        };
        await onSubmit(userData);
      }
      
      toast.success(isEditMode ? 'User updated successfully!' : 'User created successfully!');
      onClose();
    } catch (error: any) {
      toast.error(error.message || 'Failed to save user');
    }
  };

  const handleClose = () => {
    reset();
    setSelectedRoles([]);
    setDefaultRoleId('');
    setSelectedDepartment('');
    setIsEditMode(false);
    onClose();
  };

  // Get available roles (excluding STAFF if it's already auto-assigned)
  const availableRoles = roles.filter(role => role.name !== 'STAFF');

  // Get all selected roles for display
  const selectedRoleObjects = selectedRoles.map(roleId => roles.find(r => r.id === roleId)).filter(Boolean);

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isEditMode ? <Edit className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
            {isEditMode ? 'Edit User' : 'Create New User'}
          </DialogTitle>
          <button onClick={handleClose} className="absolute right-4 top-4 text-gray-400 hover:text-gray-600">
            <X className="h-4 w-4" />
          </button>
        </DialogHeader>

        {/* Show loading state if departments or roles are not loaded */}
        {departments.length === 0 || roles.length === 0 ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-2" />
              <p className="text-gray-600">
                Loading departments and roles...
                <br />
                <span className="text-sm text-gray-500">
                  Departments: {departments.length} | Roles: {roles.length}
                </span>
              </p>
            </div>
          </div>
        ) : (

        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Basic Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="firstName">First Name *</Label>
                  <Input
                    id="firstName"
                    {...register('firstName', { required: 'First name is required' })}
                    placeholder="Enter first name"
                  />
                  {errors.firstName && (
                    <p className="text-red-500 text-sm mt-1">{errors.firstName.message}</p>
                  )}
                </div>
                <div>
                  <Label htmlFor="lastName">Last Name *</Label>
                  <Input
                    id="lastName"
                    {...register('lastName', { required: 'Last name is required' })}
                    placeholder="Enter last name"
                  />
                  {errors.lastName && (
                    <p className="text-red-500 text-sm mt-1">{errors.lastName.message}</p>
                  )}
                </div>
              </div>
              <div>
                <Label htmlFor="email">Email Address *</Label>
                <Input
                  id="email"
                  type="email"
                  {...register('email', { 
                    required: 'Email is required',
                    pattern: {
                      value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                      message: 'Invalid email address'
                    }
                  })}
                  placeholder="Enter email address"
                />
                {errors.email && (
                  <p className="text-red-500 text-sm mt-1">{errors.email.message}</p>
                )}
              </div>
              {!isEditMode && (
                <div>
                  <Label htmlFor="password">Password *</Label>
                  <Input
                    id="password"
                    type="password"
                    {...register('password', { 
                      required: 'Password is required',
                      minLength: {
                        value: 6,
                        message: 'Password must be at least 6 characters'
                      }
                    })}
                    placeholder="Enter password"
                  />
                  {errors.password && (
                    <p className="text-red-500 text-sm mt-1">{errors.password.message}</p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Department Assignment */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building className="h-5 w-5" />
                Department Assignment
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div>
                <Label htmlFor="department">Primary Department *</Label>
                <Select value={selectedDepartment} onValueChange={handleDepartmentChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a department" />
                  </SelectTrigger>
                  <SelectContent>
                    {departments.map((department) => (
                      <SelectItem key={department.id} value={department.id}>
                        <div className="flex items-center gap-2">
                          <Building className="h-4 w-4" />
                          {department.name}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {selectedDepartment && staffRole && !isEditMode && (
                  <div className="mt-2 p-2 bg-blue-50 rounded-md">
                    <p className="text-sm text-blue-700">
                      <Shield className="h-4 w-4 inline mr-1" />
                      STAFF role will be automatically assigned
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Role Assignment */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Role Assignment
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Show auto-assigned STAFF role */}
              {selectedDepartment && staffRole && selectedRoles.includes(staffRole.id) && (
                <div className="p-3 bg-green-50 border border-green-200 rounded-md">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Shield className="h-4 w-4 text-green-600" />
                      <span className="font-medium text-green-800">STAFF</span>
                      <Badge variant="secondary" className="text-xs">Auto-assigned</Badge>
                    </div>
                    <span className="text-sm text-green-600">Automatically assigned to department</span>
                  </div>
                </div>
              )}

              {/* Selected Roles Display */}
              {selectedRoles.length > 0 && (
                <div>
                  <Label className="text-base font-medium">Selected Roles ({selectedRoles.length})</Label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-2">
                    {selectedRoleObjects.map((role) => (
                      <div 
                        key={role?.id} 
                        className={`p-3 border rounded-lg cursor-pointer transition-all ${
                          defaultRoleId === role?.id 
                            ? 'border-blue-500 bg-blue-50' 
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                        onClick={() => setDefaultRoleId(role?.id || '')}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Shield className="h-4 w-4" />
                            <span className="font-medium">{role?.name}</span>
                            {role?.name === 'STAFF' && selectedDepartment && (
                              <Badge variant="secondary" className="text-xs">Auto-assigned</Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            {defaultRoleId === role?.id && (
                              <Badge variant="default" className="text-xs">Default</Badge>
                            )}
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="h-6 w-6 p-0"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRoleToggle(role?.id || '');
                              }}
                            >
                              <X className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                        {role?.description && (
                          <p className="text-sm text-gray-500 mt-1">{role.description}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Available Roles */}
              <div>
                <Label className="text-base font-medium">Available Roles</Label>
                <p className="text-sm text-gray-600 mb-3">Click to add additional roles</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {availableRoles
                    .filter(role => !selectedRoles.includes(role.id))
                    .map((role) => (
                      <div 
                        key={role.id} 
                        className="p-3 border border-gray-200 rounded-lg cursor-pointer hover:border-blue-300 hover:bg-blue-50 transition-all"
                        onClick={() => handleRoleToggle(role.id)}
                      >
                        <div className="flex items-center gap-2">
                          <Shield className="h-4 w-4" />
                          <span className="font-medium">{role.name}</span>
                          <Badge variant="outline" className="text-xs">{role.roleScope || 'tenant'}</Badge>
                        </div>
                        {role.description && (
                          <p className="text-sm text-gray-500 mt-1">{role.description}</p>
                        )}
                      </div>
                    ))}
                </div>
                {availableRoles.filter(role => !selectedRoles.includes(role.id)).length === 0 && (
                  <p className="text-gray-500 text-center py-4">All available roles are selected</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Default Role Selection */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Crown className="h-5 w-5" />
                Default Role
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div>
                <Label htmlFor="defaultRole">Default Role *</Label>
                <p className="text-sm text-gray-600 mb-3">
                  This role will be used as the default when the user logs in. Click on any selected role above to set it as default.
                </p>
                <Select value={defaultRoleId} onValueChange={setDefaultRoleId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select default role" />
                  </SelectTrigger>
                  <SelectContent>
                    {selectedRoleObjects.map((role) => (
                      <SelectItem key={role?.id} value={role?.id || ''}>
                        <div className="flex items-center gap-2">
                          <Shield className="h-4 w-4" />
                          {role?.name}
                          {role?.name === 'STAFF' && selectedDepartment && (
                            <Badge variant="secondary" className="text-xs">Auto-assigned</Badge>
                          )}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {!defaultRoleId && selectedRoles.length > 0 && (
                  <p className="text-red-500 text-sm mt-1">Please select a default role</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Form Actions */}
          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading || !selectedDepartment || selectedRoles.length === 0 || !defaultRoleId}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {isEditMode ? 'Updating...' : 'Creating...'}
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  {isEditMode ? 'Update User' : 'Create User'}
                </>
              )}
            </Button>
          </div>
        </form>
        )}
      </DialogContent>
    </Dialog>
  );
} 