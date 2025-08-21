'use client';
import React from "react";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
  Settings,
  Download,
  Edit,
  Trash2,
  Archive,
  Send,
  Check,
  X
} from "lucide-react";
import { useDocumentDetails } from "./useDocumentDetails";
import { DocumentActions } from "./_components/DocumentActions";
import { DocumentChangeRequests } from "./_components/DocumentChangeRequests";
import { usePermissionAction } from "@/hooks/usePermissionAction";

import { toast } from "sonner";

export default function DocumentDetailsPage({ params }: { params: any }) {
  const { token, user } = useAuth();
  const { executeWithPermission } = usePermissionAction();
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
    await executeWithPermission(
      'document:read',
      async () => {
        router.push(`/documents/${documentId}/view`);
      },
      {
        permissionDeniedMessage: 'You don\'t have permission to view this document.'
      }
    );
  };

  const handleRequestChanges = async () => {
    await executeWithPermission(
      'documentChangeRequest:create',
      async () => {
        router.push(`/change-request?documentId=${documentId}`);
      },
      {
        permissionDeniedMessage: 'You don\'t have permission to request changes for this document.'
      }
    );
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

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="space-y-8">
          <Skeleton className="h-8 w-64" />
          <div className="space-y-6">
            <Skeleton className="h-32" />
            <Skeleton className="h-64" />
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
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-3">
              {document.title}
            </h1>
            <p className="text-gray-600">
              Document details and actions
            </p>
          </div>
          
          <div className="flex items-center gap-3">
            {getStatusBadge(document.status)}
          </div>
        </div>
      </div>

      {/* Main Content with Tabs */}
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
              <Badge variant="secondary" className="ml-1">
                {changeRequests.length}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-6">
          <div className="space-y-6">
            {/* Document Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Document Information
                </CardTitle>
                <CardDescription>
                  Essential document details and available actions
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      <div>
                        <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Title</p>
                        <p className="text-lg font-semibold text-gray-900 dark:text-white">{document.title}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      <div>
                        <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Status</p>
                        <div className="flex items-center gap-2 mt-1">
                          {getStatusBadge(document.status)}
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      <div>
                        <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Type</p>
                        <Badge variant="outline" className="mt-1">{document.type}</Badge>
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      <div>
                        <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Owner</p>
                        <div className="flex items-center gap-2 mt-1">
                          <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                            <User className="h-4 w-4 text-blue-600" />
                          </div>
                          <div>
                            <p className="font-medium text-sm">
                              {document.owner?.firstName} {document.owner?.lastName}
                            </p>
                            <p className="text-xs text-gray-600">
                              {document.owner?.email}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      <div>
                        <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Version</p>
                        <p className="text-lg font-semibold text-gray-900 dark:text-white">
                          {document.currentVersion?.version || '1.0'}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      <div>
                        <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Created</p>
                        <p className="text-sm text-gray-900 dark:text-white">
                          {new Date(document.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Actions */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  Actions
                </CardTitle>
                <CardDescription>
                  Available actions for this document
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-3">
                  <Button
                    onClick={handleViewDocument}
                    className="flex items-center gap-2"
                  >
                    <Eye className="h-4 w-4" />
                    View Document
                  </Button>
                  
                  {document.status === 'PUBLISHED' && (
                    <Button
                      variant="outline"
                      onClick={handleRequestChanges}
                      className="flex items-center gap-2"
                    >
                      <MessageSquare className="h-4 w-4" />
                      Request Changes
                    </Button>
                  )}
                  
                  <Button
                    variant="outline"
                    onClick={refresh}
                    className="flex items-center gap-2"
                  >
                    <RefreshCw className="h-4 w-4" />
                    Refresh
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Document Metadata */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Info className="h-5 w-5" />
                  Document Details
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableBody>
                    <TableRow>
                      <TableCell className="text-sm font-medium text-gray-600 dark:text-gray-400">Created</TableCell>
                      <TableCell className="text-sm">
                        {new Date(document.createdAt).toLocaleDateString()}
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="text-sm font-medium text-gray-600 dark:text-gray-400">Updated</TableCell>
                      <TableCell className="text-sm">
                        {new Date(document.updatedAt).toLocaleDateString()}
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="text-sm font-medium text-gray-600 dark:text-gray-400">Type</TableCell>
                      <TableCell className="text-sm">{document.type}</TableCell>
                    </TableRow>
                    {document.currentVersion && (
                      <TableRow>
                        <TableCell className="text-sm font-medium text-gray-600 dark:text-gray-400">Version</TableCell>
                        <TableCell className="text-sm">{document.currentVersion.version}</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="changeRequests" className="mt-6">
          <DocumentChangeRequests
            changeRequests={changeRequests}
            loading={changeRequestsLoading}
            highlightId={highlightedChangeRequest}
            onSuccess={handleSuccess}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
} 