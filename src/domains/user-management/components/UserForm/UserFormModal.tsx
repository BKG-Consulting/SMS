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
import { X, Save, Plus, Shield, Crown, Users, Building, Loader2, CheckCircle, Edit } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { CreateUserData, Department, Role, User } from '../../types/user.types';

interface UserFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (userData: CreateUserData | any) => Promise<User | void>;
  departments: Department[];
  roles: Role[];
  loading?: boolean;
  user?: User | null; // For editing existing users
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
  const [selectedRoles, setSelectedRoles] = useState<Set<string>>(new Set());
  const [defaultRoleId, setDefaultRoleId] = useState<string>('');
  const [showHODWarning, setShowHODWarning] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);

  const { register, handleSubmit, formState: { errors }, reset, watch, setValue, unregister } = useForm<CreateUserData>({
    defaultValues: {
      email: '',
      firstName: '',
      lastName: '',
      departmentId: '',
      roleIds: [],
      defaultRoleId: '',
      password: '' // Add password to default values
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
  const departmentHasHOD = selectedDepartment && Array.isArray(departments) && departments.find(d => d.id === selectedDepartment)?.hodId;

  // Initialize form when user prop changes
  useEffect(() => {
    if (user) {
      setIsEditMode(true);
      setValue('firstName', user.firstName || '');
      setValue('lastName', user.lastName || '');
      setValue('email', user.email || '');
      
      // Set current roles
      const currentRoleIds = new Set([
        ...(user.userRoles?.map(ur => ur.roleId) || []),
        ...(user.userDepartmentRoles?.map(udr => udr.roleId) || [])
      ]);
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
      
      // Unregister password field in edit mode
      unregister('password');
    } else {
      setIsEditMode(false);
      reset();
      setSelectedRoles(new Set());
      setDefaultRoleId('');
      setSelectedDepartment('');
      setShowHODWarning(false);
      setShowPassword(false);
    }
  }, [user, setValue, reset, unregister]);

  // Debug logging
  console.log('UserFormModal state:', {
    isEditMode,
    selectedRoles: Array.from(selectedRoles),
    selectedRolesSize: selectedRoles.size,
    defaultRoleId,
    selectedDepartment,
    hasHODRole,
    selectedHODRole,
    departmentHasHOD,
    user: user?.id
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
    
    // Automatically add STAFF role for the department if not in edit mode
    if (!isEditMode) {
    const staffRole = roles.find(role => role.name === 'STAFF');
    if (staffRole) {
      setSelectedRoles(prev => {
        const newSet = new Set(prev);
        newSet.add(staffRole.id);
        return newSet;
      });
      setDefaultRoleId(staffRole.id);
      }
    }
  };

  const handleRoleToggle = (roleId: string) => {
    console.log('handleRoleToggle called with roleId:', roleId);
    setSelectedRoles(prev => {
      const newSet = new Set(prev);
      if (newSet.has(roleId)) {
        newSet.delete(roleId);
        console.log('Removed role:', roleId);
      } else {
        newSet.add(roleId);
        console.log('Added role:', roleId);
      }
      return newSet;
    });
  };

  // Handle default role logic in a separate useEffect
  useEffect(() => {
    const rolesArray = Array.from(selectedRoles);
    if (rolesArray.length > 0 && !defaultRoleId) {
      // Set first role as default if no default is set
      setDefaultRoleId(rolesArray[0]);
      console.log('Auto-set default role to:', rolesArray[0]);
    } else if (rolesArray.length === 0) {
      // Clear default role if no roles are selected
      setDefaultRoleId('');
      console.log('Cleared default role - no roles selected');
    } else if (defaultRoleId && !rolesArray.includes(defaultRoleId)) {
      // If default role is not in selected roles, set first available as default
      setDefaultRoleId(rolesArray[0]);
      console.log('Reset default role to:', rolesArray[0]);
    }
  }, [selectedRoles, defaultRoleId]);

  const handleFormSubmit = async (data: CreateUserData) => {
    console.log('UserFormModal - handleFormSubmit called with data:', data);
    console.log('UserFormModal - Current state:', {
      isEditMode,
      selectedRoles: Array.from(selectedRoles),
      defaultRoleId,
      selectedDepartment,
      user: user?.id
    });
    
    try {
      if (isEditMode && user) {
        // Handle comprehensive update for existing user
        const updateData = {
          basicInfo: {
            firstName: data.firstName,
            lastName: data.lastName,
            email: data.email,
            departmentId: selectedDepartment
          },
          roleUpdates: {
            addRoles: Array.from(selectedRoles).map(roleId => ({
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
              isDefault: defaultRoleId ? true : false
            }] : []
          }
        };
        
        const submitData = { userId: user.id, ...updateData };
        console.log('UserFormModal - Submitting update data:', submitData);
        await onSubmit(submitData);
      } else {
        // Handle new user creation
        const userData = {
        ...data,
        departmentId: selectedDepartment,
        roleIds: Array.from(selectedRoles),
        defaultRoleId,
          // Password is always required for new users
        password: data.password
      };

      // If user has HOD, HOD_AUDITOR, or HOD AUDITOR role and is assigned to a department,
      // they will automatically become the HOD for that department
      if (hasHODRole && selectedDepartment) {
        const hodRole = roles.find(r => r.id === selectedHODRole);
        console.log('User will become HOD for department:', {
          departmentId: selectedDepartment,
          departmentName: Array.isArray(departments) ? departments.find(d => d.id === selectedDepartment)?.name : '',
          hodRole: hodRole?.name
        });
      }

      await onSubmit(userData);
      }
      
      // Show success state briefly before closing
      setShowSuccess(true);
      setTimeout(() => {
        setShowSuccess(false);
      reset();
      setSelectedRoles(new Set());
      setDefaultRoleId('');
      setSelectedDepartment('');
      setShowHODWarning(false);
      onClose();
      }, 1500);
    } catch (error: any) {
      toast.error(error.message || 'Failed to save user');
    }
  };

  const handleClose = () => {
    reset();
    setSelectedRoles(new Set());
    setDefaultRoleId('');
    setSelectedDepartment('');
    setShowHODWarning(false);
    setShowPassword(false);
    setIsEditMode(false);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isEditMode ? <Edit className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
            {isEditMode ? 'Edit User' : 'Create New User'}
          </DialogTitle>
          <button
            onClick={handleClose}
            className="absolute right-4 top-4 text-gray-400 hover:text-gray-600"
          >
            <X className="h-4 w-4" />
          </button>
        </DialogHeader>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6 relative">
          {/* Simple debug info */}
          {process.env.NODE_ENV === 'development' && (
            <div className="bg-gray-100 p-2 rounded text-xs mb-4">
              <div>Form Errors: {Object.keys(errors).length > 0 ? Object.keys(errors).join(', ') : 'None'}</div>
              <div>Button Disabled: {loading || !selectedDepartment || selectedRoles.size === 0 || !defaultRoleId ? 'Yes' : 'No'}</div>
            </div>
          )}
          {/* Loading State Overlay */}
          {loading && (
            <div className="absolute inset-0 bg-white/80 dark:bg-gray-900/80 flex items-center justify-center z-10 rounded-lg">
              <div className="text-center max-w-sm">
                <Users className="h-8 w-8 text-blue-600 mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-3">
                  {isEditMode ? 'Updating User' : 'Creating User'}
                </h3>
                <div className="space-y-3 text-left">
                  <div className="flex items-center gap-3">
                    <CheckCircle className="h-5 w-5 text-green-600" />
                    <p className="text-sm font-medium text-green-600">Validating form data</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
                    <p className="text-sm font-medium text-blue-600">
                      {isEditMode ? 'Updating user account' : 'Creating user account'}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="h-5 w-5 rounded-full border-2 border-gray-300" />
                    <p className="text-sm font-medium text-gray-500">Success!</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Success State Overlay */}
          {showSuccess && (
            <div className="absolute inset-0 bg-white/80 dark:bg-gray-900/80 flex items-center justify-center z-10 rounded-lg">
              <div className="text-center max-w-sm">
                <CheckCircle className="h-12 w-12 text-green-600 mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2 text-green-600">
                  {isEditMode ? 'User Updated Successfully!' : 'User Created Successfully!'}
                </h3>
                <p className="text-sm text-gray-600">
                  {isEditMode 
                    ? 'The user has been updated and will appear in the users list.'
                    : 'The new user has been created and will appear in the users list.'
                  }
                </p>
              </div>
            </div>
          )}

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
                  disabled={loading}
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
                  disabled={loading}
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
                  disabled={loading}
                />
                {errors.email && (
                  <p className="text-red-500 text-sm mt-1">{errors.email.message}</p>
                )}
              </div>

              {/* Password Section - Only for new users */}
              {!isEditMode && (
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
                          disabled={loading}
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
              )}
            </div>
          </div>

          {/* Department Assignment */}
          <div>
            <h3 className="text-lg font-semibold text-gray-700 mb-4">Department Assignment</h3>
            <div className="space-y-3">
            <div>
                <Label htmlFor="departmentId" className="text-sm font-medium">
                  Primary Department *
                </Label>
              <Select 
                value={selectedDepartment} 
                onValueChange={handleDepartmentChange}
                  disabled={loading}
              >
                  <SelectTrigger>
                  <SelectValue placeholder="Select a department" />
                </SelectTrigger>
                <SelectContent>
                  {Array.isArray(departments) ? departments.map((department) => (
                    <SelectItem key={department.id} value={department.id}>
                        <div className="flex items-center gap-2">
                          <Building className="h-4 w-4" />
                        <span>{department.name}</span>
                        {department.hodId && (
                            <Badge variant="outline" className="text-xs">Has HOD</Badge>
                        )}
                      </div>
                    </SelectItem>
                  )) : (
                    <SelectItem value="" disabled>
                      <div className="flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Loading departments...</span>
                      </div>
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
              </div>

              {showHODWarning && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                  <div className="flex items-center gap-2">
                    <Crown className="h-4 w-4 text-yellow-600" />
                    <h4 className="text-sm font-medium text-yellow-800">HOD Assignment Warning</h4>
                  </div>
                  <p className="text-sm text-yellow-700 mt-1">
                    This department already has an HOD. Assigning another HOD role may cause conflicts.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Role Assignment */}
          <div>
            <h3 className="text-lg font-semibold text-gray-700 mb-4">Role Assignment</h3>
            <div className="space-y-4">
              {/* Default Role Selection */}
              <div>
                <Label className="text-sm font-medium">Default Role *</Label>
                <Select
                  value={defaultRoleId}
                  onValueChange={setDefaultRoleId}
                  disabled={loading || selectedRoles.size === 0}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select default role" />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from(selectedRoles).map((roleId) => {
                      const role = roles.find(r => r.id === roleId);
                      return role ? (
                        <SelectItem key={roleId} value={roleId}>
              <div className="flex items-center gap-2">
                            <Shield className="h-4 w-4" />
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

              {/* Role Selection */}
          <div>
                <Label className="text-sm font-medium">Available Roles</Label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-2">
                  {additionalRoles.map((role) => (
                    <div
                      key={role.id}
                      className={`flex items-center gap-3 p-3 border rounded-lg cursor-pointer transition-colors ${
                        selectedRoles.has(role.id)
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                      onClick={() => handleRoleToggle(role.id)}
                    >
                      <Checkbox
                        checked={selectedRoles.has(role.id)}
                        onChange={(e) => {
                          handleRoleToggle(role.id);
                        }}
                        disabled={loading}
                      />
                      <div className="flex-1 cursor-pointer" onClick={() => handleRoleToggle(role.id)}>
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{role.name}</span>
                          <Badge variant="outline" className="text-xs">
                            {role.roleScope}
                            </Badge>
                        </div>
                        <div className="text-sm text-gray-500 mt-1">
                          {role.description || `${role.roleScope} role`}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                        </div>
            </div>
          </div>

          {/* Summary */}
          {selectedRoles.size > 0 && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="text-sm font-medium text-blue-800 mb-2">Role Summary</h4>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span>Department:</span>
                  <span className="font-medium">
                    {Array.isArray(departments) ? departments.find(d => d.id === selectedDepartment)?.name || 'Not selected' : 'Loading...'}
                  </span>
                </div>
                {!isEditMode && (
                <div className="flex items-center justify-between text-sm">
                  <span>Base Role:</span>
                  <Badge variant="secondary">STAFF (Auto-assigned)</Badge>
                </div>
                )}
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
                    {roles.find(r => r.id === defaultRoleId)?.name || 'Not set'}
                  </span>
                </div>
                {hasHODRole && selectedDepartment && (
                  <div className="flex items-center justify-between text-sm">
                    <span>HOD Assignment:</span>
                    <div className="flex items-center gap-2">
                      <Badge variant="destructive">
                        Will become HOD of {Array.isArray(departments) ? departments.find(d => d.id === selectedDepartment)?.name || 'Unknown Department' : 'Loading...'}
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
                  {isEditMode ? 'Updating...' : 'Creating...'}
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  {isEditMode ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                  {isEditMode ? 'Update User' : 'Create User'}
                </div>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
} 