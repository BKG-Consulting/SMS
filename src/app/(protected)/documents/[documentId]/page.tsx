'use client';
import React from "react";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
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
  Download,
  CheckCircle,
  AlertTriangle,
  RefreshCw,
  Loader2,
  MessageSquare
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
    // Navigate to the secure PDF viewer page
    router.push(`/documents/${documentId}/view`);
  };

  const handleDownloadDocument = async () => {
    if (!document?.currentVersion?.fileUrl) {
      toast.error('Document file not available');
      return;
    }

    try {
      const response = await fetch(document.currentVersion.fileUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${document.title}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Error downloading document:', error);
      toast.error('Failed to download document');
    }
  };

  const getStatusBadge = (status: string) => {
    const config: Record<string, { variant: any; text: string; icon: any }> = {
      'DRAFT': { variant: 'secondary', text: 'Draft', icon: FileText },
      'UNDER_REVIEW': { variant: 'outline', text: 'Under Review', icon: Clock },
      'APPROVED': { variant: 'default', text: 'Approved', icon: CheckCircle },
      'PUBLISHED': { variant: 'default', text: 'Published', icon: CheckCircle },
      'REJECTED': { variant: 'destructive', text: 'Rejected', icon: AlertTriangle },
      'OBSOLETE': { variant: 'secondary', text: 'Obsolete', icon: FileText }
    };
    
    const config_ = config[status] || { variant: 'secondary', text: status, icon: FileText };
    const Icon = config_.icon;
    return (
      <Badge variant={config_.variant} className="flex items-center gap-1">
        <Icon className="h-3 w-3" />
        {config_.text}
      </Badge>
    );
  };

  const getStatusDescription = (status: string) => {
    switch (status) {
      case 'DRAFT':
        return 'Document is in draft mode and can be edited.';
      case 'UNDER_REVIEW':
        return 'Document is under review by management.';
      case 'APPROVED':
        return 'Document has been approved and is ready for publication.';
      case 'PUBLISHED':
        return 'Document is published and available to all users.';
      case 'REJECTED':
        return 'Document was rejected and needs to be revised.';
      case 'OBSOLETE':
        return 'Document is obsolete and no longer in use.';
      default:
        return 'Document status is unknown.';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
        <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
          {/* Back Button Skeleton */}
          <div className="mb-8">
            <Skeleton className="h-10 w-24 rounded" />
          </div>
          
          {/* Document Info Skeleton */}
          <div className="space-y-6">
            <Skeleton className="h-8 w-96 rounded" />
            <Skeleton className="h-4 w-64 rounded" />
            <div className="flex gap-4">
              <Skeleton className="h-6 w-20 rounded" />
              <Skeleton className="h-6 w-32 rounded" />
            </div>
          </div>
          
          {/* Content Skeleton */}
          <div className="mt-8 space-y-6">
            <Skeleton className="h-64 w-full rounded-xl" />
            <Skeleton className="h-32 w-full rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !document) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
        <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
          <div className="text-center py-12">
            <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              Document Not Found
            </h3>
            <p className="text-gray-500 dark:text-gray-400 mb-4">
              The document you're looking for doesn't exist or you don't have permission to view it.
            </p>
            <Button onClick={() => router.push('/documents')} variant="outline">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Documents
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        {/* Back Button */}
        <div className="mb-8">
          <Button 
            onClick={() => router.push('/documents')} 
            variant="ghost" 
            className="text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition-colors"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Documents
          </Button>
        </div>

        {/* Document Header */}
        <div className="mb-8">
          <div className="flex items-start justify-between mb-4">
            <div className="flex-1">
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                {document.title}
              </h1>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                {document.description || 'No description provided'}
              </p>
              <div className="flex items-center gap-4">
                {getStatusBadge(document.status)}
                <span className="text-sm text-gray-500 dark:text-gray-400">
                  Type: {document.type}
                </span>
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                onClick={handleViewDocument}
                disabled={!document.currentVersion?.fileUrl}
                className="bg-[#00A79D] hover:bg-[#00A79D]/90 text-white"
              >
                <Eye className="mr-2 h-4 w-4" />
                View Document
              </Button>
              <Button
                onClick={refresh}
                variant="outline"
                size="sm"
              >
                <RefreshCw className="h-4 w-4" />
              </Button>
            </div>
          </div>
          
          {/* Status Description */}
          <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
            <p className="text-sm text-blue-800 dark:text-blue-200">
              {getStatusDescription(document.status)}
            </p>
          </div>
        </div>

        {/* Primary Document Action */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Eye className="h-5 w-5" />
              View Document
            </CardTitle>
            <CardDescription>
              Open the document in the secure PDF viewer
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-4">
              <Button
                onClick={handleViewDocument}
                disabled={!document.currentVersion?.fileUrl}
                size="lg"
                className="bg-[#00A79D] hover:bg-[#00A79D]/90 text-white"
              >
                <Eye className="mr-2 h-5 w-5" />
                Open Document Viewer
              </Button>
              
              {document.currentVersion?.fileUrl && (
                <Button
                  onClick={handleDownloadDocument}
                  variant="outline"
                  size="lg"
                >
                  <Download className="mr-2 h-5 w-5" />
                  Download
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Tab System */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="overview" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="changeRequests" className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4" />
              Change Requests
              {changeRequests.length > 0 && (
                <Badge variant="secondary" className="ml-1 text-xs">
                  {changeRequests.length}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="mt-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Document Details */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    Document Details
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Owner</span>
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      {document.owner?.firstName} {document.owner?.lastName}
                    </span>
                  </div>
                  
                  <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Created</span>
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      {new Date(document.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  
                  <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Last Updated</span>
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      {new Date(document.updatedAt).toLocaleDateString()}
                    </span>
                  </div>
                  
                  {document.currentVersion && (
                    <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Version</span>
                      <span className="text-sm text-gray-600 dark:text-gray-400">
                        {document.currentVersion.version}
                      </span>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Workflow Actions */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="h-5 w-5" />
                    Workflow Management
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <DocumentActions
                    document={document}
                    documentId={documentId}
                    token={token || ''}
                    onSuccess={handleSuccess}
                    changeRequests={changeRequests}
                  />
                  
                  {/* Change Request Section for Published Documents */}
                  {document.status === 'PUBLISHED' && (
                    <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
                      <div className="flex items-center gap-2 mb-4">
                        <FileText className="h-4 w-4 text-blue-600" />
                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          Request Changes
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
                        Found an issue or need changes to this document? Submit a change request for review by HOD and MR.
                      </p>
                      <Button
                        onClick={() => router.push(`/change-request?documentId=${documentId}`)}
                        variant="outline"
                        size="sm"
                        className="w-full bg-blue-50 hover:bg-blue-100 border-blue-200 text-blue-700"
                      >
                        <FileText className="mr-2 h-4 w-4" />
                        Submit Change Request
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Change Requests Tab */}
          <TabsContent value="changeRequests" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare className="h-5 w-5" />
                  Change Requests
                </CardTitle>
                <CardDescription>
                  Review and manage change requests for this document
                </CardDescription>
              </CardHeader>
              <CardContent>
                <DocumentChangeRequests
                  changeRequests={changeRequests}
                  loading={changeRequestsLoading}
                  highlightId={highlightedChangeRequest}
                  onSuccess={handleSuccess}
                />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>


      </div>
    </div>
  );
} 