'use client';
import React from "react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Send, Archive, Trash2, RefreshCw } from "lucide-react";
import { Document } from "@/store/documentsStore";
import { useAuth } from "@/context/auth-context";
import { toast } from "react-toastify";
import { useRouter } from "next/navigation";

interface DocumentHeaderProps {
  document: Document | null;
  loading: boolean;
  onSuccess?: () => void;
}

export function DocumentHeader({ document, loading, onSuccess }: DocumentHeaderProps) {
  const { token, user } = useAuth();
  const router = useRouter();
  
  const badgeVariant = (status: string) => {
    switch (status) {
      case "APPROVED":
        return "secondary"; // Green for approved
      case "PUBLISHED":
        return "default"; // Purple for published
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

  const handleResubmit = async () => {
    if (!document) return;
    try {
      // For AUDIT_REPORT documents that are in REJECTED status, resubmit means setting status back to DRAFT
      // This is for backward compatibility with any existing rejected documents
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "https://dualdauth.onrender.com"}/api/documents/${document.id}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'DRAFT' }),
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || 'Failed to resubmit document');
      }

      const result = await res.json();
      toast.success('Document resubmitted successfully! You can now submit it for approval again.');
      onSuccess?.();
    } catch (error: any) {
      toast.error(error.message || 'Failed to resubmit document');
    }
  };

  const handleArchive = async () => {
    if (!document) return;
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "https://dualdauth.onrender.com"}/api/documents/${document.id}/archive`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || 'Failed to archive document');
      }

      const result = await res.json();
      toast.success('Document archived successfully!');
      onSuccess?.();
    } catch (error: any) {
      toast.error(error.message || 'Failed to archive document');
    }
  };

  const handleDelete = async () => {
    if (!document) return;
    if (!confirm('Are you sure you want to permanently delete this document? This action cannot be undone.')) {
      return;
    }
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "https://dualdauth.onrender.com"}/api/documents/${document.id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || 'Failed to delete document');
      }

      toast.success('Document deleted successfully!');
      router.push('/documents');
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete document');
    }
  };

  const handleDeleteAndRegenerate = async () => {
    if (!document) return;
    
    const confirmMessage = document.type === 'AUDIT_REPORT' 
      ? 'This will delete the current audit report and redirect you to regenerate a new one. Are you sure?'
      : 'Are you sure you want to permanently delete this document? This action cannot be undone.';
    
    if (!confirm(confirmMessage)) {
      return;
    }

    try {
      // Store audit ID before deletion for redirect
      const auditId = document.auditId;
      
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "https://dualdauth.onrender.com"}/api/documents/${document.id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || 'Failed to delete document');
      }

      if (document.type === 'AUDIT_REPORT' && auditId) {
        toast.success('Audit report deleted! Redirecting to regenerate a new report...');
        // Redirect to the audit page to regenerate the report
        router.push(`/audits/${auditId}`);
      } else {
        toast.success('Document deleted successfully!');
        router.push('/documents');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete document');
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-8 w-48 rounded" />
        </div>
        <div className="flex items-center gap-4">
          <Skeleton className="h-6 w-32 rounded" />
        </div>
      </div>
    );
  }

  if (!document) {
    return null;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
        <div className="flex items-center gap-4">
          <h1 className="text-2xl font-bold flex items-center gap-2">
            {document.title}
            {document.status && (
              <Badge variant={badgeVariant(document.status)}>
                {document.status.replace(/_/g, " ")}
              </Badge>
            )}
          </h1>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-500 dark:text-gray-400">
            Owner: {document.owner?.firstName} {document.owner?.lastName}
          </span>
        </div>
      </div>

      {/* Rejection Notification Banner - Show for DRAFT documents that were previously rejected */}
      {document.status === "DRAFT" && document.type === "AUDIT_REPORT" && user?.id === document?.ownerId && (
        <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 mb-6">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-orange-600 mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <h3 className="text-sm font-medium text-orange-800">
                Document Ready for Resubmission
              </h3>
              <p className="text-sm text-orange-700 mt-1">
                This audit report was previously rejected by MR and has been returned to DRAFT status. You can make the suggested changes and submit it for approval again.
              </p>
              <div className="flex flex-wrap gap-2 mt-3">
                <Button
                  size="sm"
                  onClick={() => {
                    // The document is already in DRAFT status, so user can just submit for approval
                    toast.info('Document is ready for submission. Use the "Submit for Approval" button below.');
                  }}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  <Send className="h-4 w-4 mr-1" />
                  Submit for Approval
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleDeleteAndRegenerate}
                  className="border-orange-300 text-orange-700 hover:bg-orange-50"
                >
                  <RefreshCw className="h-4 w-4 mr-1" />
                  Delete & Regenerate Report
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleArchive}
                  className="border-gray-300 text-gray-700 hover:bg-gray-50"
                >
                  <Archive className="h-4 w-4 mr-1" />
                  Archive Document
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleDelete}
                  className="border-red-300 text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4 mr-1" />
                  Delete Permanently
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Legacy Rejection Banner - Keep for backward compatibility */}
      {document.status === "REJECTED" && user?.id === document?.ownerId && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-red-600 mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <h3 className="text-sm font-medium text-red-800">
                Document Rejected
              </h3>
              <p className="text-sm text-red-700 mt-1">
                This document has been rejected by the MR. You can resubmit it for approval, archive it, or delete it permanently.
              </p>
              <div className="flex flex-wrap gap-2 mt-3">
                <Button
                  size="sm"
                  onClick={handleResubmit}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  <Send className="h-4 w-4 mr-1" />
                  Resubmit for Approval
                </Button>
                {document.type === 'AUDIT_REPORT' && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleDeleteAndRegenerate}
                    className="border-orange-300 text-orange-700 hover:bg-orange-50"
                  >
                    <RefreshCw className="h-4 w-4 mr-1" />
                    Delete & Regenerate Report
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleArchive}
                  className="border-gray-300 text-gray-700 hover:bg-gray-50"
                >
                  <Archive className="h-4 w-4 mr-1" />
                  Archive Document
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleDelete}
                  className="border-red-300 text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4 mr-1" />
                  Delete Permanently
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
} 