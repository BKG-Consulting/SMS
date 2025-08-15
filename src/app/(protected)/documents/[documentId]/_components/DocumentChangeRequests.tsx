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
import { toast } from "sonner";
import { useAuth } from "@/context/auth-context";
import { 
  CheckCircle, 
  XCircle, 
  Eye, 
  Clock, 
  AlertCircle, 
  CheckSquare, 
  Upload, 
  FileText,
  User,
  Calendar,
  Building,
  MessageSquare,
  Activity,
  ArrowRight,
  Check,
  X
} from "lucide-react";
import { approveChangeRequest, rejectChangeRequest, verifyChangeRequest, applyChangeRequest } from "@/api/changeRequest";
import { createRoleManager } from "@/utils/roleUtils";
import { usePermissions } from "@/context/permission-context";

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
  const { hasPermission } = usePermissions();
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

  // Get user roles and permissions using the new system
  const roleManager = createRoleManager(user);
  const isHOD = roleManager.isHOD() || roleManager.hasRole('HOD AUDITOR');
  const isPrincipal = roleManager.isPrincipal();
  const isMR = roleManager.isMR();
  
  // Permission-based checks for change request actions
  const canApproveChangeRequest = hasPermission('documentChangeRequest:approve');
  const canRejectChangeRequest = hasPermission('documentChangeRequest:reject');
  const canVerifyChangeRequest = hasPermission('documentChangeRequest:verify');
  const canApplyChangeRequest = hasPermission('document:publish'); // MRs can apply changes

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'UNDER_REVIEW':
        return (
          <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-400 dark:border-yellow-800">
            <Clock className="h-3 w-3 mr-1" />
            Under Review
          </Badge>
        );
      case 'HOD_APPROVED':
        return (
          <Badge className="bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800">
            <CheckSquare className="h-3 w-3 mr-1" />
            HOD Approved
          </Badge>
        );
      case 'APPROVED':
        return (
          <Badge className="bg-green-100 text-green-800 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800">
            <CheckCircle className="h-3 w-3 mr-1" />
            Approved
          </Badge>
        );
      case 'REJECTED':
        return (
          <Badge className="bg-red-100 text-red-800 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800">
            <XCircle className="h-3 w-3 mr-1" />
            Rejected
          </Badge>
        );
      case 'VERIFICATION_DECLINED':
        return (
          <Badge className="bg-red-100 text-red-800 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800">
            <AlertCircle className="h-3 w-3 mr-1" />
            Verification Declined
          </Badge>
        );
      case 'APPLIED':
        return (
          <Badge className="bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-900/20 dark:text-purple-400 dark:border-purple-800">
            <CheckCircle className="h-3 w-3 mr-1" />
            Applied
          </Badge>
        );
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'UNDER_REVIEW':
        return 'border-l-yellow-500 bg-yellow-50 dark:bg-yellow-900/10';
      case 'HOD_APPROVED':
        return 'border-l-blue-500 bg-blue-50 dark:bg-blue-900/10';
      case 'APPROVED':
        return 'border-l-green-500 bg-green-50 dark:bg-green-900/10';
      case 'REJECTED':
      case 'VERIFICATION_DECLINED':
        return 'border-l-red-500 bg-red-50 dark:bg-red-900/10';
      case 'APPLIED':
        return 'border-l-purple-500 bg-purple-50 dark:bg-purple-900/10';
      default:
        return 'border-l-gray-500 bg-gray-50 dark:bg-gray-900/10';
    }
  };

  const canApprove = (request: ChangeRequest) => {
    // Check if user has permission to approve change requests
    if (!canApproveChangeRequest) return false;
    if (request.status !== 'UNDER_REVIEW') return false;
    
    // HOD can only approve requests from their department (if they have the role)
    if (isHOD) {
      const primaryDept = roleManager.getPrimaryDepartment();
      return primaryDept?.id && primaryDept.id === request.requestedBy?.department?.id;
    }
    
    return false;
  };

  const canReject = (request: ChangeRequest) => {
    // Check if user has permission to reject change requests
    if (!canRejectChangeRequest) return false;
    if (request.status !== 'UNDER_REVIEW') return false;
    
    // HOD can only reject requests from their department (if they have the role)
    if (isHOD) {
      const primaryDept = roleManager.getPrimaryDepartment();
      return primaryDept?.id && primaryDept.id === request.requestedBy?.department?.id;
    }
    
    return false;
  };

  const canVerify = (request: ChangeRequest) => {
    // Check if user has permission to verify change requests
    if (!canVerifyChangeRequest) return false;
    // Principal can verify HOD-approved requests
    return isPrincipal && request.status === 'HOD_APPROVED';
  };

  const canApply = (request: ChangeRequest) => {
    // Check if user has permission to apply change requests (publish documents)
    if (!canApplyChangeRequest) return false;
    // MR can apply approved requests
    return isMR && request.status === 'APPROVED';
  };

  const handleAction = async () => {
    if (!selectedRequest || !actionDialog) return;
    if (!token) {
      toast.error('Authentication token not available');
      return;
    }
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
        
        // Enhanced feedback for MR applying change request
        toast.info('🔄 Applying change request... This may take a moment.', {
          id: 'applying-change-request'
        });
        
        try {
          await applyChangeRequest(selectedRequest.id, selectedFile, token);
          
          // Dismiss the loading toast and show success
          toast.dismiss('applying-change-request');
          toast.success(
            `✅ Change request applied successfully! 
            
📄 Document has been updated with the new version.
🔄 Previous version has been archived.
📢 All users have been notified about the update.
            
The document is now live and available to all users.`,
            {
              duration: 8000,
            }
          );
          
          // Additional success feedback
          console.log('🎉 Change request applied successfully:', {
            changeRequestId: selectedRequest.id,
            fileName: selectedFile.name,
            fileSize: `${(selectedFile.size / 1024 / 1024).toFixed(2)} MB`
          });
        
        } catch (applyError: any) {
          // Dismiss the loading toast
          toast.dismiss('applying-change-request');
          
          // Enhanced error handling
          let errorMessage = 'Failed to apply change request';
          
          if (applyError.message) {
            if (applyError.message.includes('timeout')) {
              errorMessage = 'The operation timed out. Please try again with a smaller file or check your connection.';
            } else if (applyError.message.includes('file')) {
              errorMessage = 'File upload failed. Please ensure the file is a valid PDF and try again.';
            } else if (applyError.message.includes('permission') || applyError.message.includes('access')) {
              errorMessage = 'You do not have permission to apply this change request. Only MR (Management Representative) can apply approved change requests.';
            } else if (applyError.message.includes('status')) {
              errorMessage = 'This change request is not in the correct status for application. It must be approved first.';
            } else {
              errorMessage = applyError.message;
            }
          }
          
          toast.error(`❌ ${errorMessage}`, {
            duration: 6000,
          });
          
          console.error('❌ Failed to apply change request:', applyError);
          return; // Don't proceed with success callback
        }
      }
      
      if (onSuccess) {
        onSuccess();
      }
    } catch (error: any) {
      // Handle other action errors
      let errorMessage = 'Action failed';
      
      if (error.message) {
        if (error.message.includes('permission')) {
          errorMessage = 'You do not have permission to perform this action.';
        } else if (error.message.includes('timeout')) {
          errorMessage = 'The operation timed out. Please try again.';
        } else {
          errorMessage = error.message;
        }
      }
      
      toast.error(`❌ ${errorMessage}`);
      console.error('❌ Action failed:', error);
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
    if (!token) {
      toast.error('Authentication token not available');
      return;
    }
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
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Skeleton className="h-6 w-40 rounded" />
          <Skeleton className="h-6 w-16 rounded" />
        </div>
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="border-0 shadow-sm">
              <CardContent className="p-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Skeleton className="h-6 w-32 rounded" />
                    <Skeleton className="h-6 w-24 rounded" />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Skeleton className="h-4 w-full rounded" />
                    <Skeleton className="h-4 w-full rounded" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (!changeRequests || changeRequests.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="text-gray-400 text-4xl mb-4">📝</div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
          No Change Requests
        </h3>
        <p className="text-gray-600 dark:text-gray-400">
          No change requests have been submitted for this document yet.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-orange-100 dark:bg-orange-900/30 rounded-lg">
            <Activity className="h-5 w-5 text-orange-600 dark:text-orange-400" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Change Requests
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Track and manage document change requests
            </p>
          </div>
        </div>
        <Badge variant="outline" className="text-sm">
          {changeRequests.length} request{changeRequests.length !== 1 ? 's' : ''}
        </Badge>
      </div>

      {/* Change Requests List */}
      <div className="space-y-4">
        {changeRequests.map((request) => (
          <Card
            key={request.id}
            ref={el => { cardRefs.current[request.id] = el; }}
            className={`border-l-4 transition-all duration-300 hover:shadow-md ${
              getStatusColor(request.status)
            } ${
              highlightId === request.id ? 'ring-2 ring-primary ring-offset-2' : ''
            }`}
          >
            <CardContent className="p-6">
              <div className="space-y-4">
                {/* Header */}
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                      <MessageSquare className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div>
                      <h4 className="text-lg font-semibold text-gray-900 dark:text-white">
                        Clause {request.clauseNumber}
                      </h4>
                      <div className="flex items-center gap-2 mt-1">
                        {getStatusBadge(request.status)}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    {canApprove(request) && (
                      <Button
                        size="sm"
                        onClick={() => {
                          setSelectedRequest(request);
                          setActionDialog('approve');
                        }}
                        className="bg-green-600 hover:bg-green-700 text-white"
                      >
                        <Check className="h-4 w-4 mr-1" />
                        Approve
                      </Button>
                    )}
                    {canReject(request) && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setSelectedRequest(request);
                          setActionDialog('reject');
                        }}
                        className="border-red-200 text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-900/20"
                      >
                        <X className="h-4 w-4 mr-1" />
                        Reject
                      </Button>
                    )}
                    {canVerify(request) && (
                      <Button
                        size="sm"
                        onClick={() => {
                          setSelectedRequest(request);
                          setActionDialog('verify');
                        }}
                        className="bg-blue-600 hover:bg-blue-700 text-white"
                      >
                        <CheckCircle className="h-4 w-4 mr-1" />
                        Verify
                      </Button>
                    )}
                    {canApply(request) && (
                      <Button
                        size="sm"
                        onClick={() => {
                          setSelectedRequest(request);
                          setActionDialog('apply');
                        }}
                        className="bg-purple-600 hover:bg-purple-700 text-white"
                      >
                        <Upload className="h-4 w-4 mr-1" />
                        Apply
                      </Button>
                    )}
                  </div>
                </div>

                {/* Request Details */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div>
                      <h5 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Current Clause
                      </h5>
                      <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg text-sm text-gray-600 dark:text-gray-400">
                        {request.currentClause}
                      </div>
                    </div>
                    
                    <div>
                      <h5 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Proposed Change
                      </h5>
                      <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg text-sm text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                        {request.proposedChange}
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <div>
                      <h5 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Justification
                      </h5>
                      <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg text-sm text-gray-600 dark:text-gray-400">
                        {request.justification}
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div className="flex items-center gap-2 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                        <User className="h-4 w-4 text-gray-500" />
                        <div>
                          <div className="text-sm font-medium text-gray-700 dark:text-gray-300">
                            Requested By
                          </div>
                          <div className="text-sm text-gray-600 dark:text-gray-400">
                            {request.requestedBy.firstName} {request.requestedBy.lastName}
                          </div>
                        </div>
                      </div>
                      
                      {request.requestedBy.department && (
                        <div className="flex items-center gap-2 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                          <Building className="h-4 w-4 text-gray-500" />
                          <div>
                            <div className="text-sm font-medium text-gray-700 dark:text-gray-300">
                              Department
                            </div>
                            <div className="text-sm text-gray-600 dark:text-gray-400">
                              {request.requestedBy.department.name}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Approval History */}
                {request.approvals && request.approvals.length > 0 && (
                  <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
                    <h5 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                      Approval History
                    </h5>
                    <div className="space-y-2">
                      {request.approvals.map((approval, index) => (
                        <div key={index} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                          <div className={`p-1 rounded-full ${
                            approval.status === 'APPROVED' ? 'bg-green-100 dark:bg-green-900/30' :
                            approval.status === 'REJECTED' ? 'bg-red-100 dark:bg-red-900/30' :
                            'bg-gray-100 dark:bg-gray-800'
                          }`}>
                            {approval.status === 'APPROVED' ? (
                              <CheckCircle className="h-3 w-3 text-green-600 dark:text-green-400" />
                            ) : approval.status === 'REJECTED' ? (
                              <XCircle className="h-3 w-3 text-red-600 dark:text-red-400" />
                            ) : (
                              <Clock className="h-3 w-3 text-gray-600 dark:text-gray-400" />
                            )}
                          </div>
                          <div className="flex-1">
                            <div className="text-sm font-medium text-gray-700 dark:text-gray-300">
                              {approval.approvedBy.firstName} {approval.approvedBy.lastName}
                              <span className="text-gray-500 ml-2">({approval.role.name})</span>
                            </div>
                            {approval.comment && (
                              <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">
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
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Action Dialogs */}
      <Dialog open={!!actionDialog} onOpenChange={() => setActionDialog(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {actionDialog === 'approve' && 'Approve Change Request'}
              {actionDialog === 'reject' && 'Reject Change Request'}
              {actionDialog === 'verify' && 'Verify Change Request'}
              {actionDialog === 'apply' && 'Apply Change Request'}
            </DialogTitle>
                      <DialogDescription>
            {actionDialog === 'approve' && 'Are you sure you want to approve this change request?'}
            {actionDialog === 'reject' && 'Are you sure you want to reject this change request?'}
            {actionDialog === 'verify' && 'Are you sure you want to verify this change request?'}
            {actionDialog === 'apply' && (
              <div className="space-y-2">
                <p>Upload the updated document with the approved changes.</p>
                <div className="text-xs text-gray-500 space-y-1">
                  <div>✅ This will:</div>
                  <div>• Create a new document version</div>
                  <div>• Archive the previous version</div>
                  <div>• Update the document status to PUBLISHED</div>
                  <div>• Notify all users about the update</div>
                </div>
              </div>
            )}
          </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            {(actionDialog === 'approve' || actionDialog === 'reject' || actionDialog === 'verify') && (
              <div>
                <Label htmlFor="comment">Comment (optional)</Label>
                <Textarea
                  id="comment"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Add a comment..."
                  rows={3}
                />
              </div>
            )}
            
            {actionDialog === 'apply' && (
              <div className="space-y-3">
                <div>
                  <Label htmlFor="file">Updated Document (PDF)</Label>
                  <Input
                    id="file"
                    type="file"
                    accept="application/pdf"
                    onChange={handleFileChange}
                    required
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Upload the updated document with the approved changes. This will create a new version and archive the previous one.
                  </p>
                </div>
                
                {selectedFile && (
                  <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-blue-600" />
                      <div className="flex-1">
                        <div className="text-sm font-medium text-blue-700 dark:text-blue-300">
                          {selectedFile.name}
                        </div>
                        <div className="text-xs text-blue-600 dark:text-blue-400">
                          {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setActionDialog(null)} disabled={processing}>
              Cancel
            </Button>
            {actionDialog === 'verify' && (
              <Button variant="destructive" onClick={handleVerifyDecline} disabled={processing}>
                Decline
              </Button>
            )}
            <Button onClick={handleAction} disabled={processing}>
              {processing ? (
                <div className="flex items-center gap-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  {actionDialog === 'apply' ? 'Applying Changes...' : 'Processing...'}
                </div>
              ) : (
                actionDialog === 'approve' ? 'Approve' :
                actionDialog === 'reject' ? 'Reject' :
                actionDialog === 'verify' ? 'Verify' :
                actionDialog === 'apply' ? 'Apply Changes' : 'Confirm'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
} 