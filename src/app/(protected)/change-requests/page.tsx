'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/auth-context';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageHeader } from '@/components/ui/page-header';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Clock, 
  CheckCircle, 
  XCircle, 
  Eye, 
  MessageSquare,
  Search
} from 'lucide-react';
import { toast } from 'sonner';
import { fetchChangeRequests, ChangeRequest } from '@/api/changeRequest';
import { useDocumentsStore } from '@/store/documentsStore';

export default function ChangeRequestsPage() {
  const router = useRouter();
  const { token, user } = useAuth();
  const { documents } = useDocumentsStore();
  const [changeRequests, setChangeRequests] = useState<ChangeRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [activeTab, setActiveTab] = useState('all');

  useEffect(() => {
    if (token) {
      loadChangeRequests();
    }
  }, [token]);

  const loadChangeRequests = async () => {
    setLoading(true);
    try {
      const requests = await fetchChangeRequests(token);
      setChangeRequests(requests);
    } catch (error) {
      toast.error('Failed to load change requests');
    } finally {
      setLoading(false);
    }
  };

  // Filter change requests based on search and filters
  const filteredChangeRequests = changeRequests.filter(cr => {
    const matchesSearch = 
      cr.document?.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      cr.clauseNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      cr.requestedBy?.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      cr.requestedBy?.lastName.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || cr.status === statusFilter;
    
    let matchesTab = true;
    if (activeTab === 'pending') {
      matchesTab = cr.status === 'UNDER_REVIEW';
    } else if (activeTab === 'approved') {
      matchesTab = cr.status === 'APPROVED';
    } else if (activeTab === 'rejected') {
      matchesTab = cr.status === 'REJECTED';
    } else if (activeTab === 'applied') {
      matchesTab = cr.status === 'APPLIED';
    }
    
    return matchesSearch && matchesStatus && matchesTab;
  });

  const getStatusBadge = (status: string) => {
    const variants = {
      'UNDER_REVIEW': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400',
      'APPROVED': 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400',
      'REJECTED': 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400',
      'APPLIED': 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400'
    };
    return variants[status as keyof typeof variants] || variants['UNDER_REVIEW'];
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'APPROVED':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'REJECTED':
        return <XCircle className="h-4 w-4 text-red-600" />;
      case 'APPLIED':
        return <CheckCircle className="h-4 w-4 text-blue-600" />;
      case 'UNDER_REVIEW':
      default:
        return <Clock className="h-4 w-4 text-yellow-600" />;
    }
  };

  const statusOptions = [
    { value: 'all', label: 'All Status' },
    { value: 'UNDER_REVIEW', label: 'Under Review' },
    { value: 'APPROVED', label: 'Approved' },
    { value: 'REJECTED', label: 'Rejected' },
    { value: 'APPLIED', label: 'Applied' }
  ];

  const tabOptions = [
    { value: 'all', label: 'All Requests', count: changeRequests.length },
    { value: 'pending', label: 'Pending', count: changeRequests.filter(cr => cr.status === 'UNDER_REVIEW').length },
    { value: 'approved', label: 'Approved', count: changeRequests.filter(cr => cr.status === 'APPROVED').length },
    { value: 'rejected', label: 'Rejected', count: changeRequests.filter(cr => cr.status === 'REJECTED').length },
    { value: 'applied', label: 'Applied', count: changeRequests.filter(cr => cr.status === 'APPLIED').length }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <PageHeader
          title="Change Requests"
          description="Track and manage document change requests"
          includeTenantName={false}
        />

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card className="bg-gradient-to-r from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-blue-600 dark:text-blue-400">Total Requests</p>
                  <p className="text-2xl font-bold text-blue-900 dark:text-blue-100">{changeRequests.length}</p>
                </div>
                <MessageSquare className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-r from-yellow-50 to-yellow-100 dark:from-yellow-900/20 dark:to-yellow-800/20">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-yellow-600 dark:text-yellow-400">Pending Review</p>
                  <p className="text-2xl font-bold text-yellow-900 dark:text-yellow-100">
                    {changeRequests.filter(cr => cr.status === 'UNDER_REVIEW').length}
                  </p>
                </div>
                <Clock className="h-8 w-8 text-yellow-600" />
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-r from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-green-600 dark:text-green-400">Approved</p>
                  <p className="text-2xl font-bold text-green-900 dark:text-green-100">
                    {changeRequests.filter(cr => cr.status === 'APPROVED').length}
                  </p>
                </div>
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-r from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-purple-600 dark:text-purple-400">Applied</p>
                  <p className="text-2xl font-bold text-purple-900 dark:text-purple-100">
                    {changeRequests.filter(cr => cr.status === 'APPLIED').length}
                  </p>
                </div>
                <CheckCircle className="h-8 w-8 text-purple-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card className="mb-6">
          <CardContent className="p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search by document, clause, or requester..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  {statusOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Change Requests List */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-blue-600" />
              Change Requests
            </CardTitle>
            <CardDescription>
              Track the status of all document change requests
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
              <TabsList className="grid w-full grid-cols-5">
                {tabOptions.map((tab) => (
                  <TabsTrigger key={tab.value} value={tab.value} className="flex items-center gap-2">
                    {tab.label}
                    <Badge variant="secondary" className="ml-1">
                      {tab.count}
                    </Badge>
                  </TabsTrigger>
                ))}
              </TabsList>

              <TabsContent value={activeTab} className="space-y-4">
                {loading ? (
                  <div className="text-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                    <p className="mt-2 text-gray-500">Loading change requests...</p>
                  </div>
                ) : filteredChangeRequests.length === 0 ? (
                  <div className="text-center py-12">
                    <MessageSquare className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2">No change requests found</h3>
                    <p className="text-gray-500">
                      {searchTerm || statusFilter !== 'all' 
                        ? 'Try adjusting your search or filters'
                        : 'No change requests have been submitted yet'
                      }
                    </p>
                  </div>
                ) : (
                  <div className="grid gap-4">
                    {filteredChangeRequests.map((cr) => (
                      <Card key={cr.id} className="hover:shadow-md transition-shadow">
                        <CardContent className="p-6">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-3 mb-2">
                                {getStatusIcon(cr.status)}
                                <h3 className="text-lg font-semibold">
                                  Change Request for {cr.document?.title}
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
                                  <span className="font-medium">Requester:</span> {cr.requestedBy?.firstName} {cr.requestedBy?.lastName}
                                </div>
                                <div>
                                  <span className="font-medium">Department:</span> {cr.requestedBy?.department?.name || 'N/A'}
                                </div>
                              </div>
                              
                              <div className="space-y-2 text-sm">
                                <div>
                                  <span className="font-medium">Current Clause:</span>
                                  <p className="text-gray-600 dark:text-gray-400 mt-1 bg-gray-50 dark:bg-gray-800 p-2 rounded line-clamp-2">
                                    {cr.currentClause}
                                  </p>
                                </div>
                                <div>
                                  <span className="font-medium">Proposed Change:</span>
                                  <p className="text-gray-600 dark:text-gray-400 mt-1 bg-blue-50 dark:bg-blue-900/20 p-2 rounded line-clamp-2">
                                    {cr.proposedChange}
                                  </p>
                                </div>
                                <div>
                                  <span className="font-medium">Justification:</span>
                                  <p className="text-gray-600 dark:text-gray-400 mt-1 bg-green-50 dark:bg-green-900/20 p-2 rounded line-clamp-2">
                                    {cr.justification}
                                  </p>
                                </div>
                              </div>
                              
                              <div className="mt-3 text-xs text-gray-500">
                                Submitted on {new Date(cr.createdAt).toLocaleDateString()}
                              </div>
                            </div>
                            
                            <div className="flex items-center gap-2 ml-4">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => router.push(`/documents/${cr.documentId}?tab=changeRequests&cr=${cr.id}`)}
                              >
                                <Eye className="h-4 w-4 mr-1" />
                                View Details
                              </Button>
                            </div>
                          </div>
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
    </div>
  );
} 