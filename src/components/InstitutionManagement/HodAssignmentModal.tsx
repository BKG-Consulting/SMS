import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Department, User } from '@/types/institution';

interface HodAssignmentModalProps {
  isOpen: boolean;
  department: Department | null;
  eligibleCandidates: User[];
  onClose: () => void;
  onAssign: (departmentId: string, hodId: string) => Promise<void>;
  branding?: any;
}

export function HodAssignmentModal({ 
  isOpen, 
  department, 
  eligibleCandidates, 
  onClose, 
  onAssign, 
  branding
}: HodAssignmentModalProps) {
  const [selectedHodId, setSelectedHodId] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedHodId || !department) return;
    
    setIsSubmitting(true);
    try {
      await onAssign(department.id, selectedHodId);
      setSelectedHodId('');
      onClose();
    } catch (error) {
      console.error('Failed to assign HOD:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setSelectedHodId('');
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[400px] bg-white/95 backdrop-blur-md">
        <DialogHeader>
          <DialogTitle>Assign Head of Department</DialogTitle>
        </DialogHeader>
        {department && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <Select
              value={selectedHodId}
              onValueChange={setSelectedHodId}
            >
              <SelectTrigger className="border-gray-300 focus:ring-cyan-500">
                <SelectValue placeholder="Select HOD" />
              </SelectTrigger>
              <SelectContent>
                {eligibleCandidates.map((user: User) => (
                  <SelectItem key={user.id} value={user.id}>
                    {user.firstName} {user.lastName} ({user.email})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={handleClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={!selectedHodId || isSubmitting}>
                {isSubmitting ? 'Assigning...' : 'Assign as HOD'}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}