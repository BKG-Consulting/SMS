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
import { X, Save, Plus, Shield, Crown, Users, Building } from 'lucide-react';
import { CreateUserData, Department, Role, User } from '../../types/user.types';

interface UserFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (userData: CreateUserData) => Promise<User | void>;
  departments: Department[];
  roles: Role[];
  loading?: boolean;
}

export function UserFormModal({ 
  isOpen, 
  onClose, 
  onSubmit, 
  departments, 
  roles, 
  loading = false 
}: UserFormModalProps) {
  const [selectedDepartment, setSelectedDepartment] = useState<string>('');
  const [selectedRoles, setSelectedRoles] = useState<Set<string>>(new Set());
  const [defaultRoleId, setDefaultRoleId] = useState<string>('');
  const [showHODWarning, setShowHODWarning] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const { register, handleSubmit, formState: { errors }, reset, watch, setValue } = useForm<CreateUserData>({
    defaultValues: {
      email: '',
      firstName: '',
      lastName: '',
      departmentId: '',
      roleIds: [],
      defaultRoleId: ''
    }
  });

  const watchedDepartmentId = watch('departmentId');

  // Filter roles by scope
  const additionalRoles = roles.filter(role => role.name !== 'STAFF'); // All roles except STAFF
  const hodRoles = roles.filter(role => role.name === 'HOD' || role.name === 'HOD_AUDITOR' || role.name === 'HOD AUDITOR');

  // Check if selected roles include HOD roles
  const hasHODRole = Array.from(selectedRoles).some(roleId => {
    const role = roles.find(r => r.id === roleId);
    return role?.name === 'HOD' || role?.name === 'HOD_AUDITOR' || role?.name === 'HOD AUDITOR';
  });

  // Get the specific HOD role that's selected
  const selectedHODRole = Array.from(selectedRoles).find(roleId => {
    const role = roles.find(r => r.id === roleId);
    return role?.name === 'HOD' || role?.name === 'HOD_AUDITOR' || role?.name === 'HOD AUDITOR';
  });

  // Check if department already has HOD
  const departmentHasHOD = selectedDepartment && departments.find(d => d.id === selectedDepartment)?.hodId;

  // Debug logging
  console.log('UserFormModal state:', {
    selectedRoles: Array.from(selectedRoles),
    selectedRolesSize: selectedRoles.size,
    defaultRoleId,
    selectedDepartment,
    hasHODRole,
    selectedHODRole,
    departmentHasHOD
  });

  useEffect(() => {
    if (hasHODRole && departmentHasHOD) {
      setShowHODWarning(true);
    } else {
      setShowHODWarning(false);
    }
  }, [hasHODRole, departmentHasHOD]);

  const handleDepartmentChange = (departmentId: string) => {
    setSelectedDepartment(departmentId);
    setValue('departmentId', departmentId);
    
    // Automatically add STAFF role for the department
    const staffRole = roles.find(role => role.name === 'STAFF');
    if (staffRole) {
      setSelectedRoles(prev => {
        const newSet = new Set(prev);
        newSet.add(staffRole.id);
        return newSet;
      });
      setDefaultRoleId(staffRole.id);
    }
  };

  const handleRoleToggle = (roleId: string) => {
    console.log('Role toggle clicked for roleId:', roleId);
    setSelectedRoles(prev => {
      const newSet = new Set(prev);
      if (newSet.has(roleId)) {
        newSet.delete(roleId);
        console.log('Removed role:', roleId);
        // If removing default role, clear default
        if (defaultRoleId === roleId) {
          setDefaultRoleId('');
        }
      } else {
        newSet.add(roleId);
        console.log('Added role:', roleId);
        // If no default role set, make this the default
        if (!defaultRoleId) {
          setDefaultRoleId(roleId);
        }
      }
      console.log('Updated selectedRoles:', Array.from(newSet));
      return newSet;
    });
  };

  const handleFormSubmit = async (data: CreateUserData) => {
    if (showHODWarning) {
      const confirmed = confirm(
        'This department already has an HOD. Assigning another HOD role will replace the current HOD. Continue?'
      );
      if (!confirmed) return;
    }

    try {
      // Prepare user data
      const userData: CreateUserData = {
        ...data,
        departmentId: selectedDepartment,
        roleIds: Array.from(selectedRoles),
        defaultRoleId,
        // Password is always required
        password: data.password
      };

      // If user has HOD, HOD_AUDITOR, or HOD AUDITOR role and is assigned to a department,
      // they will automatically become the HOD for that department
      if (hasHODRole && selectedDepartment) {
        const hodRole = roles.find(r => r.id === selectedHODRole);
        console.log('User will become HOD for department:', {
          departmentId: selectedDepartment,
          departmentName: departments.find(d => d.id === selectedDepartment)?.name,
          hodRole: hodRole?.name
        });
      }

      await onSubmit(userData);
      reset();
      setSelectedRoles(new Set());
      setDefaultRoleId('');
      setSelectedDepartment('');
      setShowHODWarning(false);
      onClose();
    } catch (error: any) {
      toast.error(error.message || 'Failed to create user');
    }
  };

  const handleClose = () => {
    reset();
    setSelectedRoles(new Set());
    setDefaultRoleId('');
    setSelectedDepartment('');
    setShowHODWarning(false);
    setShowPassword(false);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Plus className="h-5 w-5" />
            Create New User
          </DialogTitle>
          <button
            onClick={handleClose}
            className="absolute right-4 top-4 text-gray-400 hover:text-gray-600"
          >
            <X className="h-4 w-4" />
          </button>
        </DialogHeader>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
          {/* Basic Information */}
          <div>
            <h3 className="text-lg font-semibold text-gray-700 mb-4">Basic Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="firstName" className="text-sm font-medium">
                  First Name *
                </Label>
                <Input
                  id="firstName"
                  {...register('firstName', { required: 'First name is required' })}
                  placeholder="John"
                  className="mt-1"
                />
                {errors.firstName && (
                  <p className="text-red-500 text-sm mt-1">{errors.firstName.message}</p>
                )}
              </div>

              <div>
                <Label htmlFor="lastName" className="text-sm font-medium">
                  Last Name *
                </Label>
                <Input
                  id="lastName"
                  {...register('lastName', { required: 'Last name is required' })}
                  placeholder="Doe"
                  className="mt-1"
                />
                {errors.lastName && (
                  <p className="text-red-500 text-sm mt-1">{errors.lastName.message}</p>
                )}
              </div>

              <div className="md:col-span-2">
                <Label htmlFor="email" className="text-sm font-medium">
                  Email Address *
                </Label>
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
                  placeholder="john.doe@institution.com"
                  className="mt-1"
                />
                {errors.email && (
                  <p className="text-red-500 text-sm mt-1">{errors.email.message}</p>
                )}
              </div>

              {/* Password Section */}
              <div className="md:col-span-2">
                <div className="space-y-3">
                  <div className="relative">
                    <Label htmlFor="password" className="text-sm font-medium">
                      Password *
                    </Label>
                    <div className="relative">
                      <Input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        {...register('password', {
                          required: 'Password is required',
                          minLength: {
                            value: 8,
                            message: 'Password must be at least 8 characters'
                          },
                          pattern: {
                            value: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/,
                            message: 'Password must contain uppercase, lowercase, number, and special character'
                          }
                        })}
                        placeholder="Enter secure password"
                        className="mt-1 pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        {showPassword ? "Hide" : "Show"}
                      </button>
                    </div>
                    {errors.password && (
                      <p className="text-red-500 text-sm mt-1">{errors.password.message}</p>
                    )}
                  </div>
                  
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                    <h4 className="text-sm font-medium text-blue-800 mb-2">Password Requirements:</h4>
                    <ul className="text-xs text-blue-700 space-y-1">
                      <li>• At least 8 characters long</li>
                      <li>• One uppercase letter (A-Z)</li>
                      <li>• One lowercase letter (a-z)</li>
                      <li>• One number (0-9)</li>
                      <li>• One special character (@$!%*?&)</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Department Assignment */}
          <div>
            <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center gap-2">
              <Building className="h-5 w-5 text-blue-600" />
              Department Assignment
            </h3>
            <div>
              <Label className="text-sm font-medium">Department *</Label>
              <Select 
                value={selectedDepartment} 
                onValueChange={handleDepartmentChange}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select a department" />
                </SelectTrigger>
                <SelectContent>
                  {departments.map((department) => (
                    <SelectItem key={department.id} value={department.id}>
                      <div className="flex items-center justify-between w-full">
                        <span>{department.name}</span>
                        {department.hodId && (
                          <Badge variant="outline" className="text-xs ml-2">
                            Has HOD
                          </Badge>
                        )}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {/* Validation messages for required fields */}
              {!selectedDepartment && (
                <p className="text-red-500 text-sm mt-1">Department is required</p>
              )}
              {selectedRoles.size === 0 && (
                <p className="text-red-500 text-sm mt-1">At least one role is required</p>
              )}
              {!defaultRoleId && (
                <p className="text-red-500 text-sm mt-1">Default role is required</p>
              )}
              <p className="text-xs text-gray-500 mt-1">
                User will automatically be enrolled as STAFF in this department
              </p>
            </div>
          </div>

          {/* HOD Warning */}
          {showHODWarning && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
              <div className="flex items-center gap-2">
                <Crown className="h-4 w-4 text-amber-600" />
                <span className="text-sm font-medium text-amber-800">
                  HOD Assignment Warning
                </span>
              </div>
              <p className="text-xs text-amber-600 mt-1">
                This department already has an HOD. Assigning another HOD role will replace the current HOD.
              </p>
            </div>
          )}

          {/* Additional Role Assignment */}
          <div>
            <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center gap-2">
              <Shield className="h-5 w-5 text-green-600" />
              Assign Additional Roles
            </h3>
            
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Crown className="h-4 w-4 text-purple-600" />
                  Additional Roles
                </CardTitle>
                <p className="text-sm text-gray-600">
                  Assign additional roles beyond the default STAFF role
                </p>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {additionalRoles.map((role) => (
                    <div key={role.id} className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-gray-50">
                      <input
                        type="checkbox"
                        checked={selectedRoles.has(role.id)}
                        onChange={(e) => {
                          console.log('Checkbox clicked for role:', role.name, 'Event:', e);
                          handleRoleToggle(role.id);
                        }}
                        className="h-4 w-4 rounded border border-gray-300"
                      />
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{role.name}</span>
                          <Badge variant="outline" className="text-xs">
                            {role.roleScope}
                            </Badge>
                        </div>
                        {role.description && (
                          <p className="text-xs text-gray-600 mt-1">{role.description}</p>
                        )}
                        {/* Special note for HOD roles */}
                        {(role.name === 'HOD' || role.name === 'HOD_AUDITOR' || role.name === 'HOD AUDITOR') && selectedDepartment && (
                          <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded text-xs text-blue-700">
                            <strong>Note:</strong> This user will automatically become the HOD for {departments.find(d => d.id === selectedDepartment)?.name}
                        </div>
                        )}
                      </div>
                      {defaultRoleId === role.id && (
                        <Badge variant="secondary" className="text-xs">Default</Badge>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Default Role Selection */}
          {selectedRoles.size > 0 && (
            <div>
              <h3 className="text-lg font-semibold text-gray-700 mb-4">Default Role</h3>
              <p className="text-sm text-gray-600 mb-3">
                Select the default role for this user. This will be used for routing and primary permissions.
              </p>
              <Select value={defaultRoleId} onValueChange={setDefaultRoleId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select default role" />
                </SelectTrigger>
                <SelectContent>
                  {Array.from(selectedRoles).map((roleId) => {
                    const role = roles.find(r => r.id === roleId);
                    return role ? (
                      <SelectItem key={roleId} value={roleId}>
                        <div className="flex items-center gap-2">
                          <span>{role.name}</span>
                          <Badge variant="outline" className="text-xs">
                            {role.roleScope}
                          </Badge>
                        </div>
                      </SelectItem>
                    ) : null;
                  })}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Summary */}
          {selectedRoles.size > 0 && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="text-sm font-medium text-blue-800 mb-2">Role Summary</h4>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span>Department:</span>
                  <span className="font-medium">
                    {departments.find(d => d.id === selectedDepartment)?.name || 'Not selected'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span>Base Role:</span>
                  <Badge variant="secondary">STAFF (Auto-assigned)</Badge>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span>Additional Roles:</span>
                  <div className="flex gap-1 flex-wrap justify-end">
                    {Array.from(selectedRoles).map((roleId) => {
                      const role = roles.find(r => r.id === roleId);
                      return role ? (
                        <Badge key={roleId} variant="outline" className="text-xs">
                          {role.name}
                        </Badge>
                      ) : null;
                    })}
                  </div>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span>Default Role:</span>
                  <span className="font-medium">
                    {roles.find(r => r.id === defaultRoleId)?.name || 'STAFF'}
                  </span>
                </div>
                {hasHODRole && selectedDepartment && (
                  <div className="flex items-center justify-between text-sm">
                    <span>HOD Assignment:</span>
                    <div className="flex items-center gap-2">
                      <Badge variant="destructive">
                        Will become HOD of {departments.find(d => d.id === selectedDepartment)?.name}
                      </Badge>
                      {selectedHODRole && (
                        <span className="text-xs text-gray-600">
                          (via {roles.find(r => r.id === selectedHODRole)?.name} role)
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Footer */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading || !selectedDepartment || selectedRoles.size === 0 || !defaultRoleId}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {loading ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Creating...
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Save className="h-4 w-4" />
                  Create User
                </div>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
} 