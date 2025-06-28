'use client';
import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FileText } from "lucide-react";
import { toast } from "react-toastify";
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

export function DocumentActions({ document, documentId, token, onSuccess, changeRequests }: DocumentActionsProps) {
  const { user } = useAuth();
  const [reviewComment, setReviewComment] = useState("");
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewSuccess, setReviewSuccess] = useState<string | null>(null);
  
  // Change request form state
  const [showChangeRequestForm, setShowChangeRequestForm] = useState(false);
  const [changeRequestForm, setChangeRequestForm] = useState({
    clauseNumber: '',
    currentClause: '',
    proposedChange: '',
    justification: ''
  });
  const [submittingChangeRequest, setSubmittingChangeRequest] = useState(false);

  const isPrincipal = Array.isArray(user?.roles)
    ? user.roles.some(
        (role: any) =>
          (typeof role === "string" && role.toUpperCase() === "PRINCIPAL") ||
          (typeof role === "object" && role.name && role.name.toUpperCase() === "PRINCIPAL")
      )
    : false;
  const isMR = Array.isArray(user?.roles)
    ? user.roles.some(
        (role: any) =>
          (typeof role === "string" && role.toUpperCase() === "MR") ||
          (typeof role === "object" && role.name && role.name.toUpperCase() === "MR")
      )
    : false;
  const canReview = isPrincipal && document?.status === "UNDER_REVIEW";
  const canPublish = isMR && document?.status === "APPROVED" && document?.ownerId === user?.id;
  const canRequestChanges = document?.status === "PUBLISHED" && user?.id !== document?.ownerId;

  // Check if there are approved change requests that need MR attention
  const approvedChangeRequests = changeRequests?.filter(cr => cr.status === 'APPROVED') || [];
  const hasApprovedChangeRequests = isMR && approvedChangeRequests.length > 0;

  const handleReviewAction = async (action: "approve" | "reject") => {
    setReviewLoading(true);
    setReviewError(null);
    setReviewSuccess(null);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "https://auth-mfby.onrender.com"}/api/documents/${documentId}/${action}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ comment: reviewComment }),
      });
      
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || `Failed to ${action} document`);
      }
      
      setReviewSuccess(`Document ${action === "approve" ? "approved" : "rejected"} successfully!`);
      onSuccess();
    } catch (err: any) {
      setReviewError(err.message || `Failed to ${action} document`);
    } finally {
      setReviewLoading(false);
    }
  };

  const handlePublish = async () => {
    setReviewLoading(true);
    setReviewError(null);
    setReviewSuccess(null);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "https://auth-mfby.onrender.com"}/api/documents/${documentId}/publish`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to publish document');
      }
      setReviewSuccess('Document published successfully! All users have been notified.');
      onSuccess();
    } catch (err: any) {
      setReviewError(err.message || 'Failed to publish document');
    } finally {
      setReviewLoading(false);
    }
  };

  const handleChangeRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!changeRequestForm.clauseNumber.trim() || !changeRequestForm.currentClause.trim() || 
        !changeRequestForm.proposedChange.trim() || !changeRequestForm.justification.trim()) {
      toast.error('Please fill in all required fields');
      return;
    }

    setSubmittingChangeRequest(true);
    try {
      const res = await fetch(`https://auth-mfby.onrender.com/api/documents/${documentId}/change-request`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify(changeRequestForm),
      });

      if (!res.ok) {
        const error = await res.json().catch(() => ({}));
        throw new Error(error.message || 'Failed to submit change request');
      }

      toast.success('Change request submitted successfully! Your HOD will be notified for approval.');
      setShowChangeRequestForm(false);
      setChangeRequestForm({
        clauseNumber: '',
        currentClause: '',
        proposedChange: '',
        justification: ''
      });
      onSuccess();
    } catch (err: any) {
      toast.error(err.message || 'Failed to submit change request');
    } finally {
      setSubmittingChangeRequest(false);
    }
  };

  if (!canReview && !canPublish && !canRequestChanges) {
    return (
      <div className="mt-8 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg text-gray-600 dark:text-gray-300">
        {document?.status === "UNDER_REVIEW"
          ? "This document is pending review by the Principal."
          : document?.status === "APPROVED"
          ? "This document has been approved and is ready for publishing."
          : document?.status === "REJECTED"
          ? "This document was rejected."
          : document?.status === "PUBLISHED"
          ? "This document has been published and is available to all users."
          : null}
      </div>
    );
  }

  return (
    <div className="mt-8 space-y-6">
      {/* MR Notification for Approved Change Requests */}
      {hasApprovedChangeRequests && (
        <Card className="border-purple-200 dark:border-purple-800 bg-purple-50 dark:bg-purple-900/20">
          <CardHeader>
            <CardTitle className="text-purple-800 dark:text-purple-200 flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Action Required: Approved Change Requests
            </CardTitle>
            <CardDescription className="text-purple-700 dark:text-purple-300">
              You have {approvedChangeRequests.length} approved change request{approvedChangeRequests.length > 1 ? 's' : ''} that need{approvedChangeRequests.length === 1 ? 's' : ''} to be implemented. 
              Please upload the updated document with the approved changes.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {approvedChangeRequests.map((cr) => (
                <div key={cr.id} className="flex items-center justify-between p-3 bg-white dark:bg-gray-800 rounded-lg border">
                  <div>
                    <span className="font-medium">Clause {cr.clauseNumber}</span>
                    <span className="text-sm text-gray-600 dark:text-gray-400 ml-2">- Approved and ready for implementation</span>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => {
                      // Navigate to change requests tab
                      window.location.href = `/documents/${documentId}?tab=changeRequests&cr=${cr.id}`;
                    }}
                    className="bg-purple-600 hover:bg-purple-700 text-white"
                  >
                    Apply Changes
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Principal Review Panel */}
      {canReview && (
        <Card>
          <CardHeader>
            <CardTitle>Review Document</CardTitle>
            <CardDescription>
              Review and approve or reject this document submission
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Textarea
              value={reviewComment}
              onChange={e => setReviewComment(e.target.value)}
              placeholder="Add a comment or reason (required)"
              rows={3}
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
          </CardContent>
        </Card>
      )}

      {/* MR Publish Panel */}
      {canPublish && (
        <Card className="border-green-200 dark:border-green-800">
          <CardHeader>
            <CardTitle className="text-green-800 dark:text-green-200">Publish Document</CardTitle>
            <CardDescription className="text-green-700 dark:text-green-300">
              Your document has been approved by the Principal. You can now publish it to make it available to all users in the system.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {reviewError && <div className="text-red-500 text-sm">{reviewError}</div>}
            {reviewSuccess && <div className="text-green-600 text-sm">{reviewSuccess}</div>}
            <Button
              variant="default"
              disabled={reviewLoading}
              onClick={handlePublish}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              {reviewLoading ? "Publishing..." : "Publish Document"}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Change Request Section for Published Documents */}
      {canRequestChanges && (
        <Card>
          {!showChangeRequestForm ? (
            <>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Request Changes
                </CardTitle>
                <CardDescription>
                  Submit a change request for this document. Your request will be reviewed by your HOD and system administrators.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  onClick={() => setShowChangeRequestForm(true)}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  Submit Change Request
                </Button>
              </CardContent>
            </>
          ) : (
            <>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Submit Change Request
                </CardTitle>
                <CardDescription>
                  Fill in the details below to request changes to this document.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleChangeRequestSubmit} className="space-y-6">
                  <div>
                    <Label htmlFor="clauseNumber">
                      Clause Number <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="clauseNumber"
                      placeholder="e.g., 1.3, 2.1, 3.4.2"
                      value={changeRequestForm.clauseNumber}
                      onChange={(e) => setChangeRequestForm(prev => ({ ...prev, clauseNumber: e.target.value }))}
                      required
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Enter the specific clause number you want to change
                    </p>
                  </div>

                  <div>
                    <Label htmlFor="currentClause">
                      Current Clause Text <span className="text-red-500">*</span>
                    </Label>
                    <Textarea
                      id="currentClause"
                      placeholder="Copy the current text of the clause as it appears in the document..."
                      value={changeRequestForm.currentClause}
                      onChange={(e) => setChangeRequestForm(prev => ({ ...prev, currentClause: e.target.value }))}
                      rows={4}
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="proposedChange">
                      Proposed Change <span className="text-red-500">*</span>
                    </Label>
                    <Textarea
                      id="proposedChange"
                      placeholder="Enter the new text you propose for this clause..."
                      value={changeRequestForm.proposedChange}
                      onChange={(e) => setChangeRequestForm(prev => ({ ...prev, proposedChange: e.target.value }))}
                      rows={4}
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="justification">
                      Justification for Change <span className="text-red-500">*</span>
                    </Label>
                    <Textarea
                      id="justification"
                      placeholder="Explain why this change is necessary and what benefits it will provide..."
                      value={changeRequestForm.justification}
                      onChange={(e) => setChangeRequestForm(prev => ({ ...prev, justification: e.target.value }))}
                      rows={4}
                      required
                    />
                  </div>

                  <div className="flex gap-4 pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setShowChangeRequestForm(false)}
                      disabled={submittingChangeRequest}
                      className="flex-1"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={submittingChangeRequest}
                      className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      {submittingChangeRequest ? 'Submitting...' : 'Submit Change Request'}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </>
          )}
        </Card>
      )}
    </div>
  );
} 