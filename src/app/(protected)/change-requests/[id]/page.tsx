"use client";
import { getChangeRequest, approveChangeRequest, rejectChangeRequest, verifyChangeRequest, applyChangeRequest } from '@/api/changeRequest';
import { useAuth } from '@/context/auth-context';
import { usePermissionAction } from '@/hooks/usePermissionAction';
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
  const { executeWithPermission } = usePermissionAction();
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
    await executeWithPermission(
      'documentChangeRequest:approve',
      async () => {
        setShowApprovalDialog(true);
      },
      {
        permissionDeniedMessage: 'You don\'t have permission to approve change requests.'
      }
    );
  };

  const handleReject = async () => {
    await executeWithPermission(
      'documentChangeRequest:reject',
      async () => {
        setShowRejectionDialog(true);
      },
      {
        permissionDeniedMessage: 'You don\'t have permission to reject change requests.'
      }
    );
  };

  const handleApply = async () => {
    await executeWithPermission(
      'documentChangeRequest:apply',
      async () => {
        setShowApplyDialog(true);
      },
      {
        permissionDeniedMessage: 'You don\'t have permission to apply change requests.'
      }
    );
  };

  const executeApproval = async () => {
    if (!changeRequest || !comment.trim() || !id || !token) {
      toast.error('Please provide a comment for approval');
      return;
    }

    setActionLoading(true);
    try {
      await approveChangeRequest(changeRequest.id, comment, token);
      toast.success('Change request approved successfully');
      setShowApprovalDialog(false);
      setComment('');
      // Refresh the change request data
      const updatedRequest = await getChangeRequest(id, token);
      setChangeRequest(updatedRequest);
    } catch (error: any) {
      toast.error(error.message || 'Failed to approve change request');
    } finally {
      setActionLoading(false);
    }
  };

  const executeRejection = async () => {
    if (!changeRequest || !comment.trim() || !id || !token) {
      toast.error('Please provide a comment for rejection');
      return;
    }

    setActionLoading(true);
    try {
      await rejectChangeRequest(changeRequest.id, comment, token);
      toast.success('Change request rejected successfully');
      setShowRejectionDialog(false);
      setComment('');
      // Refresh the change request data
      const updatedRequest = await getChangeRequest(id, token);
      setChangeRequest(updatedRequest);
    } catch (error: any) {
      toast.error(error.message || 'Failed to reject change request');
    } finally {
      setActionLoading(false);
    }
  };

  const executeApply = async () => {
    if (!changeRequest || !updatedFile || !id || !token) {
      toast.error('Please select a file to upload');
      return;
    }

    setActionLoading(true);
    try {
      await applyChangeRequest(changeRequest.id, updatedFile, token);
      toast.success('Change request applied successfully');
      setShowApplyDialog(false);
      setUpdatedFile(null);
      // Refresh the change request data
      const updatedRequest = await getChangeRequest(id, token);
      setChangeRequest(updatedRequest);
    } catch (error: any) {
      toast.error(error.message || 'Failed to apply change request');
    } finally {
      setActionLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type !== 'application/pdf') {
        toast.error('Please select a PDF file');
        return;
      }
      setUpdatedFile(file);
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      'UNDER_REVIEW': { variant: 'outline', icon: Clock, color: 'text-yellow-600' },
      'APPROVED': { variant: 'default', icon: CheckCircle, color: 'text-green-600' },
      'REJECTED': { variant: 'destructive', icon: AlertTriangle, color: 'text-red-600' },
      'APPLIED': { variant: 'secondary', icon: CheckCircle, color: 'text-blue-600' }
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig['UNDER_REVIEW'];
    const Icon = config.icon;

    return (
      <Badge variant={config.variant as any} className="flex items-center gap-1">
        <Icon className={`h-3 w-3 ${config.color}`} />
        {status.replace('_', ' ')}
      </Badge>
    );
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-6 max-w-4xl">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
          <div className="h-32 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  if (error || !changeRequest) {
    return (
      <div className="container mx-auto px-4 py-6 max-w-4xl">
        <div className="text-center py-12">
          <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Change Request Not Found
          </h2>
          <p className="text-gray-600 mb-6">
            {error || 'The change request you are looking for could not be found.'}
          </p>
          <Button onClick={() => router.push('/change-requests')} variant="outline">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Change Requests
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-6 max-w-4xl">
      {/* Header */}
      <div className="mb-6">
        <Button
          variant="ghost"
          onClick={() => router.push('/change-requests')}
          className="mb-4 text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Change Requests
        </Button>
        
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              Change Request Details
            </h1>
            <p className="text-gray-600">
              Review and manage change request for document
            </p>
          </div>
          
          <div className="flex items-center gap-3">
            {getStatusBadge(changeRequest.status)}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Change Request Details */}
        <div className="lg:col-span-2 space-y-6">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5" />
                Change Request Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-gray-600">Clause Number</Label>
                  <p className="text-lg font-semibold">{changeRequest.clauseNumber}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-600">Status</Label>
                  <div className="mt-1">
                    {getStatusBadge(changeRequest.status)}
                  </div>
                </div>
              </div>
              
              <div>
                <Label className="text-sm font-medium text-gray-600">Current Clause</Label>
                <div className="mt-2 p-3 bg-gray-50 rounded-lg text-sm">
                  {changeRequest.currentClause}
                </div>
              </div>
              
              <div>
                <Label className="text-sm font-medium text-gray-600">Proposed Change</Label>
                <div className="mt-2 p-3 bg-blue-50 rounded-lg text-sm border border-blue-200">
                  {changeRequest.proposedChange}
                </div>
              </div>
              
              <div>
                <Label className="text-sm font-medium text-gray-600">Justification</Label>
                <div className="mt-2 p-3 bg-gray-50 rounded-lg text-sm">
                  {changeRequest.justification}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Document Information */}
          {changeRequest.document && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Document Information
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-gray-900">{changeRequest.document.title}</h3>
                    <p className="text-sm text-gray-600">Document ID: {changeRequest.document.id}</p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => changeRequest.document && router.push(`/documents/${changeRequest.document.id}`)}
                  >
                    <ExternalLink className="h-4 w-4 mr-1" />
                    View Document
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Approval History */}
          {changeRequest.approvals && changeRequest.approvals.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  Approval History
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {changeRequest.approvals.map((approval, index) => (
                    <div key={index} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                      <div className={`p-1 rounded-full ${
                        approval.status === 'APPROVED' ? 'bg-green-100' : 'bg-red-100'
                      }`}>
                        {approval.status === 'APPROVED' ? (
                          <CheckCircle className="h-3 w-3 text-green-600" />
                        ) : (
                          <XCircle className="h-3 w-3 text-red-600" />
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="text-sm font-medium">
                          {approval.approvedBy?.firstName} {approval.approvedBy?.lastName}
                          {approval.approvedBy?.role && (
                            <span className="text-gray-500 ml-2">({approval.approvedBy.role.name})</span>
                          )}
                        </div>
                        {approval.comment && (
                          <div className="text-sm text-gray-600 mt-1">
                            "{approval.comment}"
                          </div>
                        )}
                      </div>
                      <div className="text-xs text-gray-500">
                        {new Date(approval.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Requester Information */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Requester</CardTitle>
            </CardHeader>
            <CardContent>
                              <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                    <User className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-medium">
                      {changeRequest.requestedBy?.firstName} {changeRequest.requestedBy?.lastName}
                    </p>
                    <p className="text-sm text-gray-600">{changeRequest.requestedBy?.email}</p>
                    {changeRequest.requestedBy?.department && (
                      <p className="text-sm text-gray-500">
                        {changeRequest.requestedBy.department.name}
                      </p>
                    )}
                  </div>
                </div>
            </CardContent>
          </Card>

          {/* Actions */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {/* Always render buttons - permissions checked on click */}
              {changeRequest.status === 'UNDER_REVIEW' && (
                <>
                  <Button
                    onClick={handleApprove}
                    className="w-full bg-green-600 hover:bg-green-700"
                  >
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Approve
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleReject}
                    className="w-full border-red-200 text-red-700 hover:bg-red-50"
                  >
                    <XCircle className="h-4 w-4 mr-2" />
                    Reject
                  </Button>
                </>
              )}
              
              {changeRequest.status === 'APPROVED' && (
                <Button
                  onClick={handleApply}
                  className="w-full bg-purple-600 hover:bg-purple-700"
                >
                  <Upload className="h-4 w-4 mr-2" />
                  Apply Changes
                </Button>
              )}
              
              <Button
                variant="outline"
                onClick={() => window.location.reload()}
                className="w-full"
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh
              </Button>
            </CardContent>
          </Card>

          {/* Metadata */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Created</span>
                <span>{new Date(changeRequest.createdAt).toLocaleDateString()}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Updated</span>
                <span>{new Date(changeRequest.updatedAt).toLocaleDateString()}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Approval Dialog */}
      <Dialog open={showApprovalDialog} onOpenChange={setShowApprovalDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approve Change Request</DialogTitle>
            <DialogDescription>
              Are you sure you want to approve this change request?
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="approval-comment">Comment (required)</Label>
              <Textarea
                id="approval-comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Add a comment for approval..."
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowApprovalDialog(false)}>
              Cancel
            </Button>
            <Button onClick={executeApproval} disabled={actionLoading || !comment.trim()}>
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
              Are you sure you want to reject this change request?
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="rejection-comment">Comment (required)</Label>
              <Textarea
                id="rejection-comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Add a comment for rejection..."
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRejectionDialog(false)}>
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={executeRejection} 
              disabled={actionLoading || !comment.trim()}
            >
              {actionLoading ? 'Rejecting...' : 'Reject'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Apply Dialog */}
      <Dialog open={showApplyDialog} onOpenChange={setShowApplyDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Apply Change Request</DialogTitle>
            <DialogDescription>
              Upload the updated document with the approved changes.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="updated-file">Updated Document (PDF)</Label>
              <input
                id="updated-file"
                type="file"
                accept="application/pdf"
                onChange={handleFileChange}
                className="mt-1 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
              />
              <p className="text-xs text-gray-500 mt-1">
                Upload the updated document with the approved changes. This will create a new version and archive the previous one.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowApplyDialog(false)}>
              Cancel
            </Button>
            <Button onClick={executeApply} disabled={actionLoading || !updatedFile}>
              {actionLoading ? 'Applying...' : 'Apply Changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
} 
