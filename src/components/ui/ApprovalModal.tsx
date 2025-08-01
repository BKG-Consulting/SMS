'use client';

import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from './dialog';
import { Button } from './button';
import { Textarea } from './textarea';
import { Label } from './label';
import { CheckCircle, XCircle, AlertCircle } from 'lucide-react';

interface ApprovalModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApprove: (comment: string) => Promise<void>;
  onReject: (comment: string) => Promise<void>;
  programTitle: string;
  isLoading?: boolean;
}

export const ApprovalModal: React.FC<ApprovalModalProps> = ({
  isOpen,
  onClose,
  onApprove,
  onReject,
  programTitle,
  isLoading = false
}) => {
  const [comment, setComment] = useState('');
  const [action, setAction] = useState<'approve' | 'reject' | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleAction = async (type: 'approve' | 'reject') => {
    if (type === 'reject' && !comment.trim()) {
      return; // Require comment for rejection
    }

    setAction(type);
    setIsSubmitting(true);

    try {
      if (type === 'approve') {
        await onApprove(comment);
      } else {
        await onReject(comment);
      }
      handleClose();
    } catch (error) {
      console.error('Error processing approval/rejection:', error);
    } finally {
      setIsSubmitting(false);
      setAction(null);
    }
  };

  const handleClose = () => {
    setComment('');
    setAction(null);
    setIsSubmitting(false);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-blue-600" />
            Review Audit Program
          </DialogTitle>
          <DialogDescription>
            Review and provide feedback for the audit program: <strong>{programTitle}</strong>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label htmlFor="comment" className="text-sm font-medium">
              Comments (Optional for approval, required for rejection)
            </Label>
            <Textarea
              id="comment"
              placeholder="Add your comments or feedback..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="mt-1 min-h-[100px]"
              disabled={isSubmitting}
            />
            <p className="text-xs text-gray-500 mt-1">
              Provide constructive feedback to help improve the audit program.
            </p>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <div className="flex items-start gap-2">
              <AlertCircle className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
              <div className="text-sm text-blue-800">
                <p className="font-medium mb-1">Review Guidelines:</p>
                <ul className="space-y-1 text-xs">
                  <li>• Check if objectives are clear and achievable</li>
                  <li>• Verify audit scope covers necessary areas</li>
                  <li>• Ensure adequate resources are allocated</li>
                  <li>• Confirm timeline is realistic</li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={isSubmitting}
            className="w-full sm:w-auto"
          >
            Cancel
          </Button>
          
          <div className="flex gap-2 w-full sm:w-auto">
            <Button
              onClick={() => handleAction('approve')}
              disabled={isSubmitting || isLoading}
              className="flex items-center gap-2 bg-green-600 hover:bg-green-700 flex-1 sm:flex-none"
            >
              {isSubmitting && action === 'approve' ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
              ) : (
                <CheckCircle className="h-4 w-4" />
              )}
              {isSubmitting && action === 'approve' ? 'Approving...' : 'Approve'}
            </Button>
            
            <Button
              onClick={() => handleAction('reject')}
              disabled={isSubmitting || isLoading || !comment.trim()}
              variant="destructive"
              className="flex items-center gap-2 flex-1 sm:flex-none"
            >
              {isSubmitting && action === 'reject' ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
              ) : (
                <XCircle className="h-4 w-4" />
              )}
              {isSubmitting && action === 'reject' ? 'Rejecting...' : 'Reject'}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}; 