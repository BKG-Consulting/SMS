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

  const handleRequestChanges = () => {
    router.push(`/change-request?documentId=${documentId}`);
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

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Document Information Table */}
        <div className="lg:col-span-2">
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
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Property</TableHead>
                    <TableHead>Value</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell className="font-medium">Title</TableCell>
                    <TableCell>{document.title}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleViewDocument}
                        className="flex items-center gap-1"
                      >
                        <Eye className="h-4 w-4" />
                        View Document
                      </Button>
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Owner</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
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
                    </TableCell>
                    <TableCell className="text-right">
                      {document.status === 'PUBLISHED' && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleRequestChanges}
                          className="flex items-center gap-1"
                        >
                          <MessageSquare className="h-4 w-4" />
                          Request Changes
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Status</TableCell>
                    <TableCell>
                      {getStatusBadge(document.status)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={refresh}
                        className="flex items-center gap-1"
                      >
                        <RefreshCw className="h-4 w-4" />
                        Refresh
                      </Button>
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Version</TableCell>
                    <TableCell>{document.currentVersion?.version || '1.0'}</TableCell>
                    <TableCell className="text-right">
                      {/* Empty for version row */}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Type</TableCell>
                    <TableCell>
                      <Badge variant="outline">{document.type}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {/* Empty for type row */}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Created</TableCell>
                    <TableCell>{new Date(document.createdAt).toLocaleDateString()}</TableCell>
                    <TableCell className="text-right">
                      {/* Empty for created row */}
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Document Status */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Status Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Current Status</span>
                {getStatusBadge(document.status)}
              </div>
              <div className="text-xs text-gray-500 leading-relaxed">
                {document.status === 'DRAFT' && 'Document is in draft mode and not yet published'}
                {document.status === 'PUBLISHED' && 'Document is published and available to all users'}
                {document.status === 'UNDER_REVIEW' && 'Document is currently under review'}
                {document.status === 'APPROVED' && 'Document has been approved'}
                {document.status === 'REJECTED' && 'Document has been rejected'}
                {document.status === 'OBSOLETE' && 'Document is archived and no longer active'}
              </div>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button 
                onClick={handleViewDocument} 
                className="w-full justify-start"
                size="sm"
              >
                <Eye className="mr-2 h-4 w-4" />
                View Document
              </Button>
              {document.status === 'PUBLISHED' && (
                <Button 
                  variant="outline" 
                  className="w-full justify-start"
                  size="sm"
                  onClick={handleRequestChanges}
                >
                  <MessageSquare className="mr-2 h-4 w-4" />
                  Request Changes
                </Button>
              )}
              <Button 
                variant="outline" 
                className="w-full justify-start"
                size="sm"
                onClick={refresh}
              >
                <RefreshCw className="mr-2 h-4 w-4" />
                Refresh
              </Button>
            </CardContent>
          </Card>

          {/* Document Metadata */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Document Details</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableBody>
                  <TableRow>
                    <TableCell className="text-xs text-gray-600">Created</TableCell>
                    <TableCell className="text-xs">
                      {new Date(document.createdAt).toLocaleDateString()}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="text-xs text-gray-600">Updated</TableCell>
                    <TableCell className="text-xs">
                      {new Date(document.updatedAt).toLocaleDateString()}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="text-xs text-gray-600">Type</TableCell>
                    <TableCell className="text-xs">{document.type}</TableCell>
                  </TableRow>
                  {document.currentVersion && (
                    <TableRow>
                      <TableCell className="text-xs text-gray-600">Version</TableCell>
                      <TableCell className="text-xs">{document.currentVersion.version}</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
} 