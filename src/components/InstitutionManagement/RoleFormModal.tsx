import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Role } from '@/types/institution';
import { Switch } from '@/components/ui/switch';
import { X } from 'lucide-react';
import { Separator } from '@/components/ui/separator';

interface RoleFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: any) => Promise<void>;
  role?: Role;
}

export function RoleFormModal({ isOpen, onClose, onSubmit, role }: RoleFormModalProps) {
  const { register, handleSubmit, formState: { errors }, reset, setValue, watch } = useForm({
    defaultValues: role || { name: '', description: '', isDefault: false, isRemovable: true },
  });

  useEffect(() => {
    reset(role || { name: '', description: '', isDefault: false, isRemovable: true });
  }, [role, reset]);

  const isDefault = watch('isDefault');
  const isRemovable = watch('isRemovable');

  const onFormSubmit = async (data: any) => {
    try {
      await onSubmit(data);
      reset();
      onClose();
    } catch (error: any) {
      toast.error(error.message || 'Failed to save role');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px] bg-white/80 backdrop-blur-xl rounded-2xl shadow-2xl p-0 overflow-hidden animate-fade-in">
        <div className="flex justify-between items-center px-6 pt-6 pb-2 border-b">
          <DialogTitle className="text-2xl font-bold text-gray-800">{role ? 'Edit Role' : 'Add Role'}</DialogTitle>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700 focus:outline-none" aria-label="Close">
            <X className="h-6 w-6" />
          </button>
        </div>
        <form onSubmit={handleSubmit(onFormSubmit)} className="px-6 py-4 space-y-6">
          <div>
            <h3 className="text-lg font-semibold text-gray-700 mb-2">Basic Info</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name" className="text-gray-700">Name *</Label>
                <Input
                  id="name"
                  {...register('name', { required: 'Name is required' })}
                  placeholder="e.g., Instructor"
                  className="border-gray-300 focus:ring-cyan-500"
                />
                {errors.name && <p className="text-red-500 text-sm">{errors.name.message}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="description" className="text-gray-700">Description</Label>
                <Input
                  id="description"
                  {...register('description')}
                  placeholder="e.g., Manages course delivery"
                  className="border-gray-300 focus:ring-cyan-500"
                />
              </div>
            </div>
          </div>
          <Separator className="my-2" />
          <div>
            <h3 className="text-lg font-semibold text-gray-700 mb-2">Advanced Settings</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
              <div className="flex items-center space-x-3 mt-2">
                <Switch
                  id="isDefault"
                  checked={!!isDefault}
                  onCheckedChange={v => setValue('isDefault', v)}
                />
                <Label htmlFor="isDefault" className="text-gray-700">Default Role</Label>
                <p className="text-xs text-gray-500 ml-2">Assign to new users by default</p>
              </div>
              <div className="flex items-center space-x-3 mt-2">
                <Switch
                  id="isRemovable"
                  checked={!!isRemovable}
                  disabled
                />
                <Label htmlFor="isRemovable" className="text-gray-700">Removable</Label>
                <p className="text-xs text-gray-500 ml-2">System roles cannot be removed</p>
                {/* Hidden input to ensure isRemovable is always submitted */}
                <input type="hidden" {...register('isRemovable')} />
              </div>
            </div>
          </div>
          <DialogFooter className="pt-4">
            <Button
              type="submit"
              className="w-full bg-cyan-600 hover:bg-cyan-700 text-white text-lg font-semibold rounded-xl py-3 shadow-md transition-all duration-200"
            >
              {role ? 'Update' : 'Add'} Role
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}