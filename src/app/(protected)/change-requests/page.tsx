"use client";
import { useAuth } from "@/context/auth-context";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle, XCircle, Clock, FileText, ExternalLink, Filter, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "react-toastify";
import { getChangeRequests, approveChangeRequest, rejectChangeRequest, applyChangeRequest, ChangeRequest } from "@/api/changeRequest";

const getStatusBadge = (status: string, approvals?: any[]) => {
  // Check if there are any HOD approvals
  const hasHODApproval = approvals?.some(approval => 
    approval.status === 'APPROVED' && 
    approval.approvedBy?.role?.name === 'HOD'
  );

  switch (status) {
    case 'UNDER_REVIEW':
      if (hasHODApproval) {
        return <Badge variant="secondary" className="bg-blue-100 text-blue-800"><Clock className="w-3 h-3 mr-1" />HOD Approved - Awaiting Principal</Badge>;
      }
      return <Badge variant="secondary" className="bg-yellow-100 text-yellow-800"><Clock className="w-3 h-3 mr-1" />Under Review</Badge>;
    case 'APPROVED':
      return <Badge variant="default" className="bg-green-100 text-green-800"><CheckCircle className="w-3 h-3 mr-1" />Fully Approved</Badge>;
    case 'APPLIED':
      return <Badge variant="default" className="bg-purple-100 text-purple-800"><FileText className="w-3 h-3 mr-1" />Applied</Badge>;
    case 'REJECTED':
      return <Badge variant="destructive" className="bg-red-100 text-red-800"><XCircle className="w-3 h-3 mr-1" />Rejected</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
};

export default function ChangeRequestsManagementPage() {
  const { token, user } = useAuth();
  const router = useRouter();
  const [changeRequests, setChangeRequests] = useState<ChangeRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRequest, setSelectedRequest] = useState<ChangeRequest | null>(null);
  const [approvalDialog, setApprovalDialog] = useState<{ open: boolean; action: 'approve' | 'reject' | null }>({ open: false, action: null });
  const [comment, setComment] = useState('');
  const [processing, setProcessing] = useState(false);

  const userRoles = user?.roles?.map((role: any) => role.name) || [];
  const isPrincipal = userRoles.includes('Principal');
  const isHOD = userRoles.includes('HOD');
  const isMR = userRoles.includes('MR');

  // Debug logging
  console.log('ChangeRequests - User roles:', userRoles);
  console.log('ChangeRequests - Is HOD:', isHOD);
  console.log('ChangeRequests - Is Principal:', isPrincipal);
  console.log('ChangeRequests - User department:', user?.department);

  useEffect(() => {
    if (token) {
      fetchChangeRequests();
    }
  }, [token, filter]);

  const fetchChangeRequests = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (filter !== 'all') {
        params.status = filter;
      }
      const response = await getChangeRequests(token, params);
      setChangeRequests(response.changeRequests);
    } catch (error: any) {
      toast.error(error.message || 'Failed to fetch change requests');
    } finally {
      setLoading(false);
    }
  };

  const handleApproval = async () => {
    if (!selectedRequest || !approvalDialog.action) return;

    setProcessing(true);
    try {
      if (approvalDialog.action === 'approve') {
        await approveChangeRequest(selectedRequest.id, comment, token);
        toast.success(isPrincipal 
          ? 'Change request approved! MR will be notified to implement changes.'
          : 'Change request approved! Principal will be notified for final review.'
        );
      } else {
        await rejectChangeRequest(selectedRequest.id, comment, token);
        toast.success('Change request rejected');
      }
      
      setApprovalDialog({ open: false, action: null });
      setComment('');
      setSelectedRequest(null);
      fetchChangeRequests(); // Refresh the list
    } catch (error: any) {
      toast.error(error.message || 'Failed to process change request');
    } finally {
      setProcessing(false);
    }
  };

  const handleApplyChange = async (changeRequest: ChangeRequest) => {
    if (!isMR) {
      toast.error('Only MRs (document custodians) can apply changes');
      return;
    }

    if (changeRequest.document?.ownerId !== user?.id) {
      toast.error('Only the document custodian can apply changes to this document');
      return;
    }

    setProcessing(true);
    try {
      await applyChangeRequest(changeRequest.id, new File([], 'placeholder.pdf'), token);
      toast.success('Change request applied to document successfully');
      fetchChangeRequests(); // Refresh the list
    } catch (error: any) {
      toast.error(error.message || 'Failed to apply change request');
    } finally {
      setProcessing(false);
    }
  };

  const filteredRequests = changeRequests.filter(request => {
    const matchesSearch = 
      request.document?.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      request.requestedBy?.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      request.requestedBy?.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      request.clauseNumber.toLowerCase().includes(searchTerm.toLowerCase());
    
    return matchesSearch;
  });

  const pendingRequests = filteredRequests.filter(r => r.status === 'UNDER_REVIEW');
  const approvedRequests = filteredRequests.filter(r => r.status === 'APPROVED');
  const appliedRequests = filteredRequests.filter(r => r.status === 'APPLIED');
  const rejectedRequests = filteredRequests.filter(r => r.status === 'REJECTED');

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-gray-500">Loading change requests...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Change Request Management</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Review and manage document change requests
          </p>
        </div>
      </div>

      {/* Role-based instructions */}
      <Card className="bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 flex-shrink-0"></div>
            <div>
              <h3 className="font-medium text-blue-900 dark:text-blue-100 mb-1">Workflow Instructions</h3>
              {isPrincipal && (
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  As a Principal, you review change requests that have been approved by HOD. Your approval makes them ready for MR implementation.
                </p>
              )}
              {isHOD && (
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  As an HOD, you review change requests from your department. Your approval sends them to the Principal for final review.
                </p>
              )}
              {isMR && (
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  As an MR (document custodian), you implement approved changes by uploading updated document versions.
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Workflow Summary */}
      <Card className="bg-gray-50 dark:bg-gray-900/20 border-gray-200 dark:border-gray-800">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <div className="w-2 h-2 bg-gray-500 rounded-full mt-2 flex-shrink-0"></div>
            <div>
              <h3 className="font-medium text-gray-900 dark:text-gray-100 mb-2">Change Request Workflow</h3>
              <div className="text-sm text-gray-700 dark:text-gray-300 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 bg-yellow-500 rounded-full flex-shrink-0"></span>
                  <span><strong>1. Under Review:</strong> Initial submission or HOD approval pending</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 bg-blue-500 rounded-full flex-shrink-0"></span>
                  <span><strong>2. HOD Approved:</strong> Awaiting Principal review</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 bg-green-500 rounded-full flex-shrink-0"></span>
                  <span><strong>3. Fully Approved:</strong> Ready for MR implementation</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 bg-purple-500 rounded-full flex-shrink-0"></span>
                  <span><strong>4. Applied:</strong> Changes implemented and new version created</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 bg-red-500 rounded-full flex-shrink-0"></span>
                  <span><strong>5. Rejected:</strong> Change request declined</span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Debug Information */}
      {(isHOD || isPrincipal) && (
        <Card className="bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <div className="w-2 h-2 bg-yellow-500 rounded-full mt-2 flex-shrink-0"></div>
              <div>
                <h3 className="font-medium text-yellow-900 dark:text-yellow-100 mb-1">Debug Information</h3>
                <div className="text-sm text-yellow-700 dark:text-yellow-300 space-y-1">
                  <div>• Your roles: {userRoles.join(', ')}</div>
                  <div>• Your department: {user?.department?.name || 'Not set'} (ID: {user?.department?.id || 'Not set'})</div>
                  <div>• Can approve as Principal: {isPrincipal ? 'Yes' : 'No'}</div>
                  <div>• Can approve as HOD: {isHOD ? 'Yes' : 'No'}</div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Filters */}
      <div className="flex gap-4 items-center">
        <div className="flex-1 max-w-md">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              placeholder="Search by document, requester, or clause..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Requests</SelectItem>
            <SelectItem value="UNDER_REVIEW">Under Review</SelectItem>
            <SelectItem value="APPROVED">Approved</SelectItem>
            <SelectItem value="APPLIED">Applied</SelectItem>
            <SelectItem value="REJECTED">Rejected</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="pending" className="space-y-4">
        <TabsList>
          <TabsTrigger value="pending" className="flex items-center gap-2">
            <Clock className="w-4 h-4" />
            {isPrincipal ? 'Awaiting Review' : 'Pending'} ({pendingRequests.length})
          </TabsTrigger>
          <TabsTrigger value="approved" className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4" />
            {isPrincipal ? 'Ready for MR' : 'Approved'} ({approvedRequests.length})
          </TabsTrigger>
          <TabsTrigger value="rejected" className="flex items-center gap-2">
            <XCircle className="w-4 h-4" />
            Rejected ({rejectedRequests.length})
          </TabsTrigger>
          <TabsTrigger value="applied" className="flex items-center gap-2">
            <FileText className="w-4 h-4" />
            Applied ({appliedRequests.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="space-y-4">
          {/* Tab Description */}
          <Card className="bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800">
            <CardContent className="pt-4">
              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
                <div>
                  <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-1">
                    {isPrincipal ? 'Awaiting Principal Review' : isHOD ? 'Pending HOD Approval' : 'Under Review'}
                  </h4>
                  <p className="text-sm text-blue-700 dark:text-blue-300">
                    {isPrincipal 
                      ? 'Change requests that have been approved by HOD and are waiting for your final review and approval.'
                      : isHOD 
                      ? 'Change requests from your department that need your approval before being sent to the Principal.'
                      : 'Change requests that are currently being reviewed by HOD or Principal.'
                    }
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {pendingRequests.length === 0 ? (
            <Card>
              <CardContent className="text-center py-8">
                <Clock className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">
                  {isPrincipal 
                    ? 'No change requests awaiting your review' 
                    : isHOD 
                    ? 'No change requests pending HOD approval'
                    : 'No pending change requests'
                  }
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {pendingRequests.map((request) => (
                <ChangeRequestCard
                  key={request.id}
                  request={request}
                  onViewDocument={() => router.push(`/documents/${request.documentId}`)}
                  onApprove={() => {
                    setSelectedRequest(request);
                    setApprovalDialog({ open: true, action: 'approve' });
                  }}
                  onReject={() => {
                    setSelectedRequest(request);
                    setApprovalDialog({ open: true, action: 'reject' });
                  }}
                  canApprove={isPrincipal || (isHOD && user?.department?.id === request.requestedBy?.department?.id)}
                />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="approved" className="space-y-4">
          {/* Tab Description */}
          <Card className="bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800">
            <CardContent className="pt-4">
              <div className="flex items-start gap-3">
                <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 mt-0.5 flex-shrink-0" />
                <div>
                  <h4 className="font-medium text-green-900 dark:text-green-100 mb-1">
                    {isPrincipal ? 'Ready for MR Implementation' : isMR ? 'Ready for Implementation' : 'Approved'}
                  </h4>
                  <p className="text-sm text-green-700 dark:text-green-300">
                    {isPrincipal 
                      ? 'Change requests that have been fully approved and are ready for MR to implement the changes.'
                      : isMR 
                      ? 'Change requests that have been approved by Principal and are ready for you to implement.'
                      : 'Change requests that have been approved and are ready for implementation.'
                    }
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {approvedRequests.length === 0 ? (
            <Card>
              <CardContent className="text-center py-8">
                <CheckCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">
                  {isPrincipal 
                    ? 'No change requests ready for MR implementation' 
                    : isMR 
                    ? 'No approved change requests ready for implementation'
                    : 'No approved change requests'
                  }
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {approvedRequests.map((request) => (
                <ChangeRequestCard
                  key={request.id}
                  request={request}
                  onViewDocument={() => router.push(`/documents/${request.documentId}`)}
                  onApply={() => handleApplyChange(request)}
                  canApply={isMR && request.document?.ownerId === user?.id}
                />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="rejected" className="space-y-4">
          {rejectedRequests.length === 0 ? (
            <Card>
              <CardContent className="text-center py-8">
                <XCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No rejected change requests</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {rejectedRequests.map((request) => (
                <ChangeRequestCard
                  key={request.id}
                  request={request}
                  onViewDocument={() => router.push(`/documents/${request.documentId}`)}
                />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="applied" className="space-y-4">
          {/* Tab Description */}
          <Card className="bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800">
            <CardContent className="pt-4">
              <div className="flex items-start gap-3">
                <FileText className="w-5 h-5 text-purple-600 dark:text-purple-400 mt-0.5 flex-shrink-0" />
                <div>
                  <h4 className="font-medium text-purple-900 dark:text-purple-100 mb-1">Successfully Applied</h4>
                  <p className="text-sm text-purple-700 dark:text-purple-300">
                    Change requests that have been implemented by the MR and new document versions have been created.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {appliedRequests.length === 0 ? (
            <Card>
              <CardContent className="text-center py-8">
                <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No applied change requests</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {appliedRequests.map((request) => (
                <ChangeRequestCard
                  key={request.id}
                  request={request}
                  onViewDocument={() => router.push(`/documents/${request.documentId}`)}
                />
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Approval Dialog */}
      <Dialog open={approvalDialog.open} onOpenChange={(open) => setApprovalDialog({ open, action: null })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {approvalDialog.action === 'approve' ? 'Approve Change Request' : 'Reject Change Request'}
            </DialogTitle>
            <DialogDescription>
              {selectedRequest && (
                <>
                  <p className="font-medium mb-2">Document: {selectedRequest.document?.title || 'N/A'}</p>
                  <p className="font-medium mb-2">Clause: {selectedRequest.clauseNumber}</p>
                  <p className="text-sm text-gray-600 mb-4">
                    Requested by: {selectedRequest.requestedBy?.firstName || 'N/A'} {selectedRequest.requestedBy?.lastName || ''}
                    {selectedRequest.requestedBy?.department && ` (${selectedRequest.requestedBy.department.name})`}
                  </p>
                  {approvalDialog.action === 'approve' && (
                    <p className="text-sm text-blue-600 dark:text-blue-400 mb-4">
                      {isPrincipal 
                        ? 'Approved requests will be forwarded to the MR (document custodian) for implementation.'
                        : 'Approved requests will be sent to the Principal for final review and approval.'
                      }
                    </p>
                  )}
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Comment (Optional)</label>
              <Textarea
                placeholder="Add a comment explaining your decision..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={3}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setApprovalDialog({ open: false, action: null })}
              disabled={processing}
            >
              Cancel
            </Button>
            <Button
              variant={approvalDialog.action === 'approve' ? 'default' : 'destructive'}
              onClick={handleApproval}
              disabled={processing}
            >
              {processing ? 'Processing...' : approvalDialog.action === 'approve' ? 'Approve' : 'Reject'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

interface ChangeRequestCardProps {
  request: ChangeRequest;
  onViewDocument: () => void;
  onApprove?: () => void;
  onReject?: () => void;
  onApply?: () => void;
  canApprove?: boolean;
  canApply?: boolean;
}

function ChangeRequestCard({ 
  request, 
  onViewDocument, 
  onApprove, 
  onReject, 
  onApply, 
  canApprove = false,
  canApply = false 
}: ChangeRequestCardProps) {
  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader>
        <div className="flex justify-between items-start">
          <div className="flex-1">
            <CardTitle className="text-lg">{request.document?.title || 'N/A'}</CardTitle>
            <CardDescription>
              Clause {request.clauseNumber} • Requested by {request.requestedBy?.firstName || 'N/A'} {request.requestedBy?.lastName || ''}
              {request.requestedBy?.department && ` (${request.requestedBy.department.name})`}
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            {getStatusBadge(request.status, request.approvals)}
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <h4 className="font-medium text-sm text-gray-700 dark:text-gray-300 mb-2">Current Clause</h4>
            <p className="text-sm bg-gray-50 dark:bg-gray-800 p-3 rounded-md">
              {request.currentClause}
            </p>
          </div>
          <div>
            <h4 className="font-medium text-sm text-gray-700 dark:text-gray-300 mb-2">Proposed Change</h4>
            <p className="text-sm bg-blue-50 dark:bg-blue-900/20 p-3 rounded-md">
              {request.proposedChange}
            </p>
          </div>
        </div>
        
        <div>
          <h4 className="font-medium text-sm text-gray-700 dark:text-gray-300 mb-2">Justification</h4>
          <p className="text-sm bg-yellow-50 dark:bg-yellow-900/20 p-3 rounded-md">
            {request.justification}
          </p>
        </div>

        {/* Approval History */}
        {request.approvals && request.approvals.length > 0 && (
          <div>
            <h4 className="font-medium text-sm text-gray-700 dark:text-gray-300 mb-2">Approval History</h4>
            <div className="space-y-2">
              {request.approvals.map((approval) => (
                <div key={approval.id} className="flex items-center gap-2 text-sm">
                  <Badge variant={approval.status === 'APPROVED' ? 'default' : 'destructive'} className="text-xs">
                    {approval.status}
                  </Badge>
                  <span>
                    by {approval.approvedBy?.firstName || 'N/A'} {approval.approvedBy?.lastName || ''}
                    {approval.approvedBy?.role && ` (${approval.approvedBy.role.name})`}
                  </span>
                  {approval.comment && (
                    <span className="text-gray-500">• {approval.comment}</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center gap-2 pt-4 border-t">
          <Button variant="outline" size="sm" onClick={onViewDocument}>
            <ExternalLink className="w-4 h-4 mr-2" />
            View Document
          </Button>
          
          {request.status === 'UNDER_REVIEW' && canApprove && (
            <>
              <Button variant="default" size="sm" onClick={onApprove}>
                <CheckCircle className="w-4 h-4 mr-2" />
                Approve
              </Button>
              <Button variant="destructive" size="sm" onClick={onReject}>
                <XCircle className="w-4 h-4 mr-2" />
                Reject
              </Button>
            </>
          )}
          
          {request.status === 'APPROVED' && canApply && (
            <Button variant="default" size="sm" onClick={onApply}>
              <FileText className="w-4 h-4 mr-2" />
              Apply Changes
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
} 