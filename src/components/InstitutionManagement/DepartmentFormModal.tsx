import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Department, User } from '@/types/institution';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface DepartmentFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: any) => Promise<void>;
  department?: Department;
  hodCandidates: User[];
}

export function DepartmentFormModal({ isOpen, onClose, onSubmit, department, hodCandidates }: DepartmentFormModalProps) {
  const { register, handleSubmit, formState: { errors }, reset, setValue, watch } = useForm({
    defaultValues: department ? {
      ...department,
      hodId: department.hod?.id || 'none',
    } : {
      name: '',
      code: '',
      hodId: 'none',
    },
  });

  useEffect(() => {
    reset(department ? {
      ...department,
      hodId: department.hod?.id || 'none',
    } : {
      name: '',
      code: '',
      hodId: 'none',
    });
  }, [department, reset]);

  const onFormSubmit = async (data: any) => {
    try {
      const payload = {
        ...data,
        hodId: data.hodId === 'none' ? undefined : data.hodId,
      };
      await onSubmit(payload);
      reset();
      onClose();
    } catch (error: any) {
      toast.error(error.message || 'Failed to save department');
    }
  };

  const hodId = watch('hodId');

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px] bg-white/95 backdrop-blur-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-gray-800">
            {department ? 'Edit Department' : 'Add Department'}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name" className="text-gray-700">Name *</Label>
              <Input
                id="name"
                {...register('name', { required: 'Name is required' })}
                placeholder="e.g., Computer Science"
                className="border-gray-300 focus:ring-cyan-500"
              />
              {errors.name && <p className="text-red-500 text-sm">{errors.name.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="code" className="text-gray-700">Code *</Label>
              <Input
                id="code"
                {...register('code', { required: 'Code is required' })}
                placeholder="e.g., CS101"
                className="border-gray-300 focus:ring-cyan-500"
              />
              {errors.code && <p className="text-red-500 text-sm">{errors.code.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="hodId" className="text-gray-700">Head of Department</Label>
              <input type="hidden" {...register('hodId')} />
              <Select
                onValueChange={(value) => setValue('hodId', value, { shouldValidate: true })}
                value={hodId}
              >
                <SelectTrigger className="border-gray-300 focus:ring-cyan-500">
                  <SelectValue placeholder="Select HOD (optional)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem key="none" value="none">None</SelectItem>
                  {hodCandidates.map((user) => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.firstName} {user.lastName} ({user.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="border-gray-300 hover:bg-gray-100"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-cyan-500 hover:bg-cyan-600 text-white"
            >
              {department ? 'Update' : 'Add'} Department
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}