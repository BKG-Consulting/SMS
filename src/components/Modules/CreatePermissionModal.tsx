'use client';

import { useState, useCallback } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface PermissionFormData {
  module: string;
  action: string;
  description: string;
}

interface CreatePermissionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (permissionData: PermissionFormData) => Promise<void>;
}

export default function CreatePermissionModal({ open, onOpenChange, onSubmit }: CreatePermissionModalProps) {
  const [formData, setFormData] = useState<PermissionFormData>({
    module: '',
    action: '',
    description: ''
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  const updateFormData = useCallback((field: 'module' | 'action' | 'description', value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  }, []);

  const handleSubmit = useCallback(async () => {
    if (!formData.module || !formData.action) {
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(formData);
      
      // Reset form
      setFormData({ module: '', action: '', description: '' });
      onOpenChange(false);
    } catch (error) {
      console.error('Error creating permission:', error);
    } finally {
      setIsSubmitting(false);
    }
  }, [formData, onSubmit, onOpenChange]);

  const handleCancel = useCallback(() => {
    setFormData({ module: '', action: '', description: '' });
    onOpenChange(false);
  }, [onOpenChange]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Create New Permission</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Module *
            </label>
            <Input
              placeholder="e.g., riskManagement"
              value={formData.module}
              onChange={(e) => updateFormData('module', e.target.value)}
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Action *
            </label>
            <Input
              placeholder="e.g., create, read, update, delete"
              value={formData.action}
              onChange={(e) => updateFormData('action', e.target.value)}
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <Input
              placeholder="e.g., Create new risk assessments"
              value={formData.description}
              onChange={(e) => updateFormData('description', e.target.value)}
            />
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
              disabled={!formData.module || !formData.action || isSubmitting}
              className="bg-purple-600 hover:bg-purple-700"
            >
              {isSubmitting ? 'Creating...' : 'Create'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
} 