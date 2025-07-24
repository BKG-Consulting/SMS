import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Department } from '@/types/institution';
import { useState } from 'react';
import { X } from 'lucide-react';
import { campusService } from '@/api/campusService';

interface DepartmentFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: any) => Promise<void>;
  department?: Department;
}

export function DepartmentFormModal({ isOpen, onClose, onSubmit, department }: DepartmentFormModalProps) {
  const [loading, setLoading] = useState(false);
  const [campuses, setCampuses] = useState<Array<{ value: string; label: string }>>([]);
  const [campusesLoading, setCampusesLoading] = useState(false);
  
  const { register, handleSubmit, formState: { errors }, reset, setValue, watch } = useForm<{
    name: string;
    code: string;
    campusId: string;
  }>({
    defaultValues: {
      name: department?.name || '',
      code: department?.code || '',
      campusId: (department as any)?.campusId || '',
    },
  });

  const selectedCampusId = watch('campusId');

  // Fetch campuses when modal opens
  useEffect(() => {
    if (isOpen) {
      fetchCampuses();
    }
  }, [isOpen]);

  const fetchCampuses = async () => {
    setCampusesLoading(true);
    try {
      const campusOptions = await campusService.getCampusOptions();
      setCampuses(campusOptions);
      
      if (campusOptions.length === 0) {
        toast.error('No campuses found. Please contact your administrator to set up campuses for your institution.');
        return;
      }
      
      // If creating new department and only one campus exists, auto-select it
      if (!department && campusOptions.length === 1) {
        setValue('campusId', campusOptions[0].value);
        toast.success(`Auto-selected "${campusOptions[0].label}" campus`);
      }
    } catch (error) {
      console.error('Failed to fetch campuses:', error);
      toast.error('Failed to load campuses. Please try again or contact support.');
    } finally {
      setCampusesLoading(false);
    }
  };

  useEffect(() => {
    reset({
      name: department?.name || '',
      code: department?.code || '',
      campusId: (department as any)?.campusId || '',
    });
  }, [department, reset]);

  const onFormSubmit = async (data: { name: string; code: string; campusId: string }) => {
    if (!data.campusId) {
      toast.error('Please select a campus');
      return;
    }
    
    setLoading(true);
    try {
      await onSubmit({
        name: data.name,
        code: data.code,
        campusId: data.campusId,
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
          <div className="grid grid-cols-1 gap-6">
            <div className="space-y-2">
              <Label htmlFor="name" className="text-gray-700">Name *</Label>
              <Input
                id="name"
                {...register('name', { required: 'Name is required' })}
                placeholder="e.g., Computer Science"
                className="border-gray-300 focus:ring-cyan-500"
                disabled={loading}
              />
              {errors.name && (
                <p className="text-red-500 text-sm">{errors.name.message}</p>
              )}
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="code" className="text-gray-700">Code</Label>
              <Input
                id="code"
                {...register('code')}
                placeholder="e.g., CS"
                className="border-gray-300 focus:ring-cyan-500"
                disabled={loading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="campusId" className="text-gray-700">Campus *</Label>
              {campusesLoading ? (
                <div className="border border-gray-300 rounded-md p-3 text-gray-500">
                  Loading campuses...
                </div>
              ) : campuses.length === 0 ? (
                <div className="border border-red-300 rounded-md p-3 text-red-600 bg-red-50">
                  No campuses available. Please contact your administrator.
                </div>
              ) : (
                <Select 
                  value={selectedCampusId} 
                  onValueChange={(value) => setValue('campusId', value)}
                  disabled={loading}
                >
                  <SelectTrigger className="border-gray-300 focus:ring-cyan-500">
                    <SelectValue placeholder="Select a campus" />
                  </SelectTrigger>
                  <SelectContent>
                    {campuses.map((campus) => (
                      <SelectItem key={campus.value} value={campus.value}>
                        {campus.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              {!selectedCampusId && campuses.length > 0 && (
                <p className="text-red-500 text-sm">Campus is required</p>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={loading}
              className="mr-2"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading || !selectedCampusId || campuses.length === 0}
              className="bg-cyan-600 hover:bg-cyan-700 text-white disabled:opacity-50"
            >
              {loading ? 'Saving...' : department ? 'Update Department' : 'Create Department'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
