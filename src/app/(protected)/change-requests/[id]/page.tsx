"use client";
import { getChangeRequest, approveChangeRequest, rejectChangeRequest, verifyChangeRequest, applyChangeRequest } from '@/api/changeRequest';
import { useAuth } from '@/context/auth-context';
import { usePermissions } from '@/context/permission-context';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'react-toastify';
import { 
  ArrowLeft, 
  CheckCircle, 
  XCircle, 
  FileText, 
  User, 
  Calendar, 
  Building,
  AlertTriangle,
  Clock,
  MessageSquare,
  ExternalLink,
  Upload,
  RefreshCw
} from 'lucide-react';
import type { ChangeRequest } from '@/api/changeRequest';

export default function ChangeRequestDetailsPage() {
  const { token, user } = useAuth();
  const { hasPermission } = usePermissions();
  const router = useRouter();
  const params = useParams();
  const id = typeof params.id === 'string' ? params.id : Array.isArray(params.id) ? params.id[0] : '';

  const [loading, setLoading] = useState(true);
  const [changeRequest, setChangeRequest] = useState<ChangeRequest | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [comment, setComment] = useState('');
  const [showApprovalDialog, setShowApprovalDialog] = useState(false);
  const [showRejectionDialog, setShowRejectionDialog] = useState(false);
  const [showApplyDialog, setShowApplyDialog] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [updatedFile, setUpdatedFile] = useState<File | null>(null);

  // Permission-based access control
  const canApproveChangeRequests = hasPermission('documentChangeRequest:approve');
  const canRejectChangeRequests = hasPermission('documentChangeRequest:reject');
  // Check for documentChangeRequest:apply permission (this is what the backend expects)
  const canApplyChangeRequests = hasPermission('documentChangeRequest:apply');

  // Check if user can approve this specific change request
  // User can approve if they have the permission and the change request is under review
  const canApprove = canApproveChangeRequests && changeRequest?.status === 'UNDER_REVIEW';
  // If user can approve, they should also be able to reject (UX improvement)
  const canReject = (canApproveChangeRequests || canRejectChangeRequests) && changeRequest?.status === 'UNDER_REVIEW';
  // User can apply changes if they have the permission and the change request is approved
  const canApply = canApplyChangeRequests && changeRequest?.status === 'APPROVED';

  // Debug: Log current permissions
  console.log('🔍 Change Request Permissions Debug:', {
    changeRequestId: id,
    changeRequestStatus: changeRequest?.status,
    canApproveChangeRequests,
    canRejectChangeRequests,
    canApplyChangeRequests,
    canApprove,
    canReject,
    canApply,
    userPermissions: {
      'documentChangeRequest:approve': hasPermission('documentChangeRequest:approve'),
      'documentChangeRequest:reject': hasPermission('documentChangeRequest:reject'),
      'documentChangeRequest:apply': hasPermission('documentChangeRequest:apply')
    }
  });


  useEffect(() => {
    if (!id || !token) return;
    setLoading(true);
    getChangeRequest(id, token)
      .then(setChangeRequest)
      .catch((err) => {
        setError(err.message || 'Failed to load change request');
        toast.error(err.message || 'Failed to load change request');
      })
      .finally(() => setLoading(false));
  }, [id, token]);

  const handleApprove = async () => {
    if (!comment.trim()) {
      toast.error('Please provide a comment for approval');
      return;
    }

    setActionLoading(true);
    try {
      // Use approveChangeRequest for all approvals (permission-based)
      if (!token) {
        toast.error('Authentication token not available');
        return;
      }
      const updatedRequest = await approveChangeRequest(id, comment, token);
      toast.success('Change request approved successfully!');
      
      setChangeRequest(updatedRequest);
      setShowApprovalDialog(false);
      setComment('');
    } catch (err: any) {
      toast.error(err.message || 'Failed to approve change request');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!comment.trim()) {
      toast.error('Please provide a reason for rejection');
      return;
    }

    setActionLoading(true);
    try {
      if (!token) {
        toast.error('Authentication token not available');
        return;
      }
      // Use rejectChangeRequest for all rejections (permission-based)
      const updatedRequest = await rejectChangeRequest(id, comment, token);
      toast.success('Change request rejected successfully!');
      
      setChangeRequest(updatedRequest);
      setShowRejectionDialog(false);
      setComment('');
    } catch (err: any) {
      toast.error(err.message || 'Failed to reject change request');
    } finally {
      setActionLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      if (!file.type.includes('pdf')) {
        toast.error('Please upload a PDF file');
        return;
      }
      // Validate file size (10MB limit)
      if (file.size > 10 * 1024 * 1024) {
        toast.error('File size must be less than 10MB');
        return;
      }
      setUpdatedFile(file);
    }
  };

  const handleApply = async () => {
    if (!updatedFile) {
      toast.error('Please upload the updated document');
      return;
    }

    setActionLoading(true);
    try {
      if (!token) {
        toast.error('Authentication token not available');
        return;
      }
      // Use the correct API function that matches the backend
      const updatedRequest = await applyChangeRequest(id, updatedFile, token);
      setChangeRequest(updatedRequest);
      toast.success('Changes applied successfully! Document has been updated with the new version.');
      
      setShowApplyDialog(false);
      setComment('');
      setUpdatedFile(null);
    } catch (err: any) {
      toast.error(err.message || 'Failed to apply changes');
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      UNDER_REVIEW: { color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200', icon: Clock },
      APPROVED: { color: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200', icon: CheckCircle },
      REJECTED: { color: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200', icon: XCircle }
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.UNDER_REVIEW;
    const Icon = config.icon;

    return (
      <Badge className={`${config.color} flex items-center gap-1`}>
        <Icon className="h-3 w-3" />
        {status.replace('_', ' ')}
      </Badge>
    );
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-32"></div>
          <div className="h-64 bg-gray-200 dark:bg-gray-700 rounded"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card className="border-red-200 dark:border-red-800">
          <CardContent className="pt-6">
            <div className="text-center text-red-500">
              <AlertTriangle className="h-12 w-12 mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Error Loading Change Request</h3>
              <p>{error}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!changeRequest) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center text-gray-500">
              <FileText className="h-12 w-12 mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Change Request Not Found</h3>
              <p>The requested change request could not be found.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <Button variant="ghost" onClick={() => router.push('/change-requests')} className="flex items-center gap-2">
          <ArrowLeft className="h-4 w-4" />
          Back to Change Requests
        </Button>
        <div className="flex items-center gap-2">
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => window.location.reload()}
            className="flex items-center gap-2"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
          {getStatusBadge(changeRequest.status)}
        </div>
      </div>

      {/* Debug Info */}
      <Card className="border-gray-200 dark:border-gray-700">
        <CardContent className="pt-6">
          <div className="text-xs text-gray-500">
            Debug: Status={changeRequest?.status}, CanApprove={canApprove.toString()}, CanReject={canReject.toString()}, CanApply={canApply.toString()},
            <br />
            ApprovePermission={canApproveChangeRequests.toString()}, RejectPermission={canRejectChangeRequests.toString()}, ApplyPermission={canApplyChangeRequests.toString()}
            <br />
            Note: Reject option shows if user has approve permission (UX improvement). Apply uses documentChangeRequest:apply permission.
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6">
        {/* Document Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Document Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium text-gray-600 dark:text-gray-400">Document Title</Label>
                <p className="text-lg font-semibold">{changeRequest.document?.title || 'N/A'}</p>
              </div>
              <div>
                <Label className="text-sm font-medium text-gray-600 dark:text-gray-400">Clause Number</Label>
                <p className="text-lg font-semibold">{changeRequest.clauseNumber}</p>
              </div>
            </div>
            
            {/* View Document Button */}
            {changeRequest.documentId && (
              <div className="pt-4 border-t">
                <Button
                  onClick={() => router.push(`/documents/${changeRequest.documentId}`)}
                  variant="outline"
                  className="flex items-center gap-2"
                >
                  <ExternalLink className="h-4 w-4" />
                  View Full Document
                </Button>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                  Click to view the complete document and see the context around clause {changeRequest.clauseNumber}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Change Request Details */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5" />
              Change Request Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <Label className="text-sm font-medium text-gray-600 dark:text-gray-400">Current Clause</Label>
                  <div className="mt-2 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border">
                    <p className="text-sm text-gray-700 dark:text-gray-300">{changeRequest.currentClause}</p>
                  </div>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-600 dark:text-gray-400">Proposed Change</Label>
                  <div className="mt-2 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                    <p className="text-sm text-blue-800 dark:text-blue-200">{changeRequest.proposedChange}</p>
                  </div>
                </div>
              </div>
              <div className="space-y-4">
                <div>
                  <Label className="text-sm font-medium text-gray-600 dark:text-gray-400">Justification</Label>
                  <div className="mt-2 p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
                    <p className="text-sm text-green-800 dark:text-green-200">{changeRequest.justification}</p>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Requester Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Requester Information
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label className="text-sm font-medium text-gray-600 dark:text-gray-400">Name</Label>
                <p className="font-semibold">
                  {changeRequest.requestedBy?.firstName} {changeRequest.requestedBy?.lastName}
                </p>
              </div>
              <div>
                <Label className="text-sm font-medium text-gray-600 dark:text-gray-400">Email</Label>
                <p className="font-semibold">{changeRequest.requestedBy?.email}</p>
              </div>
              <div>
                <Label className="text-sm font-medium text-gray-600 dark:text-gray-400">Department</Label>
                <p className="font-semibold flex items-center gap-1">
                  <Building className="h-4 w-4" />
                  {changeRequest.requestedBy?.department?.name || 'N/A'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Timeline */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Timeline
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                <div>
                  <p className="font-semibold">Change Request Submitted</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {new Date(changeRequest.createdAt).toLocaleString()}
                  </p>
                </div>
              </div>
              {changeRequest.updatedAt !== changeRequest.createdAt && (
                <div className="flex items-center gap-4">
                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                  <div>
                    <p className="font-semibold">Last Updated</p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {new Date(changeRequest.updatedAt).toLocaleString()}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>



        {/* Approval Actions */}
        {(canApprove || canReject) && (
          <Card className="border-yellow-200 dark:border-yellow-800 bg-gradient-to-r from-yellow-50 to-orange-50 dark:from-yellow-900/20 dark:to-orange-900/20">
            <CardHeader>
              <CardTitle className="text-yellow-800 dark:text-yellow-200 flex items-center gap-2">
                <AlertTriangle className="h-5 w-5" />
                Change Request Review Required
              </CardTitle>
              <CardDescription className="text-yellow-700 dark:text-yellow-300">
                You have permission to review and approve or reject this change request.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-3">
                {canApprove && (
                  <Button
                    onClick={() => setShowApprovalDialog(true)}
                    className="bg-green-600 hover:bg-green-700 text-white"
                  >
                    <CheckCircle className="mr-2 h-4 w-4" />
                    Approve
                  </Button>
                )}
                {canReject && (
                  <Button
                    onClick={() => setShowRejectionDialog(true)}
                    variant="destructive"
                  >
                    <XCircle className="mr-2 h-4 w-4" />
                    Reject
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Apply Changes Actions */}
        {canApply && (
          <Card className="border-green-200 dark:border-green-800 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20">
            <CardHeader>
              <CardTitle className="text-green-800 dark:text-green-200 flex items-center gap-2">
                <CheckCircle className="h-5 w-5" />
                Apply Changes to Document
              </CardTitle>
              <CardDescription className="text-green-700 dark:text-green-300">
                This change request has been approved. You can now apply the changes to the document.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-3">
                <Button
                  onClick={() => setShowApplyDialog(true)}
                  className="bg-green-600 hover:bg-green-700 text-white"
                >
                  <CheckCircle className="mr-2 h-4 w-4" />
                  Apply Changes
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Approval History */}
        {changeRequest.approvals && changeRequest.approvals.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Approval History</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {changeRequest.approvals.map((approval, index) => (
                  <div key={approval.id} className="flex items-start gap-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <div className={`w-3 h-3 rounded-full mt-2 ${
                      approval.status === 'APPROVED' ? 'bg-green-500' : 
                      approval.status === 'REJECTED' ? 'bg-red-500' : 'bg-yellow-500'
                    }`}></div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-2">
                        <p className="font-semibold">
                          {approval.approvedBy?.firstName} {approval.approvedBy?.lastName}
                          <span className="text-sm text-gray-600 dark:text-gray-400 ml-2">
                            ({approval.approvedBy?.role?.name})
                          </span>
                        </p>
                        <Badge className={
                          approval.status === 'APPROVED' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                          approval.status === 'REJECTED' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' :
                          'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                        }>
                          {approval.status}
                        </Badge>
                      </div>
                      {approval.comment && (
                        <p className="text-sm text-gray-600 dark:text-gray-400">{approval.comment}</p>
                      )}
                      <p className="text-xs text-gray-500 mt-2">
                        {new Date(approval.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Approval Dialog */}
      <Dialog open={showApprovalDialog} onOpenChange={setShowApprovalDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approve Change Request</DialogTitle>
            <DialogDescription>
              Please provide a comment explaining your approval decision.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="approval-comment">Comment</Label>
              <Textarea
                id="approval-comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Enter your approval comment..."
                rows={3}
                required
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowApprovalDialog(false)} disabled={actionLoading}>
              Cancel
            </Button>
            <Button onClick={handleApprove} disabled={actionLoading || !comment.trim()}>
              {actionLoading ? 'Approving...' : 'Approve'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Rejection Dialog */}
      <Dialog open={showRejectionDialog} onOpenChange={setShowRejectionDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Change Request</DialogTitle>
            <DialogDescription>
              Please provide a reason for rejecting this change request.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="rejection-comment">Reason for Rejection</Label>
              <Textarea
                id="rejection-comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Enter the reason for rejection..."
                rows={3}
                required
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRejectionDialog(false)} disabled={actionLoading}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleReject} disabled={actionLoading || !comment.trim()}>
              {actionLoading ? 'Rejecting...' : 'Reject'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Apply Changes Dialog */}
      <Dialog open={showApplyDialog} onOpenChange={setShowApplyDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Apply Changes to Document</DialogTitle>
            <DialogDescription>
              Upload the updated document with the approved changes applied. This will create a new version of the document.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {/* File Upload */}
            <div>
              <Label htmlFor="updated-file">Updated Document (PDF) <span className="text-red-500">*</span></Label>
              <div className="mt-2 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-4 text-center">
                <input
                  id="updated-file"
                  type="file"
                  accept="application/pdf"
                  onChange={handleFileChange}
                  className="hidden"
                  required
                />
                <label htmlFor="updated-file" className="cursor-pointer">
                  <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    {updatedFile ? (
                      <div>
                        <p className="font-medium text-green-600">{updatedFile.name}</p>
                        <p className="text-xs">{(updatedFile.size / 1024 / 1024).toFixed(2)} MB</p>
                      </div>
                    ) : (
                      <div>
                        <p className="font-medium">Click to select updated PDF file</p>
                        <p className="text-xs">Maximum size: 10MB</p>
                      </div>
                    )}
                  </div>
                </label>
              </div>
            </div>

            {/* Optional Comment */}
            <div>
              <Label htmlFor="apply-comment">Comment (Optional)</Label>
              <Textarea
                id="apply-comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Enter a comment explaining the changes applied (optional)..."
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => {
                setShowApplyDialog(false);
                setUpdatedFile(null);
                setComment('');
              }} 
              disabled={actionLoading}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleApply} 
              disabled={actionLoading || !updatedFile}
            >
              {actionLoading ? 'Applying...' : 'Apply Changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
} 
