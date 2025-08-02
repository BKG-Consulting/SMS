'use client';
import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { FileText, AlertTriangle, CheckCircle, Clock, User } from "lucide-react";
import { toast } from "sonner";
import { Document } from "@/store/documentsStore";
import { useAuth } from "@/context/auth-context";

interface DocumentActionsProps {
  document: Document | null;
  documentId: string;
  token: string;
  onSuccess: () => void;
  changeRequests?: Array<{
    id: string;
    status: string;
    clauseNumber: string;
  }> | null;
}

export function DocumentActions({ document, documentId, token, onSuccess }: DocumentActionsProps) {
  const { user } = useAuth();
  const [reviewComment, setReviewComment] = useState("");
  const [reviewLoading, setReviewLoading] = useState(false);
  const [showReviewDialog, setShowReviewDialog] = useState(false);
  const [reviewAction, setReviewAction] = useState<"approve" | "reject" | null>(null);
  
  // Helper: is this an audit report?
  const isAuditReport = document?.type === 'AUDIT_REPORT';
  // Helper: is the current user the owner/team leader?
  const isOwner = user?.id && document?.ownerId && user.id === document.ownerId;
  // Helper: check if user is a Team Leader (for audit reports)
  const isTeamLeader = Array.isArray(user?.roles)
    ? user.roles.some(
        (role: any) => {
          const roleName = typeof role === "string" ? role : role.name;
          return roleName && (
            roleName.toUpperCase() === "TEAM_LEADER" ||
            (roleName.toUpperCase() === "AUDITOR" && isOwner && isAuditReport)
          );
        }
      )
    : false;
  
  // Helper: can commit for approval (Team Leader for DRAFT audit reports)
  const canCommitForApproval = isAuditReport && isTeamLeader && isOwner && document?.status === 'DRAFT';

  // Handler for commit for approval
  const [commitLoading, setCommitLoading] = useState(false);
  const handleCommitForApproval = async () => {
    setCommitLoading(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "https://dualdauth.onrender.com"}/api/documents/${documentId}/submit-for-approval`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to submit document for approval');
      }
      toast.success('Document submitted for approval! MR will be notified.');
      onSuccess();
    } catch (err: any) {
      toast.error(err.message || 'Failed to submit document for approval');
    } finally {
      setCommitLoading(false);
    }
  };

  const isMR = Array.isArray(user?.roles)
    ? user.roles.some(
        (role: any) =>
          (typeof role === "string" && role.toUpperCase() === "MR") ||
          (typeof role === "object" && role.name && role.name.toUpperCase() === "MR")
      )
    : false;
  
  // MR can review (approve/reject) AUDIT_REPORT documents that are UNDER_REVIEW
  const canReview = isMR && isAuditReport && document?.status === "UNDER_REVIEW";
  // For AUDIT_REPORT documents, MR approval automatically publishes them, so no separate publish action needed
  // For other documents, MR can publish directly from DRAFT status
  const canPublish = isMR && !isAuditReport && (document?.status === "DRAFT" || document?.status === "APPROVED");

  const handleReviewAction = async (action: "approve" | "reject") => {
    setReviewAction(action);
    setShowReviewDialog(true);
  };

  const handleReviewSubmit = async () => {
    if (!reviewAction) return;
    
    setReviewLoading(true);
    try {
      const endpoint = reviewAction === "approve" ? "approve" : "reject";
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "https://dualdauth.onrender.com"}/api/documents/${documentId}/${endpoint}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ comment: reviewComment }),
      });
      
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || `Failed to ${reviewAction} document`);
      }
      
      const actionText = reviewAction === "approve" ? "approved" : "rejected";
      toast.success(`Document ${actionText} successfully!`);
      setShowReviewDialog(false);
      setReviewComment("");
      setReviewAction(null);
      onSuccess();
    } catch (err: any) {
      toast.error(err.message || `Failed to ${reviewAction} document`);
    } finally {
      setReviewLoading(false);
    }
  };

  const handlePublish = async () => {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "https://dualdauth.onrender.com"}/api/documents/${documentId}/publish`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to publish document');
      }
      
      toast.success('Document published successfully!');
      onSuccess();
    } catch (err: any) {
      toast.error(err.message || 'Failed to publish document');
    }
  };

  // If no actions are available, show a message
  if (!canCommitForApproval && !canReview && !canPublish) {
    return (
      <div className="text-center py-8">
        <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
        <p className="text-gray-500 dark:text-gray-400 text-sm">
          No workflow actions available for this document.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Submit for Approval */}
      {canCommitForApproval && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-blue-600" />
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Submit for Approval
            </span>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Submit this document to MR for review and approval.
          </p>
          <Button
            onClick={handleCommitForApproval}
            disabled={commitLoading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white"
          >
            {commitLoading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Submitting...
              </>
            ) : (
              <>
                <FileText className="mr-2 h-4 w-4" />
                Submit for Approval
              </>
            )}
          </Button>
        </div>
      )}

      {/* Review Actions (MR) */}
      {canReview && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Review Document
            </span>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Approve or reject this document for publication.
          </p>
          <div className="flex gap-2">
            <Button
              onClick={() => handleReviewAction("approve")}
              className="flex-1 bg-green-600 hover:bg-green-700 text-white"
            >
              <CheckCircle className="mr-2 h-4 w-4" />
              Approve
            </Button>
            <Button
              onClick={() => handleReviewAction("reject")}
              variant="destructive"
              className="flex-1"
            >
              <AlertTriangle className="mr-2 h-4 w-4" />
              Reject
            </Button>
          </div>
        </div>
      )}

      {/* Publish Action */}
      {canPublish && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Publish Document
            </span>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Make this document available to all users. {document?.status === "DRAFT" && "This will publish the document directly from draft status."}
          </p>
          <Button
            onClick={handlePublish}
            className="w-full bg-green-600 hover:bg-green-700 text-white"
          >
            <CheckCircle className="mr-2 h-4 w-4" />
            Publish
          </Button>
        </div>
      )}

      {/* Review Dialog */}
      <Dialog open={showReviewDialog} onOpenChange={setShowReviewDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {reviewAction === "approve" ? "Approve Document" : "Reject Document"}
            </DialogTitle>
            <DialogDescription>
              {reviewAction === "approve" 
                ? "Approve this document for publication. It will be made available to all users."
                : "Reject this document. It will be returned to draft status for revision."
              }
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Comment (Optional)</label>
              <Textarea
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder={`Add a comment for ${reviewAction === "approve" ? "approval" : "rejection"}...`}
                rows={3}
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowReviewDialog(false);
                setReviewComment("");
                setReviewAction(null);
              }}
              disabled={reviewLoading}
            >
              Cancel
            </Button>
            <Button
              onClick={handleReviewSubmit}
              disabled={reviewLoading}
              className={reviewAction === "approve" 
                ? "bg-green-600 hover:bg-green-700 text-white" 
                : "bg-red-600 hover:bg-red-700 text-white"
              }
            >
              {reviewLoading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Processing...
                </>
              ) : (
                <>
                  {reviewAction === "approve" ? (
                    <>
                      <CheckCircle className="mr-2 h-4 w-4" />
                      Approve
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="mr-2 h-4 w-4" />
                      Reject
                    </>
                  )}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
} 