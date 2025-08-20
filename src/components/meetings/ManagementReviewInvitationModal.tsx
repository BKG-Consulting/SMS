'use client';

import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Calendar, Clock, MapPin, Send, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { managementReviewService } from '@/api/managementReviewService';
import { usePermissionCheck } from '@/hooks/usePermissionCheck';

interface ManagementReviewInvitationModalProps {
  isOpen: boolean;
  onClose: () => void;
  audit: {
    id: string;
    auditNo: number;
    type: string;
    auditProgram?: {
      title: string;
    };
    managementReviewDateFrom?: string;
    managementReviewDateTo?: string;
  };
  onInvitationSent?: () => void;
}

export default function ManagementReviewInvitationModal({
  isOpen,
  onClose,
  audit,
  onInvitationSent
}: ManagementReviewInvitationModalProps) {
  const { hasPermission } = usePermissionCheck();
  const [loading, setLoading] = useState(false);
  const [canCreateManagementReview, setCanCreateManagementReview] = useState<boolean | null>(null);

  // Check permission on mount
  useEffect(() => {
    checkPermission();
  }, []);

  const checkPermission = async () => {
    try {
      const permission = await hasPermission('managementReview:create');
      setCanCreateManagementReview(permission);
    } catch (error) {
      console.error('Error checking permission:', error);
      setCanCreateManagementReview(false);
    }
  };
  const [formData, setFormData] = useState({
    meetingDate: audit.managementReviewDateFrom ? new Date(audit.managementReviewDateFrom).toISOString().split('T')[0] : '',
    startTime: '08:00',
    endTime: '16:00',
    venue: ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (canCreateManagementReview !== true) {
      toast.error('You don\'t have permission to create management review invitations');
      return;
    }
    
    if (!formData.meetingDate || !formData.startTime || !formData.endTime || !formData.venue) {
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      setLoading(true);
      
      console.log('🚀 Sending Management Review invitation with data:', {
        auditId: audit.id,
        meetingDate: formData.meetingDate,
        startTime: formData.startTime,
        endTime: formData.endTime,
        venue: formData.venue
      });
      
      const result = await managementReviewService.sendInvitation({
        auditId: audit.id,
        meetingDate: formData.meetingDate,
        startTime: formData.startTime,
        endTime: formData.endTime,
        venue: formData.venue
      });

      console.log('✅ Invitation sent successfully:', result);
      toast.success('Management Review invitation sent successfully!');
      onInvitationSent?.();
      onClose();
    } catch (error: any) {
      console.error('❌ Error sending invitation:', error);
      toast.error(error.message || 'Failed to send invitation');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Send className="h-5 w-5" />
            Send Management Review Invitation
          </DialogTitle>
          <DialogDescription>
            Send invitation to eligible users for the management review meeting.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Program Info */}
          <div className="bg-gray-50 p-3 rounded-lg">
            <div className="text-sm text-gray-600 mb-2">Programme</div>
            <div className="font-medium">{audit.auditProgram?.title || 'N/A'}</div>
          </div>

          <div className="bg-gray-50 p-3 rounded-lg">
            <div className="text-sm text-gray-600 mb-2">Audit Number</div>
            <div className="font-medium">{audit.type.replace(/_/g, ' ')}</div>
          </div>

          {/* Meeting Date */}
          <div>
            <Label htmlFor="meetingDate" className="flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Management Review Meeting Date (S)
            </Label>
            <Input
              id="meetingDate"
              type="date"
              value={formData.meetingDate}
              onChange={(e) => handleInputChange('meetingDate', e.target.value)}
              className="mt-1"
              required
            />
          </div>

          {/* Time Range */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="startTime" className="flex items-center gap-2">
                <Clock className="h-4 w-4" />
                Start Time
              </Label>
              <Input
                id="startTime"
                type="time"
                value={formData.startTime}
                onChange={(e) => handleInputChange('startTime', e.target.value)}
                className="mt-1"
                required
              />
            </div>
            <div>
              <Label htmlFor="endTime" className="flex items-center gap-2">
                <Clock className="h-4 w-4" />
                End Time
              </Label>
              <Input
                id="endTime"
                type="time"
                value={formData.endTime}
                onChange={(e) => handleInputChange('endTime', e.target.value)}
                className="mt-1"
                required
              />
            </div>
          </div>

          {/* Venue */}
          <div>
            <Label htmlFor="venue" className="flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              Venue
            </Label>
            <Input
              id="venue"
              type="text"
              value={formData.venue}
              onChange={(e) => handleInputChange('venue', e.target.value)}
              placeholder="Enter meeting venue"
              className="mt-1"
              required
            />
          </div>

          {/* Preview of the invitation message */}
          <div className="bg-blue-50 p-3 rounded-lg">
            <div className="text-sm font-medium text-blue-800 mb-2">Invitation Preview:</div>
            <div className="text-xs text-blue-700 space-y-1">
              <div><strong>Programme:</strong> {audit.auditProgram?.title || 'N/A'}</div>
              <div><strong>Audit Number:</strong> {audit.type.replace(/_/g, ' ')}</div>
              <div><strong>Meeting Date:</strong> {formData.meetingDate ? new Date(formData.meetingDate).toLocaleDateString() : 'Not set'}</div>
              <div><strong>Time:</strong> {formData.startTime} to {formData.endTime}</div>
              <div><strong>Venue:</strong> {formData.venue || 'Not set'}</div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading || canCreateManagementReview !== true} className="flex items-center gap-2">
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              Send Invitation
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
} 