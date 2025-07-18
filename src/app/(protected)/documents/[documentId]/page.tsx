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

  // Sync tab state with URL
  const handleTabChange = (newTab: string) => {
    setTab(newTab);
    const params = new URLSearchParams(window.location.search);
    params.set('tab', newTab);
    router.replace(`?${params.toString()}`);
  };

  useEffect(() => {
    if (tabParam && tabParam !== tab) {
      setTab(tabParam);
    }
  }, [tabParam]);

  // Force tab to changeRequests if crParam is present
  useEffect(() => {
    if (crParam && tab !== 'changeRequests') {
      setTab('changeRequests');
      const params = new URLSearchParams(window.location.search);
      params.set('tab', 'changeRequests');
      router.replace(`?${params.toString()}`);
    }
  }, [crParam]);

  const handleSuccess = () => {
    // Refresh the data instead of reloading the page
    refresh();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "APPROVED":
        return "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-800";
      case "PUBLISHED":
        return "bg-[#00A79D]/10 text-[#00A79D] border-[#00A79D]/20 dark:bg-[#00A79D]/20 dark:text-[#00A79D] dark:border-[#00A79D]/30";
      case "UNDER_REVIEW":
        return "bg-[#EF8201]/10 text-[#EF8201] border-[#EF8201]/20 dark:bg-[#EF8201]/20 dark:text-[#EF8201] dark:border-[#EF8201]/30";
      case "REJECTED":
        return "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/30 dark:text-red-400 dark:border-red-800";
      case "DRAFT":
        return "bg-slate-50 text-slate-700 border-slate-200 dark:bg-slate-800/50 dark:text-slate-300 dark:border-slate-700";
      case "OBSOLETE":
        return "bg-gray-50 text-gray-600 border-gray-200 dark:bg-gray-800/50 dark:text-gray-400 dark:border-gray-700";
      default:
        return "bg-gray-50 text-gray-700 border-gray-200 dark:bg-gray-800/50 dark:text-gray-300 dark:border-gray-700";
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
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
                <Skeleton className="h-32 w-full rounded-xl" />
                <Skeleton className="h-64 w-full rounded-xl" />
              </div>
              <div className="space-y-6">
                <Skeleton className="h-48 w-full rounded-xl" />
                <Skeleton className="h-32 w-full rounded-xl" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 flex items-center justify-center">
        <div className="text-center space-y-6 max-w-md mx-auto">
          <div className="w-16 h-16 mx-auto bg-red-50 dark:bg-red-950/30 rounded-full flex items-center justify-center">
            <div className="text-red-500 text-2xl">⚠️</div>
          </div>
          <div>
            <h2 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">Error Loading Document</h2>
            <p className="text-slate-600 dark:text-slate-400 text-sm">{error}</p>
          </div>
          <Button 
            onClick={() => router.push('/documents')} 
            variant="outline"
            className="border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Documents
          </Button>
        </div>
      </div>
    );
  }

  if (!document) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 flex items-center justify-center">
        <div className="text-center space-y-6 max-w-md mx-auto">
          <div className="w-16 h-16 mx-auto bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center">
            <div className="text-slate-400 text-2xl">📄</div>
          </div>
          <div>
            <h2 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">Document Not Found</h2>
            <p className="text-slate-600 dark:text-slate-400 text-sm">The document you're looking for doesn't exist or has been removed.</p>
          </div>
          <Button 
            onClick={() => router.push('/documents')} 
            variant="outline"
            className="border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Documents
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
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

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Document Header */}
            <Card className="border border-slate-200/60 shadow-sm bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-xl overflow-hidden">
              <CardHeader className="pb-4 bg-gradient-to-r from-slate-50 to-white dark:from-slate-800 dark:to-slate-700 border-b border-slate-200/60">
                <div className="flex items-start justify-between">
                  <div className="space-y-3">
                    <div className="flex items-center gap-4">
                      <div className="p-3 bg-gradient-to-br from-[#00A79D]/10 to-[#00A79D]/5 dark:from-[#00A79D]/20 dark:to-[#00A79D]/10 rounded-xl border border-[#00A79D]/20">
                        <FileText className="h-6 w-6 text-[#00A79D]" />
                      </div>
                      <div>
                        <h1 className="text-2xl font-semibold text-slate-900 dark:text-white tracking-tight">
                          {document.title}
                        </h1>
                        <div className="flex items-center gap-3 mt-2">
                          <Badge className={`${getStatusColor(document.status)} border font-medium text-xs px-2.5 py-1`}>
                            {document.status.replace(/_/g, " ")}
                          </Badge>
                          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono bg-slate-100 dark:bg-slate-700 px-2 py-1 rounded">
                            {document.id.slice(0, 8)}...
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
                  <div className="flex items-center gap-3 text-slate-600 dark:text-slate-400">
                    <div className="p-2 bg-slate-100 dark:bg-slate-700 rounded-lg">
                      <User className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-500 uppercase tracking-wide font-medium">Owner</p>
                      <p className="text-slate-700 dark:text-slate-300">{document.owner?.firstName} {document.owner?.lastName}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-slate-600 dark:text-slate-400">
                    <div className="p-2 bg-slate-100 dark:bg-slate-700 rounded-lg">
                      <Calendar className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-500 uppercase tracking-wide font-medium">Created</p>
                      <p className="text-slate-700 dark:text-slate-300">{new Date(document.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-slate-600 dark:text-slate-400">
                    <div className="p-2 bg-slate-100 dark:bg-slate-700 rounded-lg">
                      <Clock className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-500 uppercase tracking-wide font-medium">Updated</p>
                      <p className="text-slate-700 dark:text-slate-300">{new Date(document.updatedAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Tabs */}
            <Card className="border border-slate-200/60 shadow-sm bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-xl overflow-hidden">
              <CardContent className="p-0">
                <Tabs value={tab} onValueChange={handleTabChange} className="w-full">
                  <div className="border-b border-slate-200/60 bg-gradient-to-r from-slate-50 to-white dark:from-slate-800 dark:to-slate-700">
                    <TabsList className="grid w-full grid-cols-4 h-14 bg-transparent border-0 rounded-none">
                      <TabsTrigger 
                        value="overview" 
                        className="flex items-center gap-2 data-[state=active]:bg-white dark:data-[state=active]:bg-slate-700 data-[state=active]:text-[#00A79D] data-[state=active]:shadow-sm rounded-none border-r border-slate-200/60 last:border-r-0"
                      >
                        <Eye className="h-4 w-4" />
                        Overview
                      </TabsTrigger>
                      <TabsTrigger 
                        value="versions" 
                        className="flex items-center gap-2 data-[state=active]:bg-white dark:data-[state=active]:bg-slate-700 data-[state=active]:text-[#00A79D] data-[state=active]:shadow-sm rounded-none border-r border-slate-200/60 last:border-r-0"
                      >
                        <FileText className="h-4 w-4" />
                        Versions
                      </TabsTrigger>
                      <TabsTrigger 
                        value="changeRequests" 
                        className="flex items-center gap-2 data-[state=active]:bg-white dark:data-[state=active]:bg-slate-700 data-[state=active]:text-[#00A79D] data-[state=active]:shadow-sm rounded-none border-r border-slate-200/60 last:border-r-0"
                      >
                        <Activity className="h-4 w-4" />
                        Change Requests
                      </TabsTrigger>
                      <TabsTrigger 
                        value="auditTrail" 
                        className="flex items-center gap-2 data-[state=active]:bg-white dark:data-[state=active]:bg-slate-700 data-[state=active]:text-[#00A79D] data-[state=active]:shadow-sm rounded-none border-r border-slate-200/60 last:border-r-0"
                      >
                        <Clock className="h-4 w-4" />
                        Audit Trail
                      </TabsTrigger>
                    </TabsList>
                  </div>
                  
                  <div className="p-6">
                    <TabsContent value="overview" className="space-y-4 mt-0">
                      <DocumentOverview document={document} loading={loading} />
                    </TabsContent>
                    
                    <TabsContent value="versions" className="space-y-4 mt-0">
                      <DocumentVersions 
                        versions={versions} 
                        loading={loading} 
                        documentId={documentId} 
                      />
                    </TabsContent>
                    
                    <TabsContent value="changeRequests" className="space-y-4 mt-0">
                      <DocumentChangeRequests 
                        changeRequests={changeRequests} 
                        loading={loading} 
                        highlightId={crParam || undefined}
                        onSuccess={handleSuccess}
                      />
                    </TabsContent>
                    
                    <TabsContent value="auditTrail" className="space-y-4 mt-0">
                      <div className="text-center py-16">
                        <div className="w-16 h-16 mx-auto bg-gradient-to-br from-[#EF8201]/10 to-[#EF8201]/5 dark:from-[#EF8201]/20 dark:to-[#EF8201]/10 rounded-full flex items-center justify-center mb-4">
                          <div className="text-[#EF8201] text-2xl">📊</div>
                        </div>
                        <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
                          Audit Trail Coming Soon
                        </h3>
                        <p className="text-slate-600 dark:text-slate-400 text-sm max-w-md mx-auto">
                          Track all changes and activities related to this document with detailed audit logs.
                        </p>
                      </div>
                    </TabsContent>
                  </div>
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
            <Card className="border border-slate-200/60 shadow-sm bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-xl overflow-hidden">
              <CardHeader className="pb-4 bg-gradient-to-r from-slate-50 to-white dark:from-slate-800 dark:to-slate-700 border-b border-slate-200/60">
                <CardTitle className="text-lg font-semibold text-slate-900 dark:text-white">Quick Stats</CardTitle>
              </CardHeader>
              <CardContent className="pt-6 space-y-4">
                <div className="flex items-center justify-between py-2">
                  <span className="text-sm text-slate-600 dark:text-slate-400">Versions</span>
                  <Badge variant="secondary" className="bg-[#00A79D]/10 text-[#00A79D] border-[#00A79D]/20 font-medium">
                    {versions?.length || 0}
                  </Badge>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-sm text-slate-600 dark:text-slate-400">Change Requests</span>
                  <Badge variant="secondary" className="bg-[#EF8201]/10 text-[#EF8201] border-[#EF8201]/20 font-medium">
                    {changeRequests?.length || 0}
                  </Badge>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-sm text-slate-600 dark:text-slate-400">Type</span>
                  <Badge variant="outline" className="border-slate-200 text-slate-700 dark:border-slate-600 dark:text-slate-300 font-medium">
                    {document.type || 'N/A'}
                  </Badge>
                </div>
              </CardContent>
            </Card>

            {/* Document Info */}
            <Card className="border border-slate-200/60 shadow-sm bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-xl overflow-hidden">
              <CardHeader className="pb-4 bg-gradient-to-r from-slate-50 to-white dark:from-slate-800 dark:to-slate-700 border-b border-slate-200/60">
                <CardTitle className="text-lg font-semibold text-slate-900 dark:text-white">Document Info</CardTitle>
              </CardHeader>
              <CardContent className="pt-6 space-y-6">
                <div>
                  <label className="text-xs text-slate-500 dark:text-slate-500 uppercase tracking-wide font-medium">Description</label>
                  <p className="text-sm text-slate-700 dark:text-slate-300 mt-1 leading-relaxed">
                    {document.description || 'No description provided'}
                  </p>
                </div>
                <div>
                  <label className="text-xs text-slate-500 dark:text-slate-500 uppercase tracking-wide font-medium">Current Version</label>
                  <p className="text-sm text-slate-700 dark:text-slate-300 mt-1 font-mono">
                    {document.currentVersion?.version || 'N/A'}
                  </p>
                </div>
                <div>
                  <label className="text-xs text-slate-500 dark:text-slate-500 uppercase tracking-wide font-medium">File Size</label>
                  <p className="text-sm text-slate-700 dark:text-slate-300 mt-1">
                    {document.currentVersion?.fileUrl ? (
                      <span className="text-[#00A79D] font-medium">Available</span>
                    ) : (
                      <span className="text-slate-500">No file</span>
                    )}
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