import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Department } from '@/types/institution';
import { useState } from 'react';
import { X } from 'lucide-react';

interface DepartmentFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: any) => Promise<void>;
  department?: Department;
}

export function DepartmentFormModal({ isOpen, onClose, onSubmit, department }: DepartmentFormModalProps) {
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, formState: { errors }, reset } = useForm({
    defaultValues: department ? {
      ...department,
    } : {
      name: '',
      code: '',
    },
  });

  useEffect(() => {
    reset(department ? {
      ...department,
    } : {
      name: '',
      code: '',
    });
  }, [department, reset]);

  const onFormSubmit = async (data: any) => {
    setLoading(true);
    try {
      await onSubmit({
        name: data.name,
        code: data.code,
      });
      reset();
      onClose();
      toast.success('Department saved successfully');
    } catch (error: any) {
      toast.error(error.message || 'Failed to save department');
    } finally {
      setLoading(false);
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
            {department ? 'Edit Department' : 'Add Department'}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="name" className="text-gray-700">Name *</Label>
              <Input
                id="name"
                {...register('name', { required: 'Name is required' })}
                placeholder="e.g., Computer Science"
                className="border-gray-300 focus:ring-cyan-500"
                autoFocus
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
              {department ? 'Update' : 'Add'} Department
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}