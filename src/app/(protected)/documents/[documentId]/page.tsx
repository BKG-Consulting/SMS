'use client';
import React from "react";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, FileText, Clock, User, Calendar, Eye, Activity } from "lucide-react";
import { useDocumentDetails } from "./useDocumentDetails";
import { DocumentHeader } from "./_components/DocumentHeader";
import { DocumentOverview } from "./_components/DocumentOverview";
import { DocumentVersions } from "./_components/DocumentVersions";
import { DocumentChangeRequests } from "./_components/DocumentChangeRequests";
import { DocumentActions } from "./_components/DocumentActions";

export default function DocumentDetailsPage({ params }: { params: any }) {
  const { token, user } = useAuth();
  const actualParams = typeof (params as any).then === "function" ? React.use(params) : params;
  const { documentId } = actualParams;
  const router = useRouter();
  const searchParams = useSearchParams();
  const { document, versions, changeRequests, loading, error, refresh } = useDocumentDetails(documentId, token);
  const tabParam = searchParams.get("tab");
  const crParam = searchParams.get("cr");
  const [tab, setTab] = useState(tabParam || "overview");

  useEffect(() => {
    if (tabParam && tabParam !== tab) {
      setTab(tabParam);
    }
  }, [tabParam, tab]);

  // Force tab to changeRequests if crParam is present
  useEffect(() => {
    if (crParam && tab !== 'changeRequests') {
      setTab('changeRequests');
    }
  }, [crParam, tab]);

  const handleSuccess = () => {
    // Refresh the data instead of reloading the page
    refresh();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "APPROVED":
        return "bg-green-100 text-green-800 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800";
      case "PUBLISHED":
        return "bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-900/20 dark:text-purple-400 dark:border-purple-800";
      case "UNDER_REVIEW":
        return "bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-400 dark:border-yellow-800";
      case "REJECTED":
        return "bg-red-100 text-red-800 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800";
      case "DRAFT":
        return "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800";
      case "OBSOLETE":
        return "bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-900/20 dark:text-gray-400 dark:border-gray-800";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-900/20 dark:text-gray-400 dark:border-gray-800";
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
        <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
          <div className="space-y-6">
            {/* Header Skeleton */}
            <div className="flex items-center gap-4 mb-8">
              <Skeleton className="h-10 w-10 rounded-full" />
              <div className="space-y-2">
                <Skeleton className="h-6 w-64 rounded" />
                <Skeleton className="h-4 w-32 rounded" />
              </div>
            </div>
            
            {/* Content Skeleton */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-6">
                <Skeleton className="h-32 w-full rounded-lg" />
                <Skeleton className="h-64 w-full rounded-lg" />
              </div>
              <div className="space-y-6">
                <Skeleton className="h-48 w-full rounded-lg" />
                <Skeleton className="h-32 w-full rounded-lg" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="text-red-500 text-6xl">⚠️</div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Error Loading Document</h2>
          <p className="text-gray-600 dark:text-gray-400">{error}</p>
          <Button onClick={() => router.push('/documents')} variant="outline">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Documents
          </Button>
        </div>
      </div>
    );
  }

  if (!document) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="text-gray-400 text-6xl">📄</div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Document Not Found</h2>
          <p className="text-gray-600 dark:text-gray-400">The document you're looking for doesn't exist or has been removed.</p>
          <Button onClick={() => router.push('/documents')} variant="outline">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Documents
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
      <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        {/* Back Button */}
        <div className="mb-6">
          <Button 
            onClick={() => router.push('/documents')} 
            variant="ghost" 
            className="text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Documents
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Document Header */}
            <Card className="border-0 shadow-lg bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm">
              <CardHeader className="pb-4">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                        <FileText className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                      </div>
                      <div>
                        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                          {document.title}
                        </h1>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge className={`${getStatusColor(document.status)} border`}>
                            {document.status.replace(/_/g, " ")}
                          </Badge>
                          <span className="text-sm text-gray-500 dark:text-gray-400">
                            ID: {document.id.slice(0, 8)}...
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                  <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                    <User className="h-4 w-4" />
                    <span>Owner: {document.owner?.firstName} {document.owner?.lastName}</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                    <Calendar className="h-4 w-4" />
                    <span>Created: {new Date(document.createdAt).toLocaleDateString()}</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                    <Clock className="h-4 w-4" />
                    <span>Updated: {new Date(document.updatedAt).toLocaleDateString()}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Tabs */}
            <Card className="border-0 shadow-lg bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm">
              <CardContent className="p-6">
                <Tabs value={tab} onValueChange={setTab} className="w-full">
                  <TabsList className="grid w-full grid-cols-4 mb-6">
                    <TabsTrigger value="overview" className="flex items-center gap-2">
                      <Eye className="h-4 w-4" />
                      Overview
                    </TabsTrigger>
                    <TabsTrigger value="versions" className="flex items-center gap-2">
                      <FileText className="h-4 w-4" />
                      Versions
                    </TabsTrigger>
                    <TabsTrigger value="changeRequests" className="flex items-center gap-2">
                      <Activity className="h-4 w-4" />
                      Change Requests
                    </TabsTrigger>
                    <TabsTrigger value="auditTrail" className="flex items-center gap-2">
                      <Clock className="h-4 w-4" />
                      Audit Trail
                    </TabsTrigger>
                  </TabsList>
                  
                  <TabsContent value="overview" className="space-y-4">
                    <DocumentOverview document={document} loading={loading} />
                  </TabsContent>
                  
                  <TabsContent value="versions" className="space-y-4">
                    <DocumentVersions 
                      versions={versions} 
                      loading={loading} 
                      documentId={documentId} 
                    />
                  </TabsContent>
                  
                  <TabsContent value="changeRequests" className="space-y-4">
                    <DocumentChangeRequests 
                      changeRequests={changeRequests} 
                      loading={loading} 
                      highlightId={crParam || undefined}
                      onSuccess={handleSuccess}
                    />
                  </TabsContent>
                  
                  <TabsContent value="auditTrail" className="space-y-4">
                    <div className="text-center py-12">
                      <div className="text-gray-400 text-4xl mb-4">📊</div>
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                        Audit Trail Coming Soon
                      </h3>
                      <p className="text-gray-600 dark:text-gray-400">
                        Track all changes and activities related to this document.
                      </p>
                    </div>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>

            {/* Document Actions */}
            <DocumentActions 
              document={document}
              documentId={documentId}
              token={token}
              onSuccess={handleSuccess}
              changeRequests={changeRequests}
            />
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Quick Stats */}
            <Card className="border-0 shadow-lg bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="text-lg">Quick Stats</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600 dark:text-gray-400">Versions</span>
                  <Badge variant="secondary">{versions?.length || 0}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600 dark:text-gray-400">Change Requests</span>
                  <Badge variant="secondary">{changeRequests?.length || 0}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600 dark:text-gray-400">Type</span>
                  <Badge variant="outline">{document.type || 'N/A'}</Badge>
                </div>
              </CardContent>
            </Card>

            {/* Document Info */}
            <Card className="border-0 shadow-lg bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="text-lg">Document Info</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Description</label>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                    {document.description || 'No description provided'}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Current Version</label>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                    {document.currentVersion?.version || 'N/A'}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">File Size</label>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                    {document.currentVersion?.fileUrl ? 'Available' : 'No file'}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
} 