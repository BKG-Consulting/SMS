'use client';
import React from "react";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  ArrowLeft, 
  FileText, 
  Clock, 
  User, 
  Calendar, 
  Eye, 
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
      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="space-y-8">
          <Skeleton className="h-8 w-64" />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <Skeleton className="h-32" />
              <Skeleton className="h-64" />
            </div>
            <div className="space-y-6">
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
      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="text-center py-12">
          <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Document Not Found
          </h2>
          <p className="text-gray-600 mb-6">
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
    <div className="max-w-6xl mx-auto px-6 py-8">
      {/* Header */}
      <div className="mb-8">
        <Button
          variant="ghost"
          onClick={() => router.push('/documents')}
          className="mb-6 text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Documents
        </Button>
        
        <div className="flex items-start justify-between mb-6">
          <div className="flex-1">
            <h1 className="text-3xl font-bold text-gray-900 mb-3">
              {document.title}
            </h1>
            <div className="flex items-center gap-4 text-sm text-gray-600">
              <span className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                {document.type}
              </span>
              <span className="flex items-center gap-2">
                <User className="h-4 w-4" />
                {document.owner?.firstName} {document.owner?.lastName}
              </span>
              <span className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                {new Date(document.createdAt).toLocaleDateString()}
              </span>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            {getStatusBadge(document.status)}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-3 mb-8">
          <Button onClick={handleViewDocument} className="flex items-center gap-2">
            <Eye className="h-4 w-4" />
            View Document
          </Button>
          <Button onClick={refresh} variant="ghost" className="flex items-center gap-2">
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-8">
          {/* Document Information */}
          <div className="border-b border-gray-200 pb-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Info className="h-5 w-5" />
              Document Information
            </h2>
            
            {document.description && (
              <div className="mb-6">
                <h3 className="font-medium text-gray-900 mb-2">Description</h3>
                <p className="text-gray-600 text-sm leading-relaxed">
                  {document.description}
                </p>
              </div>
            )}
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
              <div>
                <span className="font-medium text-gray-900">Status:</span>
                <p className="text-gray-600 mt-1">
                  {getStatusDescription(document.status)}
                </p>
              </div>
              <div>
                <span className="font-medium text-gray-900">Version:</span>
                <p className="text-gray-600 mt-1">
                  {document.currentVersion?.version || '1.0'}
                </p>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="border-b border-gray-200">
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
              
              <TabsContent value="overview" className="pt-6">
                <div className="space-y-8">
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
                    <div className="border border-gray-200 rounded-lg p-6">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                        <MessageSquare className="h-5 w-5" />
                        Request Changes
                      </h3>
                      <div className="space-y-4">
                        <p className="text-sm text-gray-600">
                          Found an issue or need changes to this document? Submit a change request for review by HOD and MR.
                        </p>
                        <Button
                          onClick={() => router.push(`/change-request?documentId=${documentId}`)}
                          variant="outline"
                          className="bg-blue-50 hover:bg-blue-100 border-blue-200 text-blue-700"
                        >
                          <MessageSquare className="mr-2 h-4 w-4" />
                          Submit Change Request
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </TabsContent>
              
              <TabsContent value="changeRequests" className="pt-6">
                <DocumentChangeRequests
                  changeRequests={changeRequests}
                  loading={changeRequestsLoading}
                  highlightId={highlightedChangeRequest}
                  onSuccess={handleSuccess}
                />
              </TabsContent>
              
              <TabsContent value="history" className="pt-6">
                <div className="text-center py-12">
                  <History className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    Document History
                  </h3>
                  <p className="text-gray-600">
                    Version history and audit trail will be displayed here.
                  </p>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-8">
          {/* Document Status */}
          <div className="border-b border-gray-200 pb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Status</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Current Status</span>
                {getStatusBadge(document.status)}
              </div>
              <div className="text-xs text-gray-500 leading-relaxed">
                {getStatusDescription(document.status)}
              </div>
            </div>
          </div>

          {/* Document Owner */}
          <div className="border-b border-gray-200 pb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Owner</h3>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                <User className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="font-medium text-gray-900">
                  {document.owner?.firstName} {document.owner?.lastName}
                </p>
                <p className="text-sm text-gray-600">
                  {document.owner?.email}
                </p>
              </div>
            </div>
          </div>

          {/* Document Metadata */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Details</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Created</span>
                <span className="font-medium">
                  {new Date(document.createdAt).toLocaleDateString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Last Updated</span>
                <span className="font-medium">
                  {new Date(document.updatedAt).toLocaleDateString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Type</span>
                <span className="font-medium">{document.type}</span>
              </div>
              {document.currentVersion && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Version</span>
                  <span className="font-medium">{document.currentVersion.version}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
} 