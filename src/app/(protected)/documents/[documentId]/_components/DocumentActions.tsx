'use client';
import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { FileText, AlertTriangle, CheckCircle, User, Building, Calendar } from "lucide-react";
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
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [changeRequestForm, setChangeRequestForm] = useState({
    clauseNumber: '',
    currentClause: '',
    proposedChange: '',
    justification: ''
  });
  const [submittingChangeRequest, setSubmittingChangeRequest] = useState(false);

  // Helper: is this an audit report?
  const isAuditReport = document?.type === 'AUDIT_REPORT';
  // Helper: is the current user the owner/team leader?
  const isOwner = user?.id && document?.ownerId && user.id === document.ownerId;
  // Helper: check if user is a Team Leader (for audit reports)
  // For AUDIT_REPORT documents, the owner is typically the Team Leader
  // We'll check if they have AUDITOR role and are the owner, or if they have TEAM_LEADER role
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
  const [commitError, setCommitError] = useState<string | null>(null);
  const [commitSuccess, setCommitSuccess] = useState<string | null>(null);
  const handleCommitForApproval = async () => {
    setCommitLoading(true);
    setCommitError(null);
    setCommitSuccess(null);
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
      setCommitSuccess('Document submitted for approval! MR will be notified.');
      onSuccess();
    } catch (err: any) {
      setCommitError(err.message || 'Failed to submit document for approval');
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
  const canPublish = isMR && !isAuditReport && document?.status === "APPROVED";
  const canRequestChanges = document?.status === "PUBLISHED" && user?.id !== document?.ownerId;

  // Check if there are approved change requests that need MR attention
  const approvedChangeRequests = changeRequests?.filter(cr => cr.status === 'APPROVED') || [];
  const hasApprovedChangeRequests = isMR && approvedChangeRequests.length > 0;

  const handleReviewAction = async (action: "approve" | "reject") => {
    setReviewLoading(true);
    setReviewError(null);
    setReviewSuccess(null);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "https://dualdauth.onrender.com"}/api/documents/${documentId}/${action}`, {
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
      
      if (action === "approve" && isAuditReport) {
        setReviewSuccess(`Audit report approved and published successfully! All users have been notified.`);
      } else {
        setReviewSuccess(`Document ${action === "approve" ? "approved" : "rejected"} successfully!`);
      }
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
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "https://dualdauth.onrender.com"}/api/documents/${documentId}/publish`, {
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

    // Show confirmation dialog instead of submitting immediately
    setShowConfirmation(true);
  };

  const handleConfirmChangeRequest = async () => {
    setSubmittingChangeRequest(true);
    setShowConfirmation(false);
    
    try {
      const res = await fetch(`https://dualdauth.onrender.com/api/documents/${documentId}/change-request`, {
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

  const resetChangeRequestForm = () => {
    setChangeRequestForm({
      clauseNumber: '',
      currentClause: '',
      proposedChange: '',
      justification: ''
    });
    setShowChangeRequestForm(false);
    setShowConfirmation(false);
  };

  // Debug: log all relevant variables for commit for approval button
  console.log({
    isAuditReport,
    isTeamLeader,
    isOwner,
    status: document?.status,
    userId: user?.id,
    ownerId: document?.ownerId,
    roles: user?.roles,
    canCommitForApproval,
    roleCheckDetails: {
      hasAuditorRole: user?.roles?.some((role: any) => {
        const roleName = typeof role === "string" ? role : role.name;
        return roleName?.toUpperCase() === "AUDITOR";
      }),
      hasTeamLeaderRole: user?.roles?.some((role: any) => {
        const roleName = typeof role === "string" ? role : role.name;
        return roleName?.toUpperCase() === "TEAM_LEADER";
      }),
      isAuditorAndOwner: user?.roles?.some((role: any) => {
        const roleName = typeof role === "string" ? role : role.name;
        return roleName?.toUpperCase() === "AUDITOR" && isOwner && isAuditReport;
      })
    }
  });

  if (!canReview && !canPublish && !canRequestChanges && !canCommitForApproval) {
    return (
      <div className="mt-8 p-6 bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-900 rounded-lg border border-gray-200 dark:border-gray-700">
        <div className="text-center">
          <div className="text-gray-400 text-4xl mb-4">📄</div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            {document?.status === "UNDER_REVIEW"
              ? "Document Under Review"
              : document?.status === "APPROVED"
              ? "Document Approved"
              : document?.status === "REJECTED"
              ? "Document Rejected"
              : document?.status === "PUBLISHED"
              ? "Document Published"
              : "Document Status"}
          </h3>
          <p className="text-gray-600 dark:text-gray-400">
            {document?.status === "UNDER_REVIEW"
              ? "This document is pending review by the Principal."
              : document?.status === "APPROVED"
              ? "This document has been approved and is ready for publishing."
              : document?.status === "REJECTED"
              ? "This document was rejected and needs to be resubmitted."
              : document?.status === "PUBLISHED"
              ? "This document has been published and is available to all users."
              : "No actions available for this document status."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-8 space-y-6">
      {/* Commit for Approval for Audit Reports */}
      {canCommitForApproval && (
        <Card className="border-blue-200 dark:border-blue-800 bg-gradient-to-r from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-900/10">
          <CardHeader>
            <CardTitle className="text-blue-800 dark:text-blue-200 flex items-center gap-2">
              <CheckCircle className="h-5 w-5" />
              Submit Audit Report for Approval
            </CardTitle>
            <CardDescription className="text-blue-700 dark:text-blue-300">
              Submit this audit report for approval by the MR. Once approved, it will be automatically published and available to all users.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {commitError && <div className="text-red-500 text-sm bg-red-50 dark:bg-red-900/20 p-3 rounded-lg">{commitError}</div>}
            {commitSuccess && <div className="text-green-600 text-sm bg-green-50 dark:bg-green-900/20 p-3 rounded-lg">{commitSuccess}</div>}
            <Button
              variant="default"
              disabled={commitLoading}
              onClick={handleCommitForApproval}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {commitLoading ? 'Submitting...' : 'Submit for Approval'}
            </Button>
          </CardContent>
        </Card>
      )}
      {/* MR Notification for Approved Change Requests */}
      {hasApprovedChangeRequests && (
        <Card className="border-purple-200 dark:border-purple-800 bg-gradient-to-r from-purple-50 to-indigo-50 dark:from-purple-900/20 dark:to-indigo-900/20">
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
            <div className="space-y-3">
              {approvedChangeRequests.map((cr) => (
                <div key={cr.id} className="flex items-center justify-between p-4 bg-white dark:bg-gray-800 rounded-lg border border-purple-200 dark:border-purple-800">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
                      <CheckCircle className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                    </div>
                    <div>
                      <span className="font-medium text-gray-900 dark:text-white">Clause {cr.clauseNumber}</span>
                      <span className="text-sm text-gray-600 dark:text-gray-400 ml-2">- Approved and ready for implementation</span>
                    </div>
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

      {/* MR Review Panel for Audit Reports */}
      {canReview && (
        <Card className="border-yellow-200 dark:border-yellow-800 bg-gradient-to-r from-yellow-50 to-orange-50 dark:from-yellow-900/20 dark:to-orange-900/20">
          <CardHeader>
            <CardTitle className="text-yellow-800 dark:text-yellow-200 flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              Review Audit Report
            </CardTitle>
            <CardDescription className="text-yellow-700 dark:text-yellow-300">
              Review and approve or reject this audit report. If approved, it will be automatically published and available to all users.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Textarea
              value={reviewComment}
              onChange={e => setReviewComment(e.target.value)}
              placeholder="Add a comment or reason for your decision (required)"
              rows={3}
              required
              className="border-yellow-300 focus:border-yellow-500"
            />
            {reviewError && <div className="text-red-500 text-sm bg-red-50 dark:bg-red-900/20 p-3 rounded-lg">{reviewError}</div>}
            {reviewSuccess && <div className="text-green-600 text-sm bg-green-50 dark:bg-green-900/20 p-3 rounded-lg">{reviewSuccess}</div>}
            <div className="flex gap-3">
              <Button
                variant="outline"
                disabled={reviewLoading || !reviewComment.trim()}
                onClick={() => handleReviewAction("reject")}
                className="border-red-300 text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-900/20"
              >
                {reviewLoading ? "Processing..." : "Reject"}
              </Button>
              <Button
                variant="default"
                disabled={reviewLoading || !reviewComment.trim()}
                onClick={() => handleReviewAction("approve")}
                className="bg-green-600 hover:bg-green-700 text-white"
              >
                {reviewLoading ? "Processing..." : "Approve"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* MR Publish Panel (for non-AUDIT_REPORT documents) */}
      {canPublish && (
        <Card className="border-green-200 dark:border-green-800 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20">
          <CardHeader>
            <CardTitle className="text-green-800 dark:text-green-200 flex items-center gap-2">
              <CheckCircle className="h-5 w-5" />
              Publish Document
            </CardTitle>
            <CardDescription className="text-green-700 dark:text-green-300">
              Your document has been approved. You can now publish it to make it available to all users in the system.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {reviewError && <div className="text-red-500 text-sm bg-red-50 dark:bg-red-900/20 p-3 rounded-lg">{reviewError}</div>}
            {reviewSuccess && <div className="text-green-600 text-sm bg-green-50 dark:bg-green-900/20 p-3 rounded-lg">{reviewSuccess}</div>}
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
      {!isAuditReport && canRequestChanges && (
        <Card className="border-blue-200 dark:border-blue-800 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20">
          {!showChangeRequestForm ? (
            <>
              <CardHeader>
                <CardTitle className="text-blue-800 dark:text-blue-200 flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Request Changes
                </CardTitle>
                <CardDescription className="text-blue-700 dark:text-blue-300">
                  Submit a change request for this document. Your request will be reviewed by your HOD and then by the MR.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  
                  <Button
                    onClick={() => setShowChangeRequestForm(true)}
                    className="bg-blue-600 hover:bg-blue-700 text-white w-full"
                  >
                    Submit Change Request
                  </Button>
                </div>
              </CardContent>
            </>
          ) : (
            <>
              <CardHeader>
                <CardTitle className="text-blue-800 dark:text-blue-200 flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Submit Change Request
                </CardTitle>
                <CardDescription className="text-blue-700 dark:text-blue-300">
                  Fill in the details below to request changes to this document.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleChangeRequestSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                        className="border-blue-300 focus:border-blue-500"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Enter the specific clause number you want to change
                      </p>
                    </div>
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
                      className="border-blue-300 focus:border-blue-500"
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
                      className="border-blue-300 focus:border-blue-500"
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
                      className="border-blue-300 focus:border-blue-500"
                    />
                  </div>

                  <div className="flex gap-4 pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={resetChangeRequestForm}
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
                      {submittingChangeRequest ? 'Submitting...' : 'Review & Submit'}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </>
          )}
        </Card>
      )}

      {/* Change Request Confirmation Dialog */}
      <Dialog open={showConfirmation} onOpenChange={setShowConfirmation}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-yellow-600" />
              Confirm Change Request
            </DialogTitle>
            <DialogDescription>
              Please review your change request details before submitting. This action will notify your HOD for approval.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg space-y-3">
              <div>
                <Label className="text-sm font-medium text-gray-700 dark:text-gray-300">Clause Number</Label>
                <p className="text-sm text-gray-900 dark:text-white font-medium">{changeRequestForm.clauseNumber}</p>
              </div>
              
              <div>
                <Label className="text-sm font-medium text-gray-700 dark:text-gray-300">Current Clause</Label>
                <p className="text-sm text-gray-600 dark:text-gray-400 bg-white dark:bg-gray-700 p-2 rounded border">
                  {changeRequestForm.currentClause}
                </p>
              </div>
              
              <div>
                <Label className="text-sm font-medium text-gray-700 dark:text-gray-300">Proposed Change</Label>
                <p className="text-sm text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 p-2 rounded border">
                  {changeRequestForm.proposedChange}
                </p>
              </div>
              
              <div>
                <Label className="text-sm font-medium text-gray-700 dark:text-gray-300">Justification</Label>
                <p className="text-sm text-gray-600 dark:text-gray-400 bg-white dark:bg-gray-700 p-2 rounded border">
                  {changeRequestForm.justification}
                </p>
              </div>
            </div>
            
            <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
              <div className="flex items-start gap-2">
                <User className="h-4 w-4 text-blue-600 dark:text-blue-400 mt-0.5" />
                <div className="text-sm">
                  <p className="font-medium text-blue-800 dark:text-blue-200">Requesting User</p>
                  <p className="text-blue-700 dark:text-blue-300">{user?.firstName} {user?.lastName}</p>
                  {user?.department && (
                    <p className="text-blue-600 dark:text-blue-400">{user.department.name}</p>
                  )}
                </div>
              </div>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowConfirmation(false)} disabled={submittingChangeRequest}>
              Cancel
            </Button>
            <Button onClick={handleConfirmChangeRequest} disabled={submittingChangeRequest} className="bg-blue-600 hover:bg-blue-700 text-white">
              {submittingChangeRequest ? 'Submitting...' : 'Submit Change Request'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
} 