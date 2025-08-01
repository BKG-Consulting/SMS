'use client';
import React from "react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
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
  Loader2
} from "lucide-react";
import { useDocumentDetails } from "./useDocumentDetails";
import { DocumentActions } from "./_components/DocumentActions";
import { fetchSecurePdfUrl } from "@/api/document";
import { toast } from "sonner";

export default function DocumentDetailsPage({ params }: { params: any }) {
  const { token, user } = useAuth();
  const actualParams = typeof (params as any).then === "function" ? React.use(params) : params;
  const { documentId } = actualParams;
  const router = useRouter();
  const { document, loading, error, refresh } = useDocumentDetails(documentId, token);
  
  // PDF viewing state
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [viewingPdf, setViewingPdf] = useState(false);
  const [loadingPdf, setLoadingPdf] = useState(false);

  const handleSuccess = () => {
    refresh();
  };

  const handleViewDocument = async () => {
    if (!document?.currentVersion?.fileUrl) {
      toast.error('Document file not available');
      return;
    }

    setLoadingPdf(true);
    try {
      const url = await fetchSecurePdfUrl(documentId, token || '');
      setPdfUrl(url);
      setViewingPdf(true);
    } catch (error) {
      console.error('Failed to load document:', error);
      toast.error('Failed to load document');
    } finally {
      setLoadingPdf(false);
    }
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
            <Button
              onClick={refresh}
              variant="outline"
              size="sm"
              className="ml-4"
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
          
          {/* Status Description */}
          <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
            <p className="text-sm text-blue-800 dark:text-blue-200">
              {getStatusDescription(document.status)}
            </p>
          </div>
        </div>

        {/* Document Actions */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Eye className="h-5 w-5" />
              Document Actions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-4">
              <Button
                onClick={handleViewDocument}
                disabled={loadingPdf || !document.currentVersion?.fileUrl}
                className="bg-[#00A79D] hover:bg-[#00A79D]/90 text-white"
              >
                {loadingPdf ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Loading...
                  </>
                ) : (
                  <>
                    <Eye className="mr-2 h-4 w-4" />
                    View Document
                  </>
                )}
              </Button>
              
              {document.currentVersion?.fileUrl && (
                <Button
                  onClick={handleDownloadDocument}
                  variant="outline"
                >
                  <Download className="mr-2 h-4 w-4" />
                  Download
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Document Information */}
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
                changeRequests={[]}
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
                    Found an issue or need changes to this document? Submit a change request for review.
                  </p>
                  <Button
                    onClick={() => router.push(`/change-request?documentId=${documentId}`)}
                    variant="outline"
                    size="sm"
                    className="w-full"
                  >
                    <FileText className="mr-2 h-4 w-4" />
                    Submit Change Request
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* PDF Viewer Modal */}
        {viewingPdf && pdfUrl && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-gray-900 rounded-lg w-full max-w-6xl h-full max-h-[90vh] flex flex-col">
              <div className="flex items-center justify-between p-4 border-b dark:border-gray-700">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  {document.title}
                </h3>
                <Button
                  onClick={() => setViewingPdf(false)}
                  variant="ghost"
                  size="sm"
                >
                  ×
                </Button>
              </div>
              <div className="flex-1 p-4">
                <iframe
                  src={pdfUrl}
                  className="w-full h-full border-0 rounded"
                  title={document.title}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
} 