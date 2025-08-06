'use client';

import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'react-hot-toast';
import { Department, CreateDepartmentData, UpdateDepartmentData } from '../../types/department.types';
import { useUserManagement } from '@/domains/user-management';
import { useRoleManagement } from '@/domains/role-management/hooks/useRoleManagement';

interface DepartmentFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateDepartmentData | UpdateDepartmentData) => Promise<void>;
  department?: Department | null;
  loading?: boolean;
}

export function DepartmentFormModal({
  isOpen,
  onClose,
  onSubmit,
  department,
  loading = false
}: DepartmentFormModalProps) {
  const [formData, setFormData] = useState<CreateDepartmentData>({
    name: '',
    code: '',
    description: '',
    hodId: undefined
  });

  const { users } = useUserManagement();
  const { roles } = useRoleManagement();

  // Filter users who can be HODs (have HOD, HOD_AUDITOR, or HOD AUDITOR roles)
  const hodEligibleUsers = users.filter(user => {
    return user.userRoles?.some(ur => 
      ur.role.name === 'HOD' || ur.role.name === 'HOD_AUDITOR' || ur.role.name === 'HOD AUDITOR'
    ) || user.userDepartmentRoles?.some(udr => 
      udr.role.name === 'HOD' || udr.role.name === 'HOD_AUDITOR' || udr.role.name === 'HOD AUDITOR'
    );
  });

  // Get HOD roles
  const hodRoles = roles.filter(role => 
    role.name === 'HOD' || role.name === 'HOD_AUDITOR' || role.name === 'HOD AUDITOR'
  );

  useEffect(() => {
    if (department) {
      setFormData({
        name: department.name || '',
        code: department.code || '',
        description: department.description || '',
        hodId: department.hodId || undefined
      });
    } else {
      setFormData({
        name: '',
        code: '',
        description: '',
        hodId: undefined
      });
    }
  }, [department]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      toast.error('Department name is required');
      return;
    }

    try {
      await onSubmit(formData);
      onClose();
    } catch (error) {
      console.error('Error submitting department form:', error);
    }
  };

  const handleInputChange = (field: keyof CreateDepartmentData, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>
            {department ? 'Edit Department' : 'Create New Department'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Department Name */}
          <div className="space-y-2">
            <Label htmlFor="name">Department Name *</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => handleInputChange('name', e.target.value)}
              placeholder="Enter department name"
              required
            />
          </div>

          {/* Department Code */}
          <div className="space-y-2">
            <Label htmlFor="code">Department Code</Label>
            <Input
              id="code"
              value={formData.code || ''}
              onChange={(e) => handleInputChange('code', e.target.value)}
              placeholder="Enter department code (optional)"
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description || ''}
              onChange={(e) => handleInputChange('description', e.target.value)}
              placeholder="Enter department description (optional)"
              rows={3}
            />
          </div>

          {/* HOD Assignment */}
          <div className="space-y-2">
            <Label htmlFor="hodId">Head of Department (HOD)</Label>
            <Select
              value={formData.hodId || 'none'}
              onValueChange={(value) => handleInputChange('hodId', value === 'none' ? undefined : value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select HOD (optional)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No HOD assigned</SelectItem>
                {hodEligibleUsers.map((user) => (
                  <SelectItem key={user.id} value={user.id}>
                    {user.firstName} {user.lastName} ({user.email})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {hodEligibleUsers.length === 0 && (
              <p className="text-sm text-gray-500">
                No users with HOD roles available. Create HOD roles and assign them to users first.
              </p>
            )}
          </div>

          {/* Form Actions */}
          <div className="flex justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading || !formData.name.trim()}
            >
              {loading ? 'Saving...' : (department ? 'Update Department' : 'Create Department')}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
} 