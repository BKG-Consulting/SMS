import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Role } from '@/types/institution';
import { Switch } from '@/components/ui/switch';
import { X, Info, CheckCircle, AlertCircle, Building, ShieldCheck } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { buildApiUrl } from '@/config/api';
import { useAuthStore } from '@/store/authStore';
import { useOptimizedInstitutionStore } from '@/store/optimizedInstitutionStore';

interface PredefinedRole {
  name: string;
  description: string;
}

interface RoleFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: any) => Promise<void>;
  role?: Role;
}

export function EnhancedRoleFormModal({ isOpen, onClose, onSubmit, role }: RoleFormModalProps) {
  const { accessToken } = useAuthStore();
  const { selectors: { getAllRoles }, actions: { fetchRoles } } = useOptimizedInstitutionStore();
  const roles = getAllRoles();
  const [predefinedRoles, setPredefinedRoles] = useState<PredefinedRole[]>([]);
  const [selectedPredefinedRole, setSelectedPredefinedRole] = useState<string>('');
  const [isLoadingRoles, setIsLoadingRoles] = useState(false);
  const [usePredefinedRole, setUsePredefinedRole] = useState(false);
  const [duplicateError, setDuplicateError] = useState<string | null>(null);

  const { register, handleSubmit, formState: { errors }, reset, setValue, watch, getValues } = useForm({
    defaultValues: role || { 
      name: '', 
      description: '', 
      isDefault: false, 
      isRemovable: true,
      loginDestination: '',
      defaultContext: ''
    },
  });

  // Watch form values with proper typing
  const isDefault = watch('isDefault') as boolean;
  const isRemovable = watch('isRemovable') as boolean;
  const roleName = watch('name') as string;

  // All existing role names (case-insensitive, trimmed)
  const existingRoleNames = (roles || []).map((r: any) => r.name.trim().toLowerCase());

  // Check for duplicate role name
  useEffect(() => {
    if (!roleName) {
      setDuplicateError(null);
      return;
    }
    // Allow editing the same role (if editing)
    if (role && role.name.toLowerCase() === roleName.toLowerCase()) {
      setDuplicateError(null);
      return;
    }
    if (existingRoleNames.includes(roleName.toLowerCase())) {
      setDuplicateError('A role with this name already exists. Please choose a different name.');
    } else {
      setDuplicateError(null);
    }
  }, [roleName, existingRoleNames, role]);

  // Always refresh roles for the current tenant when the modal opens
  useEffect(() => {
    if (isOpen) {
      console.log('Modal opened, fetching fresh roles data...');
      // Force refresh roles data using optimized store
      fetchRoles({ force: true });
      fetchPredefinedRoles();
    }
  }, [isOpen, fetchRoles]);

  const fetchPredefinedRoles = async () => {
    setIsLoadingRoles(true);
    try {
      if (!accessToken) {
        console.error('No access token available');
        return;
      }
      const response = await fetch(buildApiUrl('/api/roles/available-roles'), {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      });
      if (response.ok) {
        const data = await response.json();
        setPredefinedRoles(data.availableRoles || []);
      } else {
        console.error('Failed to fetch predefined roles:', response.status, response.statusText);
      }
    } catch (error) {
      console.error('Failed to fetch predefined roles:', error);
    } finally {
      setIsLoadingRoles(false);
    }
  };

  // Handle predefined role selection
  const handlePredefinedRoleSelect = (roleName: string) => {
    setSelectedPredefinedRole(roleName);
    const selectedRole = predefinedRoles.find(r => r.name === roleName);
    if (selectedRole) {
      setValue('name', selectedRole.name);
      setValue('description', selectedRole.description);
    }
  };

  // Reset form when role changes
  useEffect(() => {
    reset(role || { 
      name: '', 
      description: '', 
      isDefault: false, 
      isRemovable: true,
      loginDestination: '',
      defaultContext: ''
    });
    setUsePredefinedRole(false);
    setSelectedPredefinedRole('');
    setDuplicateError(null);
  }, [role, reset]);

  const onFormSubmit = async (data: any) => {
    if (duplicateError) return;
    try {
      await onSubmit(data);
      reset();
      onClose();
    } catch (error: any) {
      // Try to extract the backend error message
      let msg = error?.message;
      if (!msg && error?.error?.message) msg = error.error.message;
      toast.error(msg || 'Failed to save role');
    }
  };

  // Check if current role name matches a predefined role
  const isPredefinedRole = predefinedRoles.some(r => r.name === roleName);
  const currentPredefinedRole = predefinedRoles.find(r => r.name === roleName);

  // Predefined roles that are already created (case-insensitive, trimmed)
  // Debug log for both lists
  console.log('Existing role names:', existingRoleNames);
  console.log('Predefined roles:', predefinedRoles.map(r => r.name));
  const predefinedRolesWithStatus = predefinedRoles.map(r => ({
    ...r,
    exists: existingRoleNames.includes(r.name.trim().toLowerCase()),
  }));

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent 
        className="fixed top-[50%] left-[50%] translate-x-[-50%] translate-y-[-50%] w-[95vw] max-w-[800px] max-h-[90vh] bg-white/95 backdrop-blur-xl rounded-2xl shadow-2xl p-0 overflow-hidden animate-fade-in flex flex-col z-[51]"
        style={{
          minHeight: 'min(600px, 90vh)',
          maxHeight: '90vh'
        }}
      >
        <div className="flex justify-between items-center px-6 pt-6 pb-2 border-b flex-shrink-0">
          <DialogTitle className="text-2xl font-bold text-gray-800">
            {role ? 'Edit Role' : 'Add Role'}
          </DialogTitle>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700 focus:outline-none" aria-label="Close">
            <X className="h-6 w-6" />
          </button>
        </div>
        <form onSubmit={handleSubmit(onFormSubmit)} className="flex flex-col flex-1 min-h-0">
          <div className="flex-1 overflow-y-auto modal-scroll-content px-6 py-4 space-y-6">
            {/* Tenant Context Information */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-center space-x-2">
                <Building className="h-5 w-5 text-blue-600" />
                <span className="text-sm font-medium text-blue-800">
                  Creating role for your institution
                </span>
              </div>
              <p className="text-xs text-blue-600 mt-1">
                This role will only be available to users in your institution and will inherit appropriate permissions automatically.
              </p>
            </div>

            {/* Predefined Role Selection */}
            <div>
              <h3 className="text-lg font-semibold text-gray-700 mb-3">Role Type</h3>
              <div className="space-y-3">
                <div className="flex items-center space-x-3">
                  <Switch
                    id="usePredefinedRole"
                    checked={usePredefinedRole}
                    onCheckedChange={setUsePredefinedRole}
                  />
                  <Label htmlFor="usePredefinedRole" className="text-gray-700">
                    Use Predefined Role Template
                  </Label>
                </div>
                {usePredefinedRole && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                    <div className="flex items-center space-x-2 mb-2">
                      <ShieldCheck className="h-4 w-4 text-green-600" />
                      <span className="text-sm font-medium text-green-800">
                        Automatic Permission Assignment
                      </span>
                    </div>
                    <p className="text-xs text-green-600">
                      Predefined roles come with pre-configured permissions that will be automatically assigned when you create the role.
                    </p>
                  </div>
                )}
                
                {usePredefinedRole && (
                  <div className="space-y-2">
                    <Label className="text-gray-700">Select Predefined Role</Label>
                    <Select 
                      value={selectedPredefinedRole} 
                      onValueChange={handlePredefinedRoleSelect}
                      disabled={isLoadingRoles}
                    >
                      <SelectTrigger className="border-gray-300 focus:ring-cyan-500">
                        <SelectValue placeholder={isLoadingRoles ? "Loading roles..." : "Choose a predefined role"} />
                      </SelectTrigger>
                      <SelectContent 
                        className="z-[100] max-h-[200px] overflow-y-auto bg-white border border-gray-200 rounded-md shadow-lg"
                        style={{ zIndex: 100 }}
                        position="popper"
                        side="bottom"
                        align="start"
                        sideOffset={4}
                      >
                        {predefinedRolesWithStatus.map((role) => (
                          <SelectItem key={role.name} value={role.name} disabled={role.exists}>
                            <div className="flex flex-col w-full">
                              <span className="font-medium">{role.name}</span>
                              <span className="text-sm text-gray-500 truncate">{role.description}</span>
                              {role.exists && (
                                <span className="text-xs text-red-500">Already created</span>
                              )}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-gray-500">
                      Predefined roles automatically get appropriate permissions assigned.
                    </p>
                  </div>
                )}
              </div>
            </div>
            <Separator className="my-2" />
            {/* Basic Info */}
            <div>
              <h3 className="text-lg font-semibold text-gray-700 mb-2">Basic Info</h3>
              <div className="grid grid-cols-1 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-gray-700">Name *</Label>
                  <Input
                    id="name"
                    {...register('name', { required: 'Name is required' })}
                    placeholder="e.g., MR, PRINCIPAL, AUDITOR"
                    className="border-gray-300 focus:ring-cyan-500"
                    disabled={usePredefinedRole && !!selectedPredefinedRole}
                  />
                  {errors.name && <p className="text-red-500 text-sm">{errors.name.message}</p>}
                  {duplicateError && <p className="text-red-500 text-sm">{duplicateError}</p>}
                  {/* Show predefined role indicator */}
                  {isPredefinedRole && currentPredefinedRole && (
                    <div className="flex items-center gap-2 mt-2">
                      <CheckCircle className="h-4 w-4 text-green-500" />
                      <Badge variant="secondary" className="text-xs">
                        Predefined Role
                      </Badge>
                      <span className="text-xs text-gray-500">
                        Will auto-assign {currentPredefinedRole.description}
                      </span>
                    </div>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description" className="text-gray-700">Description</Label>
                  <Input
                    id="description"
                    {...register('description')}
                    placeholder="e.g., Management Representative for audit oversight"
                    className="border-gray-300 focus:ring-cyan-500"
                    disabled={usePredefinedRole && !!selectedPredefinedRole}
                  />
                </div>
              </div>
            </div>
            <Separator className="my-2" />
            {/* Advanced Settings */}
            <div>
              <h3 className="text-lg font-semibold text-gray-700 mb-2">Advanced Settings</h3>
              <div className="grid grid-cols-1 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="loginDestination" className="text-gray-700">Login Destination</Label>
                  <Input
                    id="loginDestination"
                    {...register('loginDestination')}
                    placeholder="e.g., /dashboard"
                    className="border-gray-300 focus:ring-cyan-500"
                  />
                  <p className="text-xs text-gray-500">Where users with this role are redirected after login.</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="defaultContext" className="text-gray-700">Default Context</Label>
                  <Input
                    id="defaultContext"
                    {...register('defaultContext')}
                    placeholder="e.g., dashboard"
                    className="border-gray-300 focus:ring-cyan-500"
                  />
                  <p className="text-xs text-gray-500">Default context or module loaded for this role.</p>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center space-x-3">
                    <Switch
                      id="isDefault"
                      checked={isDefault || false}
                      onCheckedChange={v => setValue('isDefault', v)}
                    />
                    <Label htmlFor="isDefault" className="text-gray-700">Default Role</Label>
                  </div>
                  <p className="text-xs text-gray-500 ml-6">Assign to new users by default</p>
                  
                  <div className="flex items-center space-x-3">
                    <Switch
                      id="isRemovable"
                      checked={isRemovable || false}
                      disabled
                    />
                    <Label htmlFor="isRemovable" className="text-gray-700">Removable</Label>
                    <input type="hidden" {...register('isRemovable')} />
                  </div>
                  <p className="text-xs text-gray-500 ml-6">System roles cannot be removed</p>
                </div>
              </div>
            </div>
            {/* Permission Information */}
            {isPredefinedRole && currentPredefinedRole && (
              <>
                <Separator className="my-2" />
                <div>
                  <h3 className="text-lg font-semibold text-gray-700 mb-2">Auto-Assigned Permissions</h3>
                  <Card className="bg-blue-50 border-blue-200">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <Info className="h-4 w-4 text-blue-600" />
                        Automatic Permission Assignment
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <p className="text-sm text-blue-800 mb-2">
                        This predefined role will automatically receive the following permissions:
                      </p>
                      <div className="text-xs text-blue-700">
                        <p><strong>Role:</strong> {currentPredefinedRole.name}</p>
                        <p><strong>Description:</strong> {currentPredefinedRole.description}</p>
                        <p className="mt-2">
                          <strong>Permissions:</strong> Audit management, team assignment, document access, 
                          and other role-specific permissions will be automatically configured.
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </>
            )}
          </div>
          <DialogFooter className="px-6 py-4 border-t bg-gray-50 flex-shrink-0">
            <div className="flex gap-3 w-full">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                className="flex-1 border-gray-300 text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="flex-1 bg-cyan-600 hover:bg-cyan-700 text-white font-semibold rounded-xl py-3 shadow-md transition-all duration-200"
                disabled={!!duplicateError}
              >
                {role ? 'Update' : 'Add'} Role
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
} 