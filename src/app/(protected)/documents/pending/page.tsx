'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/auth-context';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageHeader } from '@/components/ui/page-header';
import { CheckCircle, XCircle, Eye, MessageSquare } from 'lucide-react';
import { toast } from 'sonner';
import { approveDocument, rejectDocument } from '@/api/document';
import { approveChangeRequest, rejectChangeRequest, verifyChangeRequest } from '@/api/changeRequest';
import { useDocumentsStore } from '@/store/documentsStore';
import { fetchChangeRequests } from '@/api/changeRequest';

interface PendingDocument {
  id: string;
  title: string;
  type: string;
  status: string;
  createdAt: string;
  owner: {
    firstName: string;
    lastName: string;
    email: string;
  };
}

interface PendingChangeRequest {
  id: string;
  clauseNumber: string;
  currentClause: string;
  proposedChange: string;
  justification: string;
  status: string;
  createdAt: string;
  document: {
    id: string;
    title: string;
  };
  requestedBy: {
    firstName: string;
    lastName: string;
    email: string;
    department?: {
      name: string;
    };
  };
}

export default function PendingApprovalsPage() {
  const router = useRouter();
  const { token, user } = useAuth();
  const { documents, updateDocument } = useDocumentsStore();
  const [activeTab, setActiveTab] = useState('documents');
  const [pendingDocuments, setPendingDocuments] = useState<PendingDocument[]>([]);
  const [pendingChangeRequests, setPendingChangeRequests] = useState<PendingChangeRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    if (token) {
      loadPendingItems();
    }
  }, [token]);

  const loadPendingItems = async () => {
    if (!token) {
      toast.error('Authentication token not available');
      return;
    }
    setLoading(true);
    try {
      // Load pending documents (filter from existing documents)
      const pendingDocs = documents
        .filter(doc => 
          doc.status === 'SUBMITTED' || doc.status === 'UNDER_REVIEW' && doc.owner
        )
        .map(doc => ({
          id: doc.id,
          title: doc.title,
          type: doc.type,
          status: doc.status,
          createdAt: doc.createdAt,
          owner: doc.owner!
        }));
      setPendingDocuments(pendingDocs);

      // Load pending change requests
      const changeRequests = await fetchChangeRequests(token);
      const pendingCRs = changeRequests
        .filter(cr => 
          (cr.status === 'UNDER_REVIEW' || cr.status === 'APPROVED') && cr.document
        )
        .map(cr => ({
          id: cr.id,
          clauseNumber: cr.clauseNumber,
          currentClause: cr.currentClause,
          proposedChange: cr.proposedChange,
          justification: cr.justification,
          status: cr.status,
          createdAt: cr.createdAt,
          document: { id: cr.document!.id, title: cr.document!.title },
          requestedBy: cr.requestedBy!
        }));
      setPendingChangeRequests(pendingCRs);
    } catch (error) {
      toast.error('Failed to load pending items');
    } finally {
      setLoading(false);
    }
  };

  const handleDocumentAction = async (documentId: string, action: 'approve' | 'reject', comment?: string) => {
    if (!token) {
      toast.error('Authentication token not available');
      return;
    }
    setActionLoading(documentId);
    try {
      if (action === 'approve') {
        await approveDocument(documentId, comment || 'Approved', token);
        updateDocument(documentId, { status: 'APPROVED' });
        toast.success('Document approved successfully');
      } else {
        await rejectDocument(documentId, comment || 'Rejected', token);
        updateDocument(documentId, { status: 'REJECTED' });
        toast.success('Document rejected');
      }
      await loadPendingItems();
    } catch (error: any) {
      toast.error(error.message || 'Action failed');
    } finally {
      setActionLoading(null);
    }
  };

  const handleChangeRequestAction = async (crId: string, action: 'approve' | 'reject' | 'verify', comment?: string) => {
    if (!token) {
      toast.error('Authentication token not available');
      return;
    }
    setActionLoading(crId);
    try {
      if (action === 'approve') {
        await approveChangeRequest(crId, comment || 'Approved', token);
        toast.success('Change request approved');
      } else if (action === 'reject') {
        await rejectChangeRequest(crId, comment || 'Rejected', token);
        toast.success('Change request rejected');
      } else if (action === 'verify') {
        await verifyChangeRequest(crId, true, comment || 'Verified', token);
        toast.success('Change request verified');
      }
      await loadPendingItems();
    } catch (error: any) {
      toast.error(error.message || 'Action failed');
    } finally {
      setActionLoading(null);
    }
  };

  const getStatusBadge = (status: string) => {
    const variants = {
      'SUBMITTED': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400',
      'UNDER_REVIEW': 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400',
      'APPROVED': 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400',
      'REJECTED': 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
    };
    return variants[status as keyof typeof variants] || variants['UNDER_REVIEW'];
  };

  const canApproveDocument = (document: PendingDocument) => {
    // MR can approve audit reports, Principal can approve other documents
    if (document.type === 'AUDIT_REPORT') {
      return user?.roles?.some((r: any) => r.name === 'MR');
    }
    return user?.roles?.some((r: any) => r.name === 'Principal');
  };

  const canApproveChangeRequest = (cr: PendingChangeRequest) => {
    // HOD can approve change requests from their department
    if (cr.status === 'UNDER_REVIEW') {
      return user?.roles?.some((r: any) => r.name === 'HOD');
    }
    // Principal can verify HOD-approved change requests
    if (cr.status === 'APPROVED') {
      return user?.roles?.some((r: any) => r.name === 'Principal');
    }
    return false;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <PageHeader
          title="Pending Approvals"
          description="Review and approve documents and change requests"
          includeTenantName={false}
        />

        <div className="mt-8">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="documents" className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4" />
                Documents ({pendingDocuments.length})
              </TabsTrigger>
              <TabsTrigger value="change-requests" className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4" />
                Change Requests ({pendingChangeRequests.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="documents" className="space-y-4">
              {loading ? (
                <div className="text-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                  <p className="mt-2 text-gray-500">Loading pending documents...</p>
                </div>
              ) : pendingDocuments.length === 0 ? (
                <Card>
                  <CardContent className="text-center py-12">
                    <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2">No Pending Documents</h3>
                    <p className="text-gray-500">All documents have been reviewed and processed.</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-4">
                  {pendingDocuments.map((doc) => (
                    <Card key={doc.id} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <h3 className="text-lg font-semibold">{doc.title}</h3>
                              <Badge className={getStatusBadge(doc.status)}>
                                {doc.status}
                              </Badge>
                            </div>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-gray-600 dark:text-gray-400">
                              <div>
                                <span className="font-medium">Type:</span> {doc.type}
                              </div>
                              <div>
                                <span className="font-medium">Owner:</span> {doc.owner.firstName} {doc.owner.lastName}
                              </div>
                              <div>
                                <span className="font-medium">Submitted:</span> {new Date(doc.createdAt).toLocaleDateString()}
                              </div>
                              <div>
                                <span className="font-medium">Email:</span> {doc.owner.email}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 ml-4">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => router.push(`/documents/${doc.id}`)}
                            >
                              <Eye className="h-4 w-4 mr-1" />
                              View
                            </Button>
                            {canApproveDocument(doc) && (
                              <>
                                <Button
                                  variant="default"
                                  size="sm"
                                  onClick={() => handleDocumentAction(doc.id, 'approve')}
                                  disabled={actionLoading === doc.id}
                                >
                                  <CheckCircle className="h-4 w-4 mr-1" />
                                  Approve
                                </Button>
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => handleDocumentAction(doc.id, 'reject')}
                                  disabled={actionLoading === doc.id}
                                >
                                  <XCircle className="h-4 w-4 mr-1" />
                                  Reject
                                </Button>
                              </>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="change-requests" className="space-y-4">
              {loading ? (
                <div className="text-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                  <p className="mt-2 text-gray-500">Loading change requests...</p>
                </div>
              ) : pendingChangeRequests.length === 0 ? (
                <Card>
                  <CardContent className="text-center py-12">
                    <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2">No Pending Change Requests</h3>
                    <p className="text-gray-500">All change requests have been reviewed and processed.</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-4">
                  {pendingChangeRequests.map((cr) => (
                    <Card key={cr.id} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <h3 className="text-lg font-semibold">
                                Change Request for {cr.document.title}
                              </h3>
                              <Badge className={getStatusBadge(cr.status)}>
                                {cr.status}
                              </Badge>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-600 dark:text-gray-400 mb-3">
                              <div>
                                <span className="font-medium">Clause:</span> {cr.clauseNumber}
                              </div>
                              <div>
                                <span className="font-medium">Requester:</span> {cr.requestedBy.firstName} {cr.requestedBy.lastName}
                              </div>
                              <div>
                                <span className="font-medium">Department:</span> {cr.requestedBy.department?.name || 'N/A'}
                              </div>
                            </div>
                            <div className="space-y-2 text-sm">
                              <div>
                                <span className="font-medium">Current Clause:</span>
                                <p className="text-gray-600 dark:text-gray-400 mt-1 bg-gray-50 dark:bg-gray-800 p-2 rounded">
                                  {cr.currentClause}
                                </p>
                              </div>
                              <div>
                                <span className="font-medium">Proposed Change:</span>
                                <p className="text-gray-600 dark:text-gray-400 mt-1 bg-blue-50 dark:bg-blue-900/20 p-2 rounded">
                                  {cr.proposedChange}
                                </p>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 ml-4">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => router.push(`/documents/${cr.document.id}?tab=changeRequests&cr=${cr.id}`)}
                            >
                              <Eye className="h-4 w-4 mr-1" />
                              View
                            </Button>
                            {canApproveChangeRequest(cr) && (
                              <>
                                {cr.status === 'UNDER_REVIEW' ? (
                                  <>
                                    <Button
                                      variant="default"
                                      size="sm"
                                      onClick={() => handleChangeRequestAction(cr.id, 'approve')}
                                      disabled={actionLoading === cr.id}
                                    >
                                      <CheckCircle className="h-4 w-4 mr-1" />
                                      Approve
                                    </Button>
                                    <Button
                                      variant="destructive"
                                      size="sm"
                                      onClick={() => handleChangeRequestAction(cr.id, 'reject')}
                                      disabled={actionLoading === cr.id}
                                    >
                                      <XCircle className="h-4 w-4 mr-1" />
                                      Reject
                                    </Button>
                                  </>
                                ) : (
                                  <Button
                                    variant="default"
                                    size="sm"
                                    onClick={() => handleChangeRequestAction(cr.id, 'verify')}
                                    disabled={actionLoading === cr.id}
                                  >
                                    <CheckCircle className="h-4 w-4 mr-1" />
                                    Verify
                                  </Button>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
} 