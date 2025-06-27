'use client';
import React from "react";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "react-toastify";
import { SecurePdfViewerModal } from "../_components/SecurePdfViewerModal";
import { useDocumentDetails } from "./useDocumentDetails";
import { useAuth } from "@/context/auth-context";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { approveDocument, rejectDocument } from "@/api/document";

export default function DocumentDetailsPage({ params }: { params: any }) {
  const { token, user } = useAuth();
  const actualParams = typeof (params as any).then === "function" ? React.use(params) : params;
  const { documentId } = actualParams;
  const router = useRouter();
  const { document, versions, changeRequests, loading, error } = useDocumentDetails(documentId, token);
  const [tab, setTab] = useState("overview");
  const [showPdf, setShowPdf] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [reason, setReason] = useState("");
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [pdfModalDocId, setPdfModalDocId] = useState<string | null>(null);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewSuccess, setReviewSuccess] = useState<string | null>(null);

  const isPrincipal = Array.isArray(user?.roles)
    ? user.roles.some(
        (role) =>
          (typeof role === "string" && role.toUpperCase() === "PRINCIPAL") ||
          (typeof role === "object" && role.name && role.name.toUpperCase() === "PRINCIPAL")
      )
    : false;
  const canReview = isPrincipal && document?.status === "UNDER_REVIEW";

  const handleAction = async (action: "approve" | "reject") => {
    setActionLoading(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"}/documents/${documentId}/${action === "approve" ? "approve" : "reject"}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ comment: reason }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || `Failed to ${action} document`);
      }
      toast.success(`Document ${action === "approve" ? "approved" : "rejected"} successfully!`);
      router.push("/documents");
    } catch (err: any) {
      toast.error(err.message || `Failed to ${action} document`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleReviewAction = async (action: "approve" | "reject") => {
    setReviewLoading(true);
    setReviewError(null);
    setReviewSuccess(null);
    try {
      const updatedDocument = action === "approve" 
        ? await approveDocument(document.id, reviewComment, token)
        : await rejectDocument(document.id, reviewComment, token);
      
      setReviewSuccess(`Document ${action === "approve" ? "approved" : "rejected"} successfully!`);
      // Refresh the document data
      window.location.reload();
    } catch (err: any) {
      setReviewError(err.message || `Failed to ${action} document`);
    } finally {
      setReviewLoading(false);
    }
  };

  const badgeVariant = (status: string) => {
    switch (status) {
      case "APPROVED":
        return "secondary";
      case "UNDER_REVIEW":
        return "outline";
      case "REJECTED":
        return "destructive";
      case "OBSOLETE":
        return "default";
      default:
        return "default";
    }
  };

  if (loading) return <div className="p-8 text-center">Loading document...</div>;
  if (error) return <div className="p-8 text-center text-red-500">{error}</div>;
  if (!document) return <div className="p-8 text-center">Document not found.</div>;

  return (
    <div className="max-w-5xl mx-auto py-8 px-4">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
        <div className="flex items-center gap-4">
          {loading ? (
            <Skeleton className="h-8 w-48 rounded" />
          ) : (
            <h1 className="text-2xl font-bold flex items-center gap-2">
              {document?.title}
              {document?.status && (
                <Badge variant={badgeVariant(document.status)}>
                  {document.status.replace(/_/g, " ")}
                </Badge>
              )}
            </h1>
          )}
        </div>
        <div className="flex items-center gap-4">
          {loading ? (
            <Skeleton className="h-6 w-32 rounded" />
          ) : (
            <span className="text-sm text-gray-500 dark:text-gray-400">
              Owner: {document?.owner?.firstName} {document?.owner?.lastName}
            </span>
          )}
          {/* TODO: Action buttons (role-based) */}
        </div>
      </div>
      {/* Tabs */}
      <Tabs value={tab} onValueChange={setTab} className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="versions">Versions</TabsTrigger>
          <TabsTrigger value="changeRequests">Change Requests</TabsTrigger>
          <TabsTrigger value="auditTrail">Audit Trail</TabsTrigger>
        </TabsList>
        <TabsContent value="overview">
          {/* Overview Section */}
          {loading ? (
            <Skeleton className="h-40 w-full rounded" />
          ) : error ? (
            <div className="text-red-500">{error}</div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-col md:flex-row gap-4 md:gap-8">
                <div className="flex-1 space-y-2">
                  <div className="text-lg font-semibold">Description</div>
                  <div className="text-gray-700 dark:text-gray-300 min-h-[40px]">
                    {document?.description || <span className="italic text-gray-400">No description</span>}
                  </div>
                  <div className="text-sm text-gray-500 dark:text-gray-400">
                    Type: {document?.type}
                  </div>
                  <div className="text-sm text-gray-500 dark:text-gray-400">
                    Last updated: {document?.updatedAt && new Date(document.updatedAt).toLocaleString()}
                  </div>
                </div>
                <div className="flex-1">
                  <div className="text-lg font-semibold mb-2">Current Version</div>
                  <div className="rounded border bg-white dark:bg-gray-900 p-4 min-h-[120px] flex items-center justify-center">
                    {document?.currentVersion?.id ? (
                      <button
                        className="text-blue-600 hover:underline font-medium"
                        onClick={() => {
                          console.log('Opening PDF modal with document id:', document.id, 'currentVersion id:', document.currentVersion.id);
                          setPdfModalDocId(document.id);
                          setShowPdfModal(true);
                        }}
                      >
                        View Document
                      </button>
                    ) : (
                      <span className="italic text-gray-400">No file</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </TabsContent>
        <TabsContent value="versions">
          {/* Version History Section */}
          {loading ? (
            <Skeleton className="h-32 w-full rounded" />
          ) : versions && versions.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm border rounded">
                <thead>
                  <tr className="bg-gray-100 dark:bg-gray-800">
                    <th className="px-4 py-2 text-left">Version</th>
                    <th className="px-4 py-2 text-left">Created At</th>
                    <th className="px-4 py-2 text-left">Created By</th>
                    <th className="px-4 py-2 text-left">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {versions.map((v) => (
                    <tr key={v.id} className="border-b">
                      <td className="px-4 py-2">{v.version}</td>
                      <td className="px-4 py-2">{v.createdAt ? new Date(v.createdAt).toLocaleString() : '-'}</td>
                      <td className="px-4 py-2">{v.createdById || '-'}</td>
                      <td className="px-4 py-2">
                        {v.id ? (
                          <button
                            className="text-blue-600 hover:underline font-medium"
                            onClick={() => {
                              if (v.id) {
                                console.log('Opening PDF modal with document id:', document.id, 'version id:', v.id);
                                setPdfModalDocId(document.id);
                                setShowPdfModal(true);
                              } else {
                                alert('No file available for this version.');
                              }
                            }}
                          >
                            View
                          </button>
                        ) : (
                          <span className="italic text-gray-400">No file</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-gray-400 italic">No versions found for this document.</div>
          )}
        </TabsContent>
        <TabsContent value="changeRequests">
          {/* Change Requests Section */}
          {loading ? (
            <Skeleton className="h-32 w-full rounded" />
          ) : changeRequests && changeRequests.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm border rounded">
                <thead>
                  <tr className="bg-gray-100 dark:bg-gray-800">
                    <th className="px-4 py-2 text-left">Clause</th>
                    <th className="px-4 py-2 text-left">Current</th>
                    <th className="px-4 py-2 text-left">Proposed Change</th>
                    <th className="px-4 py-2 text-left">Justification</th>
                    <th className="px-4 py-2 text-left">Status</th>
                    <th className="px-4 py-2 text-left">Requested By</th>
                  </tr>
                </thead>
                <tbody>
                  {changeRequests.map((cr) => (
                    <tr key={cr.id} className="border-b">
                      <td className="px-4 py-2">{cr.clauseNumber || '-'}</td>
                      <td className="px-4 py-2">{cr.currentClause || '-'}</td>
                      <td className="px-4 py-2">{cr.proposedChange || '-'}</td>
                      <td className="px-4 py-2">{cr.justification || '-'}</td>
                      <td className="px-4 py-2">{cr.status || '-'}</td>
                      <td className="px-4 py-2">{cr.requestedBy?.firstName} {cr.requestedBy?.lastName}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-gray-400 italic">No change requests found for this document.</div>
          )}
        </TabsContent>
        <TabsContent value="auditTrail">
          {/* Audit Trail Section */}
          <div className="text-gray-400 italic">Audit trail coming soon.</div>
        </TabsContent>
      </Tabs>

      {/* Principal Review Panel */}
      {canReview && (
        <div className="mt-8 p-6 bg-gray-50 dark:bg-gray-800 rounded-lg shadow space-y-4">
          <h2 className="text-lg font-semibold mb-2">Review Document</h2>
          <Textarea
            value={reviewComment}
            onChange={e => setReviewComment(e.target.value)}
            placeholder="Add a comment or reason (required)"
            rows={3}
            className="w-full p-2 border rounded focus:outline-none focus:ring focus:border-blue-400 bg-white dark:bg-gray-900"
            required
          />
          {reviewError && <div className="text-red-500 text-sm">{reviewError}</div>}
          {reviewSuccess && <div className="text-green-600 text-sm">{reviewSuccess}</div>}
          <div className="flex gap-3">
            <Button
              variant="destructive"
              disabled={reviewLoading || !reviewComment.trim()}
              onClick={() => handleReviewAction("reject")}
            >
              {reviewLoading ? "Processing..." : "Decline"}
            </Button>
            <Button
              variant="default"
              disabled={reviewLoading || !reviewComment.trim()}
              onClick={() => handleReviewAction("approve")}
            >
              {reviewLoading ? "Processing..." : "Approve"}
            </Button>
          </div>
        </div>
      )}
      {!canReview && (
        <div className="mt-8 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg text-gray-600 dark:text-gray-300">
          {document.status === "UNDER_REVIEW"
            ? "This document is pending review by the Principal."
            : document.status === "APPROVED"
            ? "This document has been approved and will be published soon."
            : document.status === "REJECTED"
            ? "This document was rejected."
            : null}
        </div>
      )}
      {/* Secure PDF Viewer Modal for current version or selected version */}
      <SecurePdfViewerModal
        open={showPdfModal}
        onClose={() => setShowPdfModal(false)}
        documentId={pdfModalDocId}
        token={token}
        documentTitle={document?.title}
      />
    </div>
  );
} 