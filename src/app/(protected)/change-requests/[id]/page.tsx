"use client";
import { getChangeRequest, approveChangeRequest, rejectChangeRequest, verifyChangeRequest } from '@/api/changeRequest';
import { useAuth } from '@/context/auth-context';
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
  ExternalLink
} from 'lucide-react';
import type { ChangeRequest } from '@/api/changeRequest';

export default function ChangeRequestDetailsPage() {
  const { token, user } = useAuth();
  const router = useRouter();
  const params = useParams();
  const id = typeof params.id === 'string' ? params.id : Array.isArray(params.id) ? params.id[0] : '';

  const [loading, setLoading] = useState(true);
  const [changeRequest, setChangeRequest] = useState<ChangeRequest | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [comment, setComment] = useState('');
  const [showApprovalDialog, setShowApprovalDialog] = useState(false);
  const [showRejectionDialog, setShowRejectionDialog] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Check if user is HOD
  const isHOD = (
    user?.roles?.some((role: any) => {
      if (typeof role === 'string') return role.toUpperCase() === 'HOD';
      if (typeof role === 'object' && role.name) return role.name.toUpperCase() === 'HOD';
      return false;
    }) ||
    (user?.defaultRole?.name?.toUpperCase() === 'HOD')
  ) || false;

  // Check if user is Principal
  const isPrincipal = (
    user?.roles?.some((role: any) => {
      if (typeof role === 'string') return role.toUpperCase() === 'PRINCIPAL';
      if (typeof role === 'object' && role.name) return role.name.toUpperCase() === 'PRINCIPAL';
      return false;
    }) ||
    (user?.defaultRole?.name?.toUpperCase() === 'PRINCIPAL')
  ) || false;

  // Get user department id from multiple possible sources
  const userDepartmentId =
    user?.department?.id ||
    user?.primaryDepartment?.id ||
    (user?.headedDepartments?.length ? user.headedDepartments[0].id : undefined);

  // Check if user can approve this change request
  // HOD can approve if: they are HOD, same department, and status is UNDER_REVIEW
  // Principal can approve if: they are Principal and status is UNDER_REVIEW (after HOD approval)
  const canApprove = (isHOD && 
    changeRequest?.requestedBy?.department?.id && 
    userDepartmentId === changeRequest.requestedBy.department.id &&
    changeRequest?.status === 'UNDER_REVIEW') ||
    (isPrincipal && changeRequest?.status === 'UNDER_REVIEW');

  // Debug logging
  console.log('Debug - User roles:', user?.roles);
  console.log('Debug - Is HOD:', isHOD);
  console.log('Debug - Is Principal:', isPrincipal);
  console.log('Debug - User department:', user?.department);
  console.log('Debug - User primaryDepartment:', user?.primaryDepartment);
  console.log('Debug - User headedDepartments:', user?.headedDepartments);
  console.log('Debug - userDepartmentId:', userDepartmentId);
  console.log('Debug - Requester department:', changeRequest?.requestedBy?.department);
  console.log('Debug - Change request status:', changeRequest?.status);
  console.log('Debug - Can approve:', canApprove);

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
      let updatedRequest;
      if (isPrincipal) {
        // Principal uses verifyChangeRequest
        updatedRequest = await verifyChangeRequest(id, true, comment, token);
        toast.success('Change request verified successfully! MR will be notified to implement changes.');
      } else {
        // HOD uses approveChangeRequest
        updatedRequest = await approveChangeRequest(id, comment, token);
        toast.success('Change request approved successfully! Principal will be notified for verification.');
      }
      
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
      let updatedRequest;
      if (isPrincipal) {
        // Principal uses verifyChangeRequest with verified: false
        updatedRequest = await verifyChangeRequest(id, false, comment, token);
        toast.success('HOD approval declined. Change request will be returned for revision.');
      } else {
        // HOD uses rejectChangeRequest
        updatedRequest = await rejectChangeRequest(id, comment, token);
        toast.success('Change request rejected successfully! Requester will be notified.');
      }
      
      setChangeRequest(updatedRequest);
      setShowRejectionDialog(false);
      setComment('');
    } catch (err: any) {
      toast.error(err.message || 'Failed to reject change request');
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
        {getStatusBadge(changeRequest.status)}
      </div>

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
        {canApprove && (
          <Card className="border-yellow-200 dark:border-yellow-800 bg-gradient-to-r from-yellow-50 to-orange-50 dark:from-yellow-900/20 dark:to-orange-900/20">
            <CardHeader>
              <CardTitle className="text-yellow-800 dark:text-yellow-200 flex items-center gap-2">
                <AlertTriangle className="h-5 w-5" />
                {isHOD ? 'HOD Review Required' : 'Principal Review Required'}
              </CardTitle>
              <CardDescription className="text-yellow-700 dark:text-yellow-300">
                {isHOD 
                  ? `As the HOD of ${changeRequest.requestedBy?.department?.name}, you need to review and approve or reject this change request.`
                  : 'As the Principal, you need to review and approve or reject this change request that has been approved by the HOD.'
                }
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-3">
                <Button
                  onClick={() => setShowApprovalDialog(true)}
                  className="bg-green-600 hover:bg-green-700 text-white"
                >
                  <CheckCircle className="mr-2 h-4 w-4" />
                  Approve
                </Button>
                <Button
                  onClick={() => setShowRejectionDialog(true)}
                  variant="destructive"
                >
                  <XCircle className="mr-2 h-4 w-4" />
                  Reject
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Debug Information for HODs and Principals */}
        {(isHOD || isPrincipal) && !canApprove && (
          <Card className="border-blue-200 dark:border-blue-800 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20">
            <CardHeader>
              <CardTitle className="text-blue-800 dark:text-blue-200 flex items-center gap-2">
                <AlertTriangle className="h-5 w-5" />
                Debug Information
              </CardTitle>
              <CardDescription className="text-blue-700 dark:text-blue-300">
                You are an {isHOD ? 'HOD' : 'Principal'} but cannot approve this change request. Here's why:
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div>• Your roles: {user?.roles?.map((r: any) => r.name || r).join(', ')}</div>
              <div>• Is HOD: {isHOD ? 'Yes' : 'No'}</div>
              <div>• Is Principal: {isPrincipal ? 'Yes' : 'No'}</div>
              {isHOD && (
                <>
                  <div>• Your department: {user?.department?.name || 'Not set'} (ID: {user?.department?.id || 'Not set'})</div>
                  <div>• Your primary department: {user?.primaryDepartment?.name || 'Not set'} (ID: {user?.primaryDepartment?.id || 'Not set'})</div>
                  <div>• Your headed departments: {user?.headedDepartments?.map((d: any) => `${d.name} (ID: ${d.id})`).join(', ')}</div>
                  <div>• Requester's department: {changeRequest.requestedBy?.department?.name || 'Not set'} (ID: {changeRequest.requestedBy?.department?.id || 'Not set'})</div>
                  <div>• Departments match: {userDepartmentId === changeRequest.requestedBy?.department?.id ? 'Yes' : 'No'}</div>
                </>
              )}
              <div>• Change request status: {changeRequest.status}</div>
              <div>• Status is UNDER_REVIEW: {changeRequest.status === 'UNDER_REVIEW' ? 'Yes' : 'No'}</div>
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
    </div>
  );
} 