'use client';
import React from "react";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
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

  if (loading) return <div className="p-8 text-center">Loading document...</div>;
  if (error) return <div className="p-8 text-center text-red-500">{error}</div>;
  if (!document) return <div className="p-8 text-center">Document not found.</div>;

  return (
    <div className="max-w-5xl mx-auto py-8 px-4">
      {/* Header */}
      <DocumentHeader document={document} loading={loading} onSuccess={handleSuccess} />

      {/* Tabs */}
      <Tabs value={tab} onValueChange={setTab} className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="versions">Versions</TabsTrigger>
          <TabsTrigger value="changeRequests">Change Requests</TabsTrigger>
          <TabsTrigger value="auditTrail">Audit Trail</TabsTrigger>
        </TabsList>
        
        <TabsContent value="overview">
          <DocumentOverview document={document} loading={loading} />
        </TabsContent>
        
        <TabsContent value="versions">
          <DocumentVersions 
            versions={versions} 
            loading={loading} 
            documentId={documentId} 
          />
        </TabsContent>
        
        <TabsContent value="changeRequests">
          <DocumentChangeRequests 
            changeRequests={changeRequests} 
            loading={loading} 
            highlightId={crParam || undefined}
            onSuccess={handleSuccess}
          />
        </TabsContent>
        
        <TabsContent value="auditTrail">
          <div className="text-gray-400 italic">Audit trail coming soon.</div>
        </TabsContent>
      </Tabs>

      {/* Document Actions */}
      <DocumentActions 
        document={document}
        documentId={documentId}
        token={token}
        onSuccess={handleSuccess}
        changeRequests={changeRequests}
      />
    </div>
  );
} 