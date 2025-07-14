"use client";
import { useAuth } from "@/context/auth-context";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle, XCircle, Clock, FileText, Upload, Filter, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "react-toastify";
import { getChangeRequests, approveChangeRequest, rejectChangeRequest, applyChangeRequest, ChangeRequest } from "@/api/changeRequest";

const getStatusBadge = (status: string) => {
  switch (status) {
    case 'UNDER_REVIEW':
      return <Badge variant="secondary" className="bg-yellow-100 text-yellow-800"><Clock className="w-3 h-3 mr-1" />Under Review</Badge>;
    case 'APPROVED':
      return <Badge variant="default" className="bg-green-100 text-green-800"><CheckCircle className="w-3 h-3 mr-1" />Approved</Badge>;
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
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRequest, setSelectedRequest] = useState<ChangeRequest | null>(null);
  const [approvalDialog, setApprovalDialog] = useState<{ open: boolean; action: 'approve' | 'reject' | null }>({ open: false, action: null });
  const [applyDialog, setApplyDialog] = useState<{ open: boolean }>({ open: false });
  const [comment, setComment] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [processing, setProcessing] = useState(false);

  const userRoles = user?.roles?.map((role: any) => role.name) || [];
  const isPrincipal = userRoles.includes('Principal');
  const isHOD = userRoles.includes('HOD');
  const isMR = userRoles.includes('MR');

  useEffect(() => {
    if (token) {
      fetchChangeRequests();
    }
  }, [token]);

  const fetchChangeRequests = async () => {
    try {
      setLoading(true);
      const response = await getChangeRequests(token);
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
      fetchChangeRequests();
    } catch (error: any) {
      toast.error(error.message || 'Failed to process change request');
    } finally {
      setProcessing(false);
    }
  };

  const handleApplyChange = async () => {
    if (!selectedRequest || !selectedFile) {
      toast.error('Please select a file to upload');
      return;
    }

    if (!isMR) {
      toast.error('Only MRs can apply changes');
      return;
    }

    setProcessing(true);
    try {
      console.log('Applying change request:', {
        changeRequestId: selectedRequest.id,
        fileName: selectedFile.name,
        fileSize: selectedFile.size,
        fileType: selectedFile.type
      });
      
      await applyChangeRequest(selectedRequest.id, selectedFile, token);
      toast.success('Change request applied successfully');
      setApplyDialog({ open: false });
      setSelectedFile(null);
      setSelectedRequest(null);
      fetchChangeRequests();
    } catch (error: any) {
      console.error('Apply change request error:', error);
      console.error('Error details:', {
        message: error.message,
        stack: error.stack,
        response: error.response
      });
      toast.error(error.message || 'Failed to apply change request');
    } finally {
      setProcessing(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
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
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Change Requests</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Manage document change requests
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search requests..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 w-64"
            />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="pending" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="pending" className="flex items-center gap-2">
            <Clock className="h-4 w-4" />
            Pending ({pendingRequests.length})
          </TabsTrigger>
          <TabsTrigger value="approved" className="flex items-center gap-2">
            <CheckCircle className="h-4 w-4" />
            Approved ({approvedRequests.length})
          </TabsTrigger>
          <TabsTrigger value="applied" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Applied ({appliedRequests.length})
          </TabsTrigger>
          <TabsTrigger value="rejected" className="flex items-center gap-2">
            <XCircle className="h-4 w-4" />
            Rejected ({rejectedRequests.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="space-y-4">
          {pendingRequests.length === 0 ? (
            <Card>
              <CardContent className="text-center py-8">
                <Clock className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No pending change requests</p>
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
          {approvedRequests.length === 0 ? (
            <Card>
              <CardContent className="text-center py-8">
                <CheckCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No approved change requests</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {approvedRequests.map((request) => (
                <ChangeRequestCard
                  key={request.id}
                  request={request}
                  onViewDocument={() => router.push(`/documents/${request.documentId}`)}
                  onApply={() => {
                    setSelectedRequest(request);
                    setApplyDialog({ open: true });
                  }}
                  canApply={isMR && request.document?.ownerId === user?.id}
                />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="applied" className="space-y-4">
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
      </Tabs>

      {/* Approval Dialog */}
      <Dialog open={approvalDialog.open} onOpenChange={(open) => setApprovalDialog({ open, action: null })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {approvalDialog.action === 'approve' ? 'Approve' : 'Reject'} Change Request
            </DialogTitle>
            <DialogDescription>
              {approvalDialog.action === 'approve' 
                ? 'Are you sure you want to approve this change request?' 
                : 'Are you sure you want to reject this change request?'
              }
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Comment (optional)</label>
              <Textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Add a comment..."
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setApprovalDialog({ open: false, action: null })}>
              Cancel
            </Button>
            <Button 
              onClick={handleApproval}
              disabled={processing}
              variant={approvalDialog.action === 'approve' ? 'default' : 'destructive'}
            >
              {processing ? 'Processing...' : (approvalDialog.action === 'approve' ? 'Approve' : 'Reject')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Apply Dialog */}
      <Dialog open={applyDialog.open} onOpenChange={(open) => setApplyDialog({ open })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Apply Change Request</DialogTitle>
            <DialogDescription>
              Upload the updated document version to apply the approved changes.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Updated Document</label>
              <div className="mt-1 flex items-center gap-2">
                <Input
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={handleFileChange}
                  className="flex-1"
                />
                <Upload className="h-4 w-4 text-gray-400" />
              </div>
              {selectedFile && (
                <p className="text-sm text-green-600 mt-1">✓ {selectedFile.name}</p>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setApplyDialog({ open: false })}>
              Cancel
            </Button>
            <Button 
              onClick={handleApplyChange}
              disabled={processing || !selectedFile}
            >
              {processing ? 'Applying...' : 'Apply Changes'}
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
    <Card className="border-0 shadow-sm hover:shadow-md transition-shadow">
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="flex-1 space-y-3">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                <FileText className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white">
                  {request.document?.title || 'Unknown Document'}
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Clause {request.clauseNumber}
                </p>
              </div>
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center gap-4 text-sm">
                <span className="text-gray-600 dark:text-gray-400">
                  <strong>Requested by:</strong> {request.requestedBy?.firstName} {request.requestedBy?.lastName}
                </span>
                {request.requestedBy?.department && (
                  <span className="text-gray-600 dark:text-gray-400">
                    <strong>Department:</strong> {request.requestedBy.department.name}
                  </span>
                )}
              </div>
              
              <div className="text-sm text-gray-600 dark:text-gray-400">
                <strong>Proposed Change:</strong> {request.proposedChange}
              </div>
              
              <div className="text-sm text-gray-600 dark:text-gray-400">
                <strong>Justification:</strong> {request.justification}
              </div>
            </div>
          </div>
          
          <div className="flex flex-col items-end gap-3">
            {getStatusBadge(request.status)}
            <div className="text-xs text-gray-500">
              {new Date(request.createdAt).toLocaleDateString()}
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-2 pt-4 border-t mt-4">
          <Button variant="outline" size="sm" onClick={onViewDocument}>
            <FileText className="w-4 h-4 mr-2" />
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
              <Upload className="w-4 h-4 mr-2" />
              Apply Changes
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
} 