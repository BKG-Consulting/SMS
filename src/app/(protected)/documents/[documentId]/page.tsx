'use client';
import React from "react";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { 
  ArrowLeft, 
  FileText, 
  Clock, 
  User, 
  Calendar, 
  Eye, 
  Download,
  CheckCircle,
  AlertTriangle,
  RefreshCw,
  Loader2,
  MessageSquare,
  Info,
  History,
  Settings
} from "lucide-react";
import { useDocumentDetails } from "./useDocumentDetails";
import { DocumentActions } from "./_components/DocumentActions";
import { DocumentChangeRequests } from "./_components/DocumentChangeRequests";

import { toast } from "sonner";

export default function DocumentDetailsPage({ params }: { params: any }) {
  const { token, user } = useAuth();
  const actualParams = typeof (params as any).then === "function" ? React.use(params) : params;
  const { documentId } = actualParams;
  const router = useRouter();
  const searchParams = useSearchParams();
  const { document, loading, error, refresh } = useDocumentDetails(documentId, token);
  
  // Tab and change request state
  const [activeTab, setActiveTab] = useState('overview');
  const [changeRequests, setChangeRequests] = useState<any[]>([]);
  const [changeRequestsLoading, setChangeRequestsLoading] = useState(false);
  const [highlightedChangeRequest, setHighlightedChangeRequest] = useState<string | undefined>(undefined);

  // Handle URL parameters for tab and change request highlighting
  useEffect(() => {
    const tab = searchParams.get('tab');
    const crId = searchParams.get('cr');
    
    if (tab === 'changeRequests') {
      setActiveTab('changeRequests');
      if (crId) {
        setHighlightedChangeRequest(crId);
      }
    }
  }, [searchParams]);

  // Fetch change requests when tab is active
  useEffect(() => {
    if (activeTab === 'changeRequests' && documentId && token) {
      fetchChangeRequests();
    }
  }, [activeTab, documentId, token]);

  const fetchChangeRequests = async () => {
    setChangeRequestsLoading(true);
    try {
      const response = await fetch(`https://dualdauth.onrender.com/api/documents/${documentId}/change-requests`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      if (response.ok) {
        const data = await response.json();
        setChangeRequests(data.changeRequests || []);
      } else {
        console.error('Failed to fetch change requests');
        setChangeRequests([]);
      }
    } catch (error) {
      console.error('Error fetching change requests:', error);
      setChangeRequests([]);
    } finally {
      setChangeRequestsLoading(false);
    }
  };

  const handleSuccess = () => {
    refresh();
    if (activeTab === 'changeRequests') {
      fetchChangeRequests();
    }
  };

  const handleViewDocument = async () => {
    router.push(`/documents/${documentId}/view`);
  };

  const handleDownloadDocument = async () => {
    try {
      const response = await fetch(`https://dualdauth.onrender.com/api/documents/${documentId}/download`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = document?.title || 'document.pdf';
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        toast.success('Document downloaded successfully');
      } else {
        toast.error('Failed to download document');
      }
    } catch (error) {
      console.error('Download error:', error);
      toast.error('Failed to download document');
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      'DRAFT': { variant: 'secondary', icon: Clock },
      'PUBLISHED': { variant: 'default', icon: CheckCircle },
      'UNDER_REVIEW': { variant: 'outline', icon: RefreshCw },
      'APPROVED': { variant: 'default', icon: CheckCircle },
      'REJECTED': { variant: 'destructive', icon: AlertTriangle },
      'OBSOLETE': { variant: 'secondary', icon: AlertTriangle }
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig['DRAFT'];
    const Icon = config.icon;

    return (
      <Badge variant={config.variant as any} className="flex items-center gap-1">
        <Icon className="h-3 w-3" />
        {status.replace('_', ' ')}
      </Badge>
    );
  };

  const getStatusDescription = (status: string) => {
    const descriptions = {
      'DRAFT': 'Document is in draft mode and not yet published',
      'PUBLISHED': 'Document is published and available to all users',
      'UNDER_REVIEW': 'Document is currently under review',
      'APPROVED': 'Document has been approved',
      'REJECTED': 'Document has been rejected',
      'OBSOLETE': 'Document is archived and no longer active'
    };
    return descriptions[status as keyof typeof descriptions] || 'Unknown status';
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-6 max-w-6xl">
        <div className="space-y-6">
          <Skeleton className="h-8 w-64" />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              <Skeleton className="h-32" />
              <Skeleton className="h-64" />
            </div>
            <div className="space-y-4">
              <Skeleton className="h-32" />
              <Skeleton className="h-48" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !document) {
    return (
      <div className="container mx-auto px-4 py-6 max-w-6xl">
        <div className="text-center py-12">
          <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
            Document Not Found
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            {error || 'The document you are looking for could not be found.'}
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
        
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
              {document.title}
            </h1>
            <div className="flex items-center gap-3 text-sm text-gray-600 dark:text-gray-400">
              <span className="flex items-center gap-1">
                <FileText className="h-4 w-4" />
                {document.type}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <User className="h-4 w-4" />
                {document.owner?.firstName} {document.owner?.lastName}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Calendar className="h-4 w-4" />
                {new Date(document.createdAt).toLocaleDateString()}
              </span>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            {getStatusBadge(document.status)}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Document Information */}
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Info className="h-5 w-5" />
                Document Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {document.description && (
                <div>
                  <h4 className="font-medium text-gray-900 dark:text-white mb-2">Description</h4>
                  <p className="text-gray-600 dark:text-gray-400 text-sm">
                    {document.description}
                  </p>
                </div>
              )}
              
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="font-medium text-gray-900 dark:text-white">Status:</span>
                  <p className="text-gray-600 dark:text-gray-400 mt-1">
                    {getStatusDescription(document.status)}
                  </p>
                </div>
                <div>
                  <span className="font-medium text-gray-900 dark:text-white">Version:</span>
                  <p className="text-gray-600 dark:text-gray-400 mt-1">
                    {document.currentVersion?.version || '1.0'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Document Actions */}
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Settings className="h-5 w-5" />
                Document Actions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-3">
                <Button onClick={handleViewDocument} className="flex items-center gap-2">
                  <Eye className="h-4 w-4" />
                  View Document
                </Button>
                <Button onClick={handleDownloadDocument} variant="outline" className="flex items-center gap-2">
                  <Download className="h-4 w-4" />
                  Download
                </Button>
                <Button onClick={refresh} variant="ghost" className="flex items-center gap-2">
                  <RefreshCw className="h-4 w-4" />
                  Refresh
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Tabs */}
          <Card>
            <CardContent className="p-0">
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="overview" className="flex items-center gap-2">
                    <Info className="h-4 w-4" />
                    Overview
                  </TabsTrigger>
                  <TabsTrigger value="changeRequests" className="flex items-center gap-2">
                    <MessageSquare className="h-4 w-4" />
                    Change Requests
                    {changeRequests.length > 0 && (
                      <Badge variant="secondary" className="ml-1">
                        {changeRequests.length}
                      </Badge>
                    )}
                  </TabsTrigger>
                  <TabsTrigger value="history" className="flex items-center gap-2">
                    <History className="h-4 w-4" />
                    History
                  </TabsTrigger>
                </TabsList>
                
                <TabsContent value="overview" className="p-6">
                  <div className="space-y-6">
                    {token && (
                      <DocumentActions 
                        document={document} 
                        documentId={documentId} 
                        token={token} 
                        onSuccess={handleSuccess} 
                      />
                    )}
                    
                    {/* Submit Change Request Section */}
                    {document.status === 'PUBLISHED' && (
                      <Card>
                        <CardHeader className="pb-4">
                          <CardTitle className="flex items-center gap-2 text-lg">
                            <MessageSquare className="h-5 w-5" />
                            Request Changes
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-4">
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              Found an issue or need changes to this document? Submit a change request for review by HOD and MR.
                            </p>
                            <Button
                              onClick={() => router.push(`/change-request?documentId=${documentId}`)}
                              variant="outline"
                              className="w-full sm:w-auto bg-blue-50 hover:bg-blue-100 border-blue-200 text-blue-700 dark:bg-blue-900/20 dark:border-blue-800 dark:text-blue-400 dark:hover:bg-blue-900/40"
                            >
                              <MessageSquare className="mr-2 h-4 w-4" />
                              Submit Change Request
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    )}
                  </div>
                </TabsContent>
                
                <TabsContent value="changeRequests" className="p-6">
                  <DocumentChangeRequests
                    changeRequests={changeRequests}
                    loading={changeRequestsLoading}
                    highlightId={highlightedChangeRequest}
                    onSuccess={handleSuccess}
                  />
                </TabsContent>
                
                <TabsContent value="history" className="p-6">
                  <div className="text-center py-8">
                    <History className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                      Document History
                    </h3>
                    <p className="text-gray-600 dark:text-gray-400">
                      Version history and audit trail will be displayed here.
                    </p>
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Document Status */}
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="text-lg">Status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600 dark:text-gray-400">Current Status</span>
                {getStatusBadge(document.status)}
              </div>
              <Separator />
              <div className="text-xs text-gray-500">
                {getStatusDescription(document.status)}
              </div>
            </CardContent>
          </Card>

          {/* Document Owner */}
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="text-lg">Owner</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center">
                  <User className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <p className="font-medium text-gray-900 dark:text-white">
                    {document.owner?.firstName} {document.owner?.lastName}
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {document.owner?.email}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Document Metadata */}
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="text-lg">Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Created</span>
                <span className="font-medium">
                  {new Date(document.createdAt).toLocaleDateString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Last Updated</span>
                <span className="font-medium">
                  {new Date(document.updatedAt).toLocaleDateString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Type</span>
                <span className="font-medium">{document.type}</span>
              </div>
              {document.currentVersion && (
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Version</span>
                  <span className="font-medium">{document.currentVersion.version}</span>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
} 