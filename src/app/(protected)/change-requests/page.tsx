'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/context/auth-context';
import { usePermissions } from '@/context/permission-context';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  ArrowLeft, 
  FileText, 
  Clock, 
  User, 
  Calendar, 
  CheckCircle,
  AlertTriangle,
  RefreshCw,
  Loader2,
  MessageSquare,
  Filter,
  Search,
  Eye,
  Download
} from 'lucide-react';
import { toast } from 'sonner';

interface ChangeRequest {
  id: string;
  documentId: string;
  document: {
    id: string;
    title: string;
    ownerId: string;
  };
  requestedById: string;
  requestedBy: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    department?: {
      id: string;
      name: string;
      code: string;
    };
  };
  clauseNumber: string;
  currentClause: string;
  proposedChange: string;
  justification: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  approvals?: Array<{
    id: string;
    approvedBy: {
      id: string;
      firstName: string;
      lastName: string;
    };
    createdAt: string;
  }>;
}

export default function ChangeRequestsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { accessToken, user } = useAuth();
  const { hasPermission } = usePermissions();
  
  const [changeRequests, setChangeRequests] = useState<ChangeRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedRequest, setSelectedRequest] = useState<ChangeRequest | null>(null);

  // Check permissions
  const canViewChangeRequests = hasPermission('documentChangeRequest:read');
  const canApproveChangeRequests = hasPermission('documentChangeRequest:approve');
  const canRejectChangeRequests = hasPermission('documentChangeRequest:reject');
  const canApplyChangeRequests = hasPermission('documentChangeRequest:apply');

  // Debug logging
  console.log('🔍 Change Requests Page Debug:', {
    canViewChangeRequests,
    canApproveChangeRequests,
    canRejectChangeRequests,
    canApplyChangeRequests,
    userPermissions: {
      'documentChangeRequest:read': hasPermission('documentChangeRequest:read'),
      'documentChangeRequest:approve': hasPermission('documentChangeRequest:approve'),
      'documentChangeRequest:reject': hasPermission('documentChangeRequest:reject'),
      'documentChangeRequest:apply': hasPermission('documentChangeRequest:apply')
    }
  });

  useEffect(() => {
    if (canViewChangeRequests) {
      fetchChangeRequests();
    }
  }, [canViewChangeRequests]);

  const fetchChangeRequests = async () => {
    setLoading(true);
    try {
      const response = await fetch('https://dualdauth.onrender.com/api/change-requests', {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setChangeRequests(data.changeRequests || []);
        console.log('📋 Fetched change requests:', data.changeRequests);
      } else {
        console.error('Failed to fetch change requests');
        toast.error('Failed to load change requests');
      }
    } catch (error) {
      console.error('Error fetching change requests:', error);
      toast.error('Failed to load change requests');
    } finally {
      setLoading(false);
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

  const getStatusDescription = (status: string) => {
    const descriptions = {
      'UNDER_REVIEW': 'Awaiting HOD approval',
      'APPROVED': 'Approved by HOD, ready for MR to apply',
      'REJECTED': 'Rejected by HOD',
      'APPLIED': 'Changes have been applied to the document'
    };
    return descriptions[status as keyof typeof descriptions] || 'Unknown status';
  };

  const filteredChangeRequests = changeRequests.filter(request => {
    const matchesSearch = request.document.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         request.requestedBy.firstName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         request.requestedBy.lastName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         request.clauseNumber.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || request.status === statusFilter;
    const matchesTab = activeTab === 'all' || 
                      (activeTab === 'pending' && request.status === 'UNDER_REVIEW') ||
                      (activeTab === 'approved' && request.status === 'APPROVED') ||
                      (activeTab === 'completed' && ['APPLIED', 'REJECTED'].includes(request.status));

    return matchesSearch && matchesStatus && matchesTab;
  });

  const handleApprove = async (requestId: string) => {
    try {
      const response = await fetch(`https://dualdauth.onrender.com/api/change-requests/${requestId}/approve`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ comment: 'Approved by HOD' }),
      });

      if (response.ok) {
        toast.success('Change request approved successfully');
        fetchChangeRequests();
      } else {
        const error = await response.json();
        toast.error(error.message || 'Failed to approve change request');
      }
    } catch (error) {
      console.error('Error approving change request:', error);
      toast.error('Failed to approve change request');
    }
  };

  const handleReject = async (requestId: string) => {
    try {
      const response = await fetch(`https://dualdauth.onrender.com/api/change-requests/${requestId}/reject`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ comment: 'Rejected by HOD' }),
      });

      if (response.ok) {
        toast.success('Change request rejected successfully');
        fetchChangeRequests();
      } else {
        const error = await response.json();
        toast.error(error.message || 'Failed to reject change request');
      }
    } catch (error) {
      console.error('Error rejecting change request:', error);
      toast.error('Failed to reject change request');
    }
  };

  const handleApply = async (requestId: string) => {
    // Navigate to apply change request page
    router.push(`/change-requests/${requestId}/apply`);
  };

  if (!canViewChangeRequests) {
    return (
      <div className="container mx-auto px-4 py-6 max-w-6xl">
        <div className="text-center py-12">
          <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
            Access Denied
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            You don't have permission to view change requests.
          </p>
          <Button onClick={() => router.push('/documents')} variant="outline">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Documents
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-6 max-w-6xl">
      {/* Header */}
      <div className="mb-6">
        <Button
          variant="ghost"
          onClick={() => router.push('/documents')}
          className="mb-4 text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Documents
        </Button>
        
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
              Change Requests
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Review and manage document change requests
            </p>
          </div>
          
          <Button onClick={fetchChangeRequests} variant="outline" disabled={loading}>
            <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search by document title, requester, or clause number..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="UNDER_REVIEW">Under Review</SelectItem>
                <SelectItem value="APPROVED">Approved</SelectItem>
                <SelectItem value="REJECTED">Rejected</SelectItem>
                <SelectItem value="APPLIED">Applied</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <Card>
        <CardContent className="p-0">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="all" className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4" />
                All
                <Badge variant="secondary" className="ml-1">
                  {changeRequests.length}
                </Badge>
              </TabsTrigger>
              <TabsTrigger value="pending" className="flex items-center gap-2">
                <Clock className="h-4 w-4" />
                Pending
                <Badge variant="secondary" className="ml-1">
                  {changeRequests.filter(r => r.status === 'UNDER_REVIEW').length}
                </Badge>
              </TabsTrigger>
              <TabsTrigger value="approved" className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4" />
                Approved
                <Badge variant="secondary" className="ml-1">
                  {changeRequests.filter(r => r.status === 'APPROVED').length}
                </Badge>
              </TabsTrigger>
              <TabsTrigger value="completed" className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4" />
                Completed
                <Badge variant="secondary" className="ml-1">
                  {changeRequests.filter(r => ['APPLIED', 'REJECTED'].includes(r.status)).length}
                </Badge>
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value={activeTab} className="p-6">
              {loading ? (
                <div className="space-y-4">
                  {[...Array(3)].map((_, i) => (
                    <Skeleton key={i} className="h-32" />
                  ))}
                </div>
              ) : filteredChangeRequests.length === 0 ? (
                <div className="text-center py-12">
                  <MessageSquare className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                    No Change Requests Found
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400">
                    {searchQuery || statusFilter !== 'all' 
                      ? 'Try adjusting your search or filter criteria.'
                      : 'There are no change requests to display.'
                    }
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredChangeRequests.map((request) => (
                    <Card key={request.id} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <h3 className="font-semibold text-gray-900 dark:text-white">
                                {request.document.title}
                              </h3>
                              {getStatusBadge(request.status)}
                            </div>
                            <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                              {getStatusDescription(request.status)}
                            </p>
                            <div className="flex items-center gap-4 text-sm text-gray-500">
                              <span className="flex items-center gap-1">
                                <User className="h-4 w-4" />
                                {request.requestedBy.firstName} {request.requestedBy.lastName}
                                {request.requestedBy.department && (
                                  <span className="text-xs">({request.requestedBy.department.name})</span>
                                )}
                              </span>
                              <span className="flex items-center gap-1">
                                <Calendar className="h-4 w-4" />
                                {new Date(request.createdAt).toLocaleDateString()}
                              </span>
                              <span className="flex items-center gap-1">
                                <FileText className="h-4 w-4" />
                                Clause {request.clauseNumber}
                              </span>
                            </div>
                          </div>
                          
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setSelectedRequest(selectedRequest?.id === request.id ? null : request)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            
                            {request.status === 'UNDER_REVIEW' && (
                              <>
                                {canApproveChangeRequests && (
                                  <Button
                                    size="sm"
                                    onClick={() => handleApprove(request.id)}
                                    className="bg-green-600 hover:bg-green-700"
                                  >
                                    <CheckCircle className="h-4 w-4" />
                                  </Button>
                                )}
                                {canRejectChangeRequests && (
                                  <Button
                                    variant="destructive"
                                    size="sm"
                                    onClick={() => handleReject(request.id)}
                                  >
                                    <AlertTriangle className="h-4 w-4" />
                                  </Button>
                                )}
                              </>
                            )}
                            
                            {/* Debug info - remove after fixing */}
                            <div className="text-xs text-gray-500 mt-2">
                              Debug: Status={request.status}, CanApprove={canApproveChangeRequests.toString()}, CanReject={canRejectChangeRequests.toString()}, StatusCheck={request.status === 'UNDER_REVIEW' ? 'true' : 'false'}
                            </div>
                            
                            {request.status === 'APPROVED' && canApplyChangeRequests && (
                              <Button
                                size="sm"
                                onClick={() => handleApply(request.id)}
                                className="bg-blue-600 hover:bg-blue-700"
                              >
                                Apply Changes
                              </Button>
                            )}
                          </div>
                        </div>
                        
                        {/* Expanded Details */}
                        {selectedRequest?.id === request.id && (
                          <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700 space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div>
                                <h4 className="font-medium text-gray-900 dark:text-white mb-2">Current Clause</h4>
                                <p className="text-sm text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-800 p-3 rounded">
                                  {request.currentClause}
                                </p>
                              </div>
                              <div>
                                <h4 className="font-medium text-gray-900 dark:text-white mb-2">Proposed Change</h4>
                                <p className="text-sm text-gray-600 dark:text-gray-400 bg-blue-50 dark:bg-blue-900/20 p-3 rounded">
                                  {request.proposedChange}
                                </p>
                              </div>
                            </div>
                            <div>
                              <h4 className="font-medium text-gray-900 dark:text-white mb-2">Justification</h4>
                              <p className="text-sm text-gray-600 dark:text-gray-400">
                                {request.justification}
                              </p>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
} 