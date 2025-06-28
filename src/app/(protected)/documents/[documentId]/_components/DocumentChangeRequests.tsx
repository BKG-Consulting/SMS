"use client";
import React, { useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { toast } from "react-toastify";
import { useAuth } from "@/context/auth-context";
import { CheckCircle, XCircle, Eye, Clock, AlertCircle, CheckSquare, Upload, FileText } from "lucide-react";
import { approveChangeRequest, rejectChangeRequest, verifyChangeRequest, applyChangeRequest } from "@/api/changeRequest";

interface ChangeRequest {
  id: string;
  clauseNumber: string;
  currentClause: string;
  proposedChange: string;
  justification: string;
  status: 'UNDER_REVIEW' | 'HOD_APPROVED' | 'APPROVED' | 'REJECTED' | 'VERIFICATION_DECLINED' | 'APPLIED';
  requestedBy: {
    firstName: string;
    lastName: string;
    department?: {
      id?: string;
      name: string;
    };
  };
  approvals?: Array<{
    status: string;
    comment?: string;
    approvedBy: {
      firstName: string;
      lastName: string;
    };
    role: {
      name: string;
    };
    createdAt: string;
  }>;
}

interface DocumentChangeRequestsProps {
  changeRequests: ChangeRequest[] | null;
  loading: boolean;
  highlightId?: string;
  onSuccess?: () => void;
}

export function DocumentChangeRequests({ changeRequests, loading, highlightId, onSuccess }: DocumentChangeRequestsProps) {
  const { token, user } = useAuth();
  const [selectedRequest, setSelectedRequest] = useState<ChangeRequest | null>(null);
  const [actionDialog, setActionDialog] = useState<'approve' | 'reject' | 'verify' | 'apply' | null>(null);
  const [comment, setComment] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [processing, setProcessing] = useState(false);
  const cardRefs = React.useRef<{ [id: string]: HTMLDivElement | null }>({});

  // Scroll to and highlight the card if highlightId is set
  React.useEffect(() => {
    if (highlightId && cardRefs.current[highlightId]) {
      cardRefs.current[highlightId]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [highlightId, changeRequests]);

  // Get user roles
  const userRoles = user?.roles?.map((ur: { name: string }) => ur.name) || [];
  const isHOD = userRoles.includes('HOD');
  const isPrincipal = userRoles.includes('Principal');
  const isMR = userRoles.includes('MR');

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'UNDER_REVIEW':
        return <Badge variant="secondary" className="flex items-center gap-1"><Clock className="h-3 w-3" />Under Review</Badge>;
      case 'HOD_APPROVED':
        return <Badge variant="outline" className="flex items-center gap-1"><CheckSquare className="h-3 w-3" />HOD Approved</Badge>;
      case 'APPROVED':
        return <Badge variant="default" className="flex items-center gap-1"><CheckCircle className="h-3 w-3" />Approved</Badge>;
      case 'REJECTED':
        return <Badge variant="destructive" className="flex items-center gap-1"><XCircle className="h-3 w-3" />Rejected</Badge>;
      case 'VERIFICATION_DECLINED':
        return <Badge variant="destructive" className="flex items-center gap-1"><AlertCircle className="h-3 w-3" />Verification Declined</Badge>;
      case 'APPLIED':
        return <Badge variant="secondary" className="flex items-center gap-1"><CheckCircle className="h-3 w-3" />Applied</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const canApprove = (request: ChangeRequest) => {
    if (!isHOD) return false;
    if (request.status !== 'UNDER_REVIEW') return false;
    // HOD can only approve requests from their department
    return user?.department?.id && user.department.id === request.requestedBy?.department?.id;
  };

  const canReject = (request: ChangeRequest) => {
    if (!isHOD) return false;
    if (request.status !== 'UNDER_REVIEW') return false;
    // HOD can only reject requests from their department
    return user?.department?.id && user.department.id === request.requestedBy?.department?.id;
  };

  const canVerify = (request: ChangeRequest) => {
    if (!isPrincipal) return false;
    return request.status === 'HOD_APPROVED';
  };

  const canApply = (request: ChangeRequest) => {
    if (!isMR) return false;
    return request.status === 'APPROVED';
  };

  const handleAction = async () => {
    if (!selectedRequest || !actionDialog) return;
    setProcessing(true);
    try {
      if (actionDialog === 'approve') {
        await approveChangeRequest(selectedRequest.id, comment, token);
        toast.success('Change request approved successfully');
      } else if (actionDialog === 'reject') {
        await rejectChangeRequest(selectedRequest.id, comment, token);
        toast.success('Change request rejected successfully');
      } else if (actionDialog === 'verify') {
        await verifyChangeRequest(selectedRequest.id, true, comment, token);
        toast.success('Change request verified successfully');
      } else if (actionDialog === 'apply') {
        if (!selectedFile) {
          toast.error('Please select a file to upload');
          setProcessing(false);
          return;
        }
        await applyChangeRequest(selectedRequest.id, selectedFile, token);
        toast.success('Change request applied successfully');
      }
      if (onSuccess) {
        onSuccess();
      }
    } catch (error: any) {
      toast.error(error.message || 'Action failed');
    } finally {
      setProcessing(false);
      setActionDialog(null);
      setSelectedRequest(null);
      setComment('');
      setSelectedFile(null);
    }
  };

  const handleVerifyDecline = async () => {
    if (!selectedRequest) return;
    setProcessing(true);
    try {
      await verifyChangeRequest(selectedRequest.id, false, comment, token);
      toast.success('HOD approval declined');
      if (onSuccess) {
        onSuccess();
      }
    } catch (error: any) {
      toast.error(error.message || 'Action failed');
    } finally {
      setProcessing(false);
      setActionDialog(null);
      setSelectedRequest(null);
      setComment('');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type !== 'application/pdf') {
        toast.error('Please select a PDF file');
        return;
      }
      setSelectedFile(file);
    }
  };

  if (loading) {
    return <Skeleton className="h-32 w-full rounded" />;
  }

  if (!changeRequests || changeRequests.length === 0) {
    return <div className="text-gray-400 italic">No change requests found for this document.</div>;
  }

  return (
    <div className="space-y-4">
      {changeRequests.map((request) => (
        <Card
          key={request.id}
          ref={el => { cardRefs.current[request.id] = el; }}
          className={`border-l-4 border-l-blue-500 transition-all duration-300 ${
            highlightId === request.id ? 'ring-2 ring-primary ring-offset-2 bg-blue-50 dark:bg-blue-900/30' : ''
          }`}
        >
          <CardHeader>
            <div className="flex justify-between items-start">
              <div>
                <CardTitle className="text-lg">Clause {request.clauseNumber}</CardTitle>
                <p className="text-sm text-gray-600">
                  Requested by {request.requestedBy.firstName} {request.requestedBy.lastName}
                  {request.requestedBy.department && ` (${request.requestedBy.department.name})`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {getStatusBadge(request.status)}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <Label className="text-sm font-medium">Current Clause</Label>
                <p className="text-sm text-gray-600 mt-1 line-clamp-3">{request.currentClause}</p>
              </div>
              <div>
                <Label className="text-sm font-medium">Proposed Change</Label>
                <p className="text-sm text-gray-600 mt-1 line-clamp-3">{request.proposedChange}</p>
              </div>
            </div>
            <div className="mb-4">
              <Label className="text-sm font-medium">Justification</Label>
              <p className="text-sm text-gray-600 mt-1">{request.justification}</p>
            </div>
            {/* Action Buttons */}
            <div className="flex gap-2">
              {canApprove(request) && (
                <Button
                  size="sm"
                  onClick={() => {
                    setSelectedRequest(request);
                    setActionDialog('approve');
                  }}
                  className="bg-green-600 hover:bg-green-700"
                >
                  <CheckCircle className="h-4 w-4 mr-1" />
                  Approve
                </Button>
              )}
              {canReject(request) && (
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => {
                    setSelectedRequest(request);
                    setActionDialog('reject');
                  }}
                >
                  <XCircle className="h-4 w-4 mr-1" />
                  Reject
                </Button>
              )}
              {canVerify(request) && (
                <>
                  <Button
                    size="sm"
                    onClick={() => {
                      setSelectedRequest(request);
                      setActionDialog('verify');
                    }}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    <CheckSquare className="h-4 w-4 mr-1" />
                    Verify
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => {
                      setSelectedRequest(request);
                      setActionDialog('verify');
                    }}
                  >
                    <XCircle className="h-4 w-4 mr-1" />
                    Decline
                  </Button>
                </>
              )}
              {canApply(request) && (
                <Button
                  size="sm"
                  onClick={() => {
                    setSelectedRequest(request);
                    setActionDialog('apply');
                  }}
                  className="bg-purple-600 hover:bg-purple-700"
                >
                  <Upload className="h-4 w-4 mr-1" />
                  Apply Changes
                </Button>
              )}
            </div>
            {/* Approval History */}
            {request.approvals && request.approvals.length > 0 && (
              <div className="mt-4 pt-4 border-t">
                <Label className="text-sm font-medium">Approval History</Label>
                <div className="space-y-2 mt-2">
                  {request.approvals.map((approval, index) => (
                    <div key={index} className="flex items-center gap-2 text-sm">
                      <Badge variant={approval.status === 'APPROVED' ? 'default' : 'destructive'}>
                        {approval.role.name}
                      </Badge>
                      <span>{approval.approvedBy.firstName} {approval.approvedBy.lastName}</span>
                      <span className="text-gray-500">
                        {new Date(approval.createdAt).toLocaleDateString()}
                      </span>
                      {approval.comment && (
                        <span className="text-gray-600">- {approval.comment}</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      ))}
      {/* Action Dialog */}
      <Dialog open={!!actionDialog} onOpenChange={() => setActionDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionDialog === 'approve' && 'Approve Change Request'}
              {actionDialog === 'reject' && 'Reject Change Request'}
              {actionDialog === 'verify' && 'Verify Change Request'}
              {actionDialog === 'apply' && 'Apply Changes & Upload Updated Document'}
            </DialogTitle>
            <DialogDescription>
              {actionDialog === 'approve' && 'This will approve the change request and send it to the Principal for review.'}
              {actionDialog === 'reject' && 'This will reject the change request and notify the requester.'}
              {actionDialog === 'verify' && 'This will verify the HOD approval and send it to MR for implementation.'}
              {actionDialog === 'apply' && 'Upload the updated document with the approved changes. This will create a new version and mark the change request as applied.'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {actionDialog === 'apply' && (
              <div>
                <Label htmlFor="file">Updated Document (PDF)</Label>
                <Input
                  id="file"
                  type="file"
                  accept="application/pdf"
                  onChange={handleFileChange}
                  className="mt-1"
                />
                {selectedFile && (
                  <div className="mt-2 flex items-center gap-2 text-sm text-green-600">
                    <FileText className="h-4 w-4" />
                    {selectedFile.name}
                  </div>
                )}
              </div>
            )}
            <div>
              <Label htmlFor="comment">Comment (Optional)</Label>
              <Textarea
                id="comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Add a comment explaining your decision..."
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setActionDialog(null)} disabled={processing}>
              Cancel
            </Button>
            {actionDialog === 'verify' ? (
              <>
                <Button
                  variant="destructive"
                  onClick={handleVerifyDecline}
                  disabled={processing}
                >
                  Decline
                </Button>
                <Button onClick={handleAction} disabled={processing}>
                  Verify
                </Button>
              </>
            ) : (
              <Button
                variant={actionDialog === 'reject' ? 'destructive' : 'default'}
                onClick={handleAction}
                disabled={processing || (actionDialog === 'apply' && !selectedFile)}
              >
                {processing ? 'Processing...' : 
                 actionDialog === 'approve' ? 'Approve' : 
                 actionDialog === 'reject' ? 'Reject' : 
                 actionDialog === 'apply' ? 'Apply Changes' : 'Confirm'}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
} 