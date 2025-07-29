'use client';
import React from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Document } from "@/store/documentsStore";
import { useRouter } from "next/navigation";
import { 
  FileText, 
  Calendar, 
  User, 
  Eye, 
  Download, 
  Clock, 
  Tag,
  Info,
  ExternalLink,
  RefreshCw,
  AlertCircle
} from "lucide-react";

interface DocumentOverviewProps {
  document: Document | null;
  loading: boolean;
}

export function DocumentOverview({ document, loading }: DocumentOverviewProps) {
  const router = useRouter();

  const handleViewDocument = () => {
    if (document?.id) {
      router.push(`/documents/${document.id}/view`);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "APPROVED":
        return "✅";
      case "PUBLISHED":
        return "📢";
      case "UNDER_REVIEW":
        return "⏳";
      case "REJECTED":
        return "❌";
      case "DRAFT":
        return "📝";
      case "OBSOLETE":
        return "🗄️";
      default:
        return "📄";
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <Skeleton className="h-6 w-24 rounded" />
            <Skeleton className="h-20 w-full rounded-lg" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-32 rounded" />
              <Skeleton className="h-4 w-48 rounded" />
            </div>
          </div>
          <div className="space-y-4">
            <Skeleton className="h-6 w-32 rounded" />
            <Skeleton className="h-32 w-full rounded-lg" />
          </div>
        </div>
      </div>
    );
  }

  if (!document) {
    return (
      <div className="text-center py-12">
        <div className="text-gray-400 text-4xl mb-4">📄</div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
          Document Not Found
        </h3>
        <p className="text-gray-600 dark:text-gray-400">
          The document information could not be loaded.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Recently Updated Banner */}
      {document.isRecentlyUpdated && document.lastUpdatedViaChangeRequest && (
        <Card className="border-0 shadow-sm bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 border-l-4 border-l-green-500">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <RefreshCw className="h-5 w-5 text-green-600 dark:text-green-400 animate-pulse" />
              <div className="flex-1">
                <h3 className="text-sm font-semibold text-green-800 dark:text-green-200 mb-1">
                  Recently Updated via Change Request
                </h3>
                <p className="text-sm text-green-700 dark:text-green-300">
                  This document was recently updated with approved changes on{' '}
                  {new Date(document.lastUpdatedViaChangeRequest).toLocaleDateString()} at{' '}
                  {new Date(document.lastUpdatedViaChangeRequest).toLocaleTimeString()}.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Document Description */}
      <Card className="border-0 shadow-sm bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Info className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            Document Description
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="prose prose-sm max-w-none">
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
              {document.description || (
                <span className="italic text-gray-500 dark:text-gray-400">
                  No description provided for this document.
                </span>
              )}
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Document Details */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Tag className="h-5 w-5 text-green-600 dark:text-green-400" />
              Document Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4">
              <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <div className="flex items-center gap-2">
                  <Tag className="h-4 w-4 text-gray-500" />
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Type</span>
                </div>
                <Badge variant="outline">{document.type || 'N/A'}</Badge>
              </div>
              
              <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <div className="flex items-center gap-2">
                  <div className="text-lg">{getStatusIcon(document.status)}</div>
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Status</span>
                </div>
                <Badge 
                  className={
                    document.status === "APPROVED" ? "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400" :
                    document.status === "PUBLISHED" ? "bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400" :
                    document.status === "UNDER_REVIEW" ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400" :
                    document.status === "REJECTED" ? "bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400" :
                    document.status === "DRAFT" ? "bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400" :
                    "bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400"
                  }
                >
                  {document.status.replace(/_/g, " ")}
                </Badge>
              </div>
              
              <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-gray-500" />
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Owner</span>
                </div>
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  {document.owner?.firstName} {document.owner?.lastName}
                </span>
              </div>
              
              <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-gray-500" />
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Created</span>
                </div>
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  {new Date(document.createdAt).toLocaleDateString()}
                </span>
              </div>
              
              <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-gray-500" />
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Last Updated</span>
                </div>
                <div className="text-right">
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    {new Date(document.updatedAt).toLocaleDateString()}
                  </span>
                  {document.lastUpdatedViaChangeRequest && (
                    <div className="text-xs text-green-600 dark:text-green-400 mt-1">
                      via Change Request
                    </div>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Document Viewer */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-lg">
              <FileText className="h-5 w-5 text-purple-600 dark:text-purple-400" />
              Document Viewer
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {document.currentVersion?.id ? (
                <div className="space-y-4">
                  <div className="p-6 bg-gradient-to-br from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 rounded-lg border-2 border-dashed border-purple-200 dark:border-purple-800">
                    <div className="text-center space-y-4 max-h-[500px] overflow-y-auto scrollbar-thin scrollbar-thumb-purple-200 scrollbar-track-purple-50">
                      <div className="text-4xl">📄</div>
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                          Document Available
                        </h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                          Version {document.currentVersion.version} • PDF Format
                        </p>
                        <div className="flex justify-center">
                          <Button
                            onClick={handleViewDocument}
                            className="bg-purple-600 hover:bg-purple-700 text-white"
                          >
                            <Eye className="h-4 w-4 mr-2" />
                            View Document
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="text-center p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      <div className="font-medium text-gray-900 dark:text-white">Version</div>
                      <div className="text-gray-600 dark:text-gray-400">{document.currentVersion.version}</div>
                    </div>
                    <div className="text-center p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      <div className="font-medium text-gray-900 dark:text-white">Format</div>
                      <div className="text-gray-600 dark:text-gray-400">PDF</div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-8 text-center">
                  <div className="text-gray-400 text-4xl mb-4">📄</div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                    No File Available
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400">
                    This document doesn't have an associated file.
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
} 