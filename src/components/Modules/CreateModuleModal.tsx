'use client';

import { useState, useCallback, memo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

interface ModuleFormData {
  name: string;
  description: string;
  permissions: {
    action: string;
    description: string;
  }[];
}

interface CreateModuleModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (moduleData: ModuleFormData) => Promise<void>;
}

// Memoized Permission Input Component
const PermissionInput = memo(({ 
  permission, 
  index, 
  onUpdate, 
  onRemove 
}: {
  permission: { action: string; description: string };
  index: number;
  onUpdate: (index: number, field: 'action' | 'description', value: string) => void;
  onRemove: (index: number) => void;
}) => {
  return (
    <div className="flex items-center gap-3 p-3 border rounded-lg">
      <div className="flex-1 grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">
            Action
          </label>
          <Input
            placeholder="e.g., read, create, update, delete"
            value={permission.action}
            onChange={(e) => onUpdate(index, 'action', e.target.value)}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">
            Description
          </label>
          <Input
            placeholder="e.g., View risk assessments"
            value={permission.description}
            onChange={(e) => onUpdate(index, 'description', e.target.value)}
          />
        </div>
      </div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => onRemove(index)}
        className="text-red-600 hover:text-red-700"
      >
        <Trash2 className="h-4 w-4" />
      </Button>
    </div>
  );
});

PermissionInput.displayName = 'PermissionInput';

export default function CreateModuleModal({ open, onOpenChange, onSubmit }: CreateModuleModalProps) {
  const [formData, setFormData] = useState<ModuleFormData>({
    name: '',
    description: '',
    permissions: [
      { action: 'read', description: 'View records' },
      { action: 'create', description: 'Create new records' },
      { action: 'update', description: 'Modify existing records' },
      { action: 'delete', description: 'Remove records' }
    ]
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  const updateModuleName = useCallback((value: string) => {
    setFormData(prev => ({ ...prev, name: value }));
  }, []);

  const updateModuleDescription = useCallback((value: string) => {
    setFormData(prev => ({ ...prev, description: value }));
  }, []);

  const addPermissionToModule = useCallback(() => {
    setFormData(prev => ({
      ...prev,
      permissions: [...prev.permissions, { action: '', description: '' }]
    }));
  }, []);

  const removePermissionFromModule = useCallback((index: number) => {
    setFormData(prev => ({
      ...prev,
      permissions: prev.permissions.filter((_, i) => i !== index)
    }));
  }, []);

  const updateModulePermission = useCallback((index: number, field: 'action' | 'description', value: string) => {
    setFormData(prev => ({
      ...prev,
      permissions: prev.permissions.map((perm, i) => 
        i === index ? { ...perm, [field]: value } : perm
      )
    }));
  }, []);

  const handleSubmit = useCallback(async () => {
    if (!formData.name || formData.permissions.some(p => !p.action)) {
      toast.error('Please fill in all required fields');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(formData);
      
      // Reset form
      setFormData({
        name: '',
        description: '',
        permissions: [
          { action: 'read', description: 'View records' },
          { action: 'create', description: 'Create new records' },
          { action: 'update', description: 'Modify existing records' },
          { action: 'delete', description: 'Remove records' }
        ]
      });
      
      onOpenChange(false);
    } catch (error) {
      console.error('Error creating module:', error);
    } finally {
      setIsSubmitting(false);
    }
  }, [formData, onSubmit, onOpenChange]);

  const handleCancel = useCallback(() => {
    setFormData({
      name: '',
      description: '',
      permissions: [
        { action: 'read', description: 'View records' },
        { action: 'create', description: 'Create new records' },
        { action: 'update', description: 'Modify existing records' },
        { action: 'delete', description: 'Remove records' }
      ]
    });
    onOpenChange(false);
  }, [onOpenChange]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Module</DialogTitle>
        </DialogHeader>
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Module Name *
              </label>
              <Input
                placeholder="e.g., riskManagement"
                value={formData.name}
                onChange={(e) => updateModuleName(e.target.value)}
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <Input
                placeholder="e.g., Risk management and assessment functionality"
                value={formData.description}
                onChange={(e) => updateModuleDescription(e.target.value)}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-4">
              <label className="block text-sm font-medium text-gray-700">
                Permissions ({formData.permissions.length})
              </label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addPermissionToModule}
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Permission
              </Button>
            </div>
            
            <div className="space-y-3">
              {formData.permissions.map((permission, index) => (
                <PermissionInput
                  key={index}
                  permission={permission}
                  index={index}
                  onUpdate={updateModulePermission}
                  onRemove={removePermissionFromModule}
                />
              ))}
            </div>
          </div>
          
          <div className="flex justify-end gap-2 pt-4">
            <Button
              variant="outline"
              onClick={handleCancel}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={!formData.name || formData.permissions.some(p => !p.action) || isSubmitting}
              className="bg-green-600 hover:bg-green-700"
            >
              {isSubmitting ? 'Creating...' : 'Create Module'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
} 