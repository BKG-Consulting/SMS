import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { X, Save, Plus } from 'lucide-react';
import { CreateRoleData } from '../../types/role.types';

interface RoleFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (roleData: CreateRoleData) => Promise<void>;
  loading?: boolean;
}

const ROLE_SCOPES = [
  { value: 'tenant', label: 'Tenant-Wide', description: 'Applies to entire institution' },
  { value: 'department', label: 'Department-Specific', description: 'Applies to specific department' },
  { value: 'hybrid', label: 'Hybrid', description: 'Can be both tenant and department' }
];

export function RoleFormModal({ isOpen, onClose, onSubmit, loading = false }: RoleFormModalProps) {
  const [duplicateError, setDuplicateError] = useState<string | null>(null);

  // Debug logging for loading state
  useEffect(() => {
    console.log('RoleFormModal - Loading state changed:', { loading, isOpen });
  }, [loading, isOpen]);

  const { register, handleSubmit, formState: { errors }, reset, setValue, watch } = useForm<CreateRoleData>({
    defaultValues: {
      name: '',
      description: '',
      roleScope: 'tenant',
      isDefault: false,
      isRemovable: true,
      loginDestination: '/dashboard',
      defaultContext: 'dashboard'
    }
  });

  const roleScope = watch('roleScope');

  const handleFormSubmit = async (data: CreateRoleData) => {
    if (duplicateError) return;
    
    try {
      await onSubmit(data);
      reset();
      setDuplicateError(null);
      onClose();
    } catch (error: any) {
      if (error.message?.includes('already exists')) {
        setDuplicateError('A role with this name already exists');
      } else {
        toast.error(error.message || 'Failed to create role');
      }
    }
  };

  const handleClose = () => {
    reset();
    setDuplicateError(null);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Plus className="h-5 w-5" />
            Create New Role
          </DialogTitle>
          <button
            onClick={handleClose}
            className="absolute right-4 top-4 text-gray-400 hover:text-gray-600"
          >
            <X className="h-4 w-4" />
          </button>
        </DialogHeader>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
          {/* Role Scope Selection */}
          <div>
            <Label className="text-sm font-medium">Role Scope *</Label>
            <div className="grid grid-cols-1 gap-3 mt-2">
              {ROLE_SCOPES.map((scope) => (
                <div
                  key={scope.value}
                  className={`p-3 border-2 rounded-lg cursor-pointer transition-all ${
                    roleScope === scope.value
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                  onClick={() => setValue('roleScope', scope.value as any)}
                >
                  <div className="font-medium text-gray-800">{scope.label}</div>
                  <p className="text-sm text-gray-600">{scope.description}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Basic Information */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="name" className="text-sm font-medium">
                Role Name *
              </Label>
              <Input
                id="name"
                {...register('name', { 
                  required: 'Role name is required',
                  minLength: { value: 2, message: 'Role name must be at least 2 characters' }
                })}
                placeholder="e.g., Instructor, Manager, Auditor"
                className="mt-1"
              />
              {errors.name && (
                <p className="text-red-500 text-sm mt-1">{errors.name.message}</p>
              )}
              {duplicateError && (
                <p className="text-red-500 text-sm mt-1">{duplicateError}</p>
              )}
            </div>

            <div>
              <Label htmlFor="description" className="text-sm font-medium">
                Description
              </Label>
              <Input
                id="description"
                {...register('description')}
                placeholder="Brief description of this role's responsibilities"
                className="mt-1"
              />
            </div>
          </div>

          {/* Role Settings */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label className="text-sm font-medium">Set as Default Role</Label>
                <p className="text-xs text-gray-500">New users will get this role by default</p>
              </div>
              <Switch
                {...register('isDefault')}
                onCheckedChange={(checked) => setValue('isDefault', checked)}
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <Label className="text-sm font-medium">Allow Role Deletion</Label>
                <p className="text-xs text-gray-500">Users can delete this role if needed</p>
              </div>
              <Switch
                {...register('isRemovable')}
                onCheckedChange={(checked) => setValue('isRemovable', checked)}
                defaultChecked={true}
              />
            </div>
          </div>

          {/* Advanced Settings */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="loginDestination" className="text-sm font-medium">
                Login Destination
              </Label>
              <Input
                id="loginDestination"
                {...register('loginDestination')}
                placeholder="/dashboard"
                className="mt-1"
              />
              <p className="text-xs text-gray-500 mt-1">
                Where users with this role will be redirected after login
              </p>
            </div>

            <div>
              <Label htmlFor="defaultContext" className="text-sm font-medium">
                Default Context
              </Label>
              <Input
                id="defaultContext"
                {...register('defaultContext')}
                placeholder="dashboard"
                className="mt-1"
              />
              <p className="text-xs text-gray-500 mt-1">
                Default context for users with this role
              </p>
            </div>
          </div>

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
              disabled={loading || !!duplicateError}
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
                  Create Role
                </div>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
} 