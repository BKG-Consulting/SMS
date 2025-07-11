"use client";
import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { getPreventiveActionById, commitObservationRequirement, commitProposedPreventiveAction, submitAppropriatenessReview, submitFollowUpAction, submitActionEffectiveness, notifyMR } from "@/api/preventiveActionService";
import { useAuthStore } from "@/store/authStore";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { BarChart2 } from "lucide-react";
import { useRef } from "react";

const steps = [
  {
    key: "observationRequirement",
    label: "Observation Requirement",
    description: "Define the observation requirement for this improvement opportunity.",
  },
  {
    key: "proposedAction",
    label: "Potential Root Cause Analysis",
    description: "Provide root cause, prevention, preventive action, and completion date.",
  },
  {
    key: "appropriateness",
    label: "Appropriateness Review",
    description: "Review if the preventive action is appropriate.",
  },
  {
    key: "followUp",
    label: "Follow Up",
    description: "Track follow-up actions and their status.",
  },
  {
    key: "effectiveness",
    label: "Action Effectiveness",
    description: "Evaluate if the preventive action was effective.",
  },
];

export default function PreventiveActionPage() {
  const params = useParams();
  const { improvementOpportunityId } = params;
  const { accessToken, user } = useAuthStore();
  const [preventiveAction, setPreventiveAction] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [openObservationModal, setOpenObservationModal] = useState(false);
  const [observationDraft, setObservationDraft] = useState({
    area: "",
    observation: "",
    evidence: "",
  });
  const [submitting, setSubmitting] = useState(false);
  // Add state for commit
  const [committed, setCommitted] = useState(false);
  const [openProposedActionModal, setOpenProposedActionModal] = useState(false);
  const [proposedActionDraft, setProposedActionDraft] = useState({
    rootCause: "",
    prevention: "",
    preventiveAction: "",
    completionDate: "",
  });
  const [proposedActionSubmitting, setProposedActionSubmitting] = useState(false);
  // Add state for appropriateness review
  const [appropriatenessResponse, setAppropriatenessResponse] = useState<string>("");
  const [appropriatenessComment, setAppropriatenessComment] = useState("");
  const [appropriatenessSubmitting, setAppropriatenessSubmitting] = useState(false);
  // Add state for follow up action
  const [followUpStatus, setFollowUpStatus] = useState<string>("");
  const [followUpSubmitting, setFollowUpSubmitting] = useState(false);
  // Add state for action effectiveness
  const [effectivenessResponse, setEffectivenessResponse] = useState<string>("");
  const [effectivenessDetails, setEffectivenessDetails] = useState("");
  const [effectivenessSubmitting, setEffectivenessSubmitting] = useState(false);
  // Add state for Notify MR modal
  const [openNotifyMR, setOpenNotifyMR] = useState(false);
  const [notifyMRComment, setNotifyMRComment] = useState("");
  const [notifyMRSubmitting, setNotifyMRSubmitting] = useState(false);
  const notifyMRButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const res = await getPreventiveActionById(String(improvementOpportunityId), accessToken || "");
        setPreventiveAction(res.preventiveAction);
        if (res.preventiveAction?.observationRequirement) {
          setObservationDraft({
            area: res.preventiveAction.observationRequirement.area || "",
            observation: res.preventiveAction.observationRequirement.observation || "",
            evidence: res.preventiveAction.observationRequirement.evidence || "",
          });
        }
      } catch (err) {
        toast.error("Failed to load preventive action");
      } finally {
        setLoading(false);
      }
    }
    if (improvementOpportunityId && accessToken) fetchData();
  }, [improvementOpportunityId, accessToken]);

  const handleSaveObservation = async () => {
    setSubmitting(true);
    try {
      await commitObservationRequirement(String(improvementOpportunityId), observationDraft, accessToken || "");
      toast.success("Observation requirement saved.");
      setOpenObservationModal(false);
      // Refetch
      const res = await getPreventiveActionById(String(improvementOpportunityId), accessToken || "");
      setPreventiveAction(res.preventiveAction);
    } catch (err) {
      toast.error("Failed to save observation requirement");
    } finally {
      setSubmitting(false);
    }
  };

  // Commit handler
  const handleCommit = async () => {
    if (!improvementOpportunityId || !accessToken) return;
    setSubmitting(true);
    try {
      await commitObservationRequirement(String(improvementOpportunityId), observationDraft, accessToken || "");
      toast.success("Observation Requirement committed and HOD notified.");
      setCommitted(true);
      // Refetch data
      const res = await getPreventiveActionById(String(improvementOpportunityId), accessToken || "");
      setPreventiveAction(res.preventiveAction);
    } catch (err) {
      toast.error("Failed to commit observation requirement");
    } finally {
      setSubmitting(false);
    }
  };

  // Handler for committing proposed action
  const handleCommitProposedAction = async () => {
    if (!improvementOpportunityId || !accessToken) return;
    setProposedActionSubmitting(true);
    try {
      await commitProposedPreventiveAction(String(improvementOpportunityId), {
        ...proposedActionDraft,
      }, accessToken);
      toast.success("Potential root cause analysis committed.");
      setOpenProposedActionModal(false);
      // Refetch data
      const res = await getPreventiveActionById(String(improvementOpportunityId), accessToken);
      setPreventiveAction(res.preventiveAction);
    } catch (err) {
      toast.error("Failed to commit root cause analysis");
    } finally {
      setProposedActionSubmitting(false);
    }
  };

  // Handler for Notify MR
  async function handleNotifyMR() {
    if (!improvementOpportunityId) return;
    setNotifyMRSubmitting(true);
    try {
      await notifyMR(String(improvementOpportunityId), notifyMRComment, accessToken || "");
      toast.success("Message sent to Management Representative.");
      setOpenNotifyMR(false);
      // Refetch to update mrNotified
      const res = await getPreventiveActionById(String(improvementOpportunityId), accessToken || "");
      setPreventiveAction(res.preventiveAction); // <-- This ensures UI is always up to date
    } catch (err: any) {
      toast.error(String((err && typeof err.message === "string" && err.message) || "Failed to notify MR"));
    } finally {
      setNotifyMRSubmitting(false);
    }
  }

  if (loading) return <div className="flex items-center justify-center h-64 text-gray-500">Loading preventive action...</div>;
  if (!preventiveAction) return <div className="flex items-center justify-center h-64 text-gray-500">Preventive action not found.</div>;

  return (
    <div className="max-w-3xl mx-auto p-4">
      <h1 className="text-2xl font-bold mb-2">Preventive Action</h1>
      {/* Audit Finding Summary Section */}
      <div className="mb-1 mt-4">
        <h2 className="text-lg font-semibold text-muted-foreground tracking-tight mb-2">Audit Finding Summary</h2>
      </div>
      <div className="bg-muted/50 rounded-lg shadow-sm px-4 py-3 mb-6 border border-muted flex flex-col gap-2 md:grid md:grid-cols-2 md:gap-x-8 md:gap-y-2">
        <div>
          <span className="font-medium text-muted-foreground">Audit Date:</span>
          <span className="ml-2">{preventiveAction?.finding?.audit?.createdAt ? new Date(preventiveAction.finding.audit.createdAt).toLocaleDateString() : "-"}</span>
        </div>
        <div>
          <span className="font-medium text-muted-foreground">Department:</span>
          <span className="ml-2">{preventiveAction?.finding?.department || "-"}</span>
        </div>
        <div className="md:col-span-2">
          <span className="font-medium text-muted-foreground">Finding:</span>
          <span className="ml-2">{preventiveAction?.finding?.title || "-"}</span>
        </div>
        <div className="md:col-span-2">
          <span className="font-medium text-muted-foreground">Description:</span>
          <span className="ml-2">{preventiveAction?.finding?.description || "-"}</span>
        </div>
        <div className="md:col-span-2">
          <span className="font-medium text-muted-foreground">Clause on Criteria Document:</span>
          <span className="ml-2">{preventiveAction?.finding?.criteria || "-"}</span>
        </div>
      </div>

      {/* Stepper Workflow Section */}
      <div className="flex flex-col gap-8">
        <ol className="relative border-l-2 border-gray-200 dark:border-gray-700">
          {/* Step 1: Observation Requirement */}
          <li className="mb-10 ml-6 group">
            <span className="absolute -left-4 flex items-center justify-center w-8 h-8 rounded-full border-2 bg-blue-100 border-blue-500 text-blue-700">
              1
            </span>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold flex items-center gap-2">Observation Requirement</h3>
                <p className="text-gray-500 text-sm mt-1">{steps[0].description}</p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setOpenObservationModal(true)}>
                  {preventiveAction?.observationRequirement ? "Edit" : "Add"}
                </Button>
                <Button
                  onClick={handleCommit}
                  disabled={
                    !observationDraft.area ||
                    !observationDraft.observation ||
                    !observationDraft.evidence ||
                    !preventiveAction?.observationRequirement ||
                    committed ||
                    submitting
                  }
                  variant="default"
                >
                  Commit
                </Button>
              </div>
            </div>
            {preventiveAction?.observationRequirement && (
              <div className="bg-white dark:bg-gray-900 rounded-lg border border-muted px-4 py-3 shadow-sm flex flex-col gap-2 mt-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  <div>
                    <span className="font-medium text-muted-foreground">Area under Review:</span>
                    <span className="ml-2">{preventiveAction.observationRequirement.area || "-"}</span>
                  </div>
                  <div>
                    <span className="font-medium text-muted-foreground">Observation:</span>
                    <span className="ml-2">{preventiveAction.observationRequirement.observation || "-"}</span>
                  </div>
                  <div className="md:col-span-2">
                    <span className="font-medium text-muted-foreground">Potential Non Conformity Evidence:</span>
                    <span className="ml-2">{preventiveAction.observationRequirement.evidence || "-"}</span>
                  </div>
                  <div className="md:col-span-2">
                    <span className="font-medium text-muted-foreground">Auditor:</span>
                    <span className="ml-2">{preventiveAction.observationRequirement.auditor || "-"}</span>
                  </div>
                </div>
              </div>
            )}
          </li>

          {/* Step 2: Potential Root Cause Analysis */}
          <li className="mb-10 ml-6 group">
            <span className="absolute -left-4 flex items-center justify-center w-8 h-8 rounded-full border-2 bg-blue-100 border-blue-500 text-blue-700">
              2
            </span>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold flex items-center gap-2">Potential Root Cause Analysis</h3>
                <p className="text-gray-500 text-sm mt-1">{steps[1].description}</p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setOpenProposedActionModal(true)}>
                  {preventiveAction?.proposedAction ? "Edit" : "Add"}
                </Button>
                <Button
                  onClick={handleCommitProposedAction}
                  disabled={
                    !proposedActionDraft.rootCause ||
                    !proposedActionDraft.preventiveAction ||
                    !proposedActionDraft.completionDate ||
                    proposedActionSubmitting
                  }
                  variant="default"
                >
                  Commit
                </Button>
              </div>
            </div>
            {preventiveAction?.proposedAction && (
              <div className="bg-white dark:bg-gray-900 rounded-lg border border-muted px-4 py-3 shadow-sm flex flex-col gap-2 mt-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  <div>
                    <span className="font-medium text-muted-foreground">Root Cause:</span>
                    <span className="ml-2">{preventiveAction.proposedAction.rootCause || "-"}</span>
                  </div>
                  <div>
                    <span className="font-medium text-muted-foreground">Prevention (as applicable):</span>
                    <span className="ml-2">{preventiveAction.proposedAction.prevention || "-"}</span>
                  </div>
                  <div className="md:col-span-2">
                    <span className="font-medium text-muted-foreground">Preventive Action:</span>
                    <span className="ml-2">{preventiveAction.proposedAction.preventiveAction || "-"}</span>
                  </div>
                  <div>
                    <span className="font-medium text-muted-foreground">Completion Date:</span>
                    <span className="ml-2">{preventiveAction.proposedAction.completionDate ? new Date(preventiveAction.proposedAction.completionDate).toLocaleDateString() : "-"}</span>
                  </div>
                  <div>
                    <span className="font-medium text-muted-foreground">Auditee:</span>
                    <span className="ml-2">{preventiveAction.proposedAction.auditee || "-"}</span>
                  </div>
                </div>
              </div>
            )}
            {/* Modal for Potential Root Cause Analysis */}
            <Dialog open={openProposedActionModal} onOpenChange={setOpenProposedActionModal}>
              <DialogContent className="max-w-lg rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 animate-fade-in p-0">
                <div className="flex items-center justify-between px-6 pt-6 pb-2">
                  <DialogHeader className="p-0">
                    <DialogTitle className="text-xl font-bold text-teal-700 dark:text-teal-300">
                      {preventiveAction?.proposedAction ? "Edit" : "Add"} Potential Root Cause Analysis
                    </DialogTitle>
                    <p className="text-gray-500 text-sm mt-1">
                      Please provide the required details for root cause analysis and preventive action.
                    </p>
                  </DialogHeader>
                  <button
                    className="text-gray-400 hover:text-gray-600 transition text-2xl ml-4"
                    onClick={() => setOpenProposedActionModal(false)}
                    aria-label="Close"
                    type="button"
                  >
                    <span aria-hidden="true">&times;</span>
                  </button>
                </div>
                <hr className="mb-0 border-gray-200 dark:border-gray-700" />
                <div className="bg-gray-50 dark:bg-gray-800 p-6 rounded-b-2xl">
                  <form
                    onSubmit={e => {
                      e.preventDefault();
                      handleCommitProposedAction();
                    }}
                    className="space-y-4"
                  >
                    <div>
                      <label className="block text-sm font-medium mb-1 text-teal-700 dark:text-teal-300">Root Cause</label>
                      <Textarea
                        value={proposedActionDraft.rootCause}
                        onChange={e => setProposedActionDraft(d => ({ ...d, rootCause: e.target.value }))}
                        required
                        className="rounded-lg border-gray-300 focus:border-teal-500 focus:ring-teal-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1 text-teal-700 dark:text-teal-300">Prevention (as applicable)</label>
                      <Textarea
                        value={proposedActionDraft.prevention}
                        onChange={e => setProposedActionDraft(d => ({ ...d, prevention: e.target.value }))}
                        className="rounded-lg border-gray-300 focus:border-teal-500 focus:ring-teal-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1 text-teal-700 dark:text-teal-300">Preventive Action</label>
                      <Textarea
                        value={proposedActionDraft.preventiveAction}
                        onChange={e => setProposedActionDraft(d => ({ ...d, preventiveAction: e.target.value }))}
                        required
                        className="rounded-lg border-gray-300 focus:border-teal-500 focus:ring-teal-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1 text-teal-700 dark:text-teal-300">Completion Date</label>
                      <Input
                        type="date"
                        value={proposedActionDraft.completionDate}
                        onChange={e => setProposedActionDraft(d => ({ ...d, completionDate: e.target.value }))}
                        required
                        className="rounded-lg border-gray-300 focus:border-teal-500 focus:ring-teal-500"
                      />
                    </div>
                    <div className="flex justify-end gap-2 mt-4">
                      <Button type="button" variant="ghost" onClick={() => setOpenProposedActionModal(false)}>
                        Cancel
                      </Button>
                      <Button type="submit" className="bg-teal-600 hover:bg-teal-700 text-white rounded-lg shadow" disabled={proposedActionSubmitting}>
                        {proposedActionSubmitting ? "Saving..." : "Save"}
                      </Button>
                    </div>
                  </form>
                </div>
              </DialogContent>
            </Dialog>
          </li>

          {/* Step 3: Appropriateness Review */}
          <li className="mb-10 ml-6 group">
            <span className="absolute -left-4 flex items-center justify-center w-8 h-8 rounded-full border-2 bg-gray-100 border-gray-400 text-gray-700">
              3
            </span>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold flex items-center gap-2">Appropriateness Review</h3>
                <p className="text-gray-500 text-sm mt-1">{steps[2].description}</p>
              </div>
            </div>
            {preventiveAction?.proposedAction ? (
              preventiveAction?.appropriatenessReview ? (
                <div className="space-y-2 bg-white dark:bg-gray-900 rounded-lg border border-muted px-4 py-3 shadow-sm mt-4">
                  <div className="font-medium">Appropriateness Review</div>
                  <div>
                    <span className="font-semibold">Response:</span> {preventiveAction.appropriatenessReview.response}
                  </div>
                  {preventiveAction.appropriatenessReview.response === 'NO' && (
                    <div>
                      <span className="font-semibold">Comment:</span> {preventiveAction.appropriatenessReview.comment}
                    </div>
                  )}
                  <div className="text-xs text-gray-500">
                    Auditor: {preventiveAction.appropriatenessReview.auditorId || "-"}
                  </div>
                </div>
              ) : (
                <form
                  className="space-y-4 bg-gray-50 dark:bg-gray-800 p-6 rounded-lg mt-4"
                  onSubmit={async e => {
                    e.preventDefault();
                    setAppropriatenessSubmitting(true);
                    try {
                      await submitAppropriatenessReview(String(improvementOpportunityId), {
                        response: appropriatenessResponse as 'YES' | 'NO',
                        comment: appropriatenessResponse === 'NO' ? appropriatenessComment : undefined,
                      }, accessToken || '');
                      toast.success('Appropriateness review submitted.');
                      // Refetch
                      const res = await getPreventiveActionById(String(improvementOpportunityId), accessToken || '');
                      setPreventiveAction(res.preventiveAction);
                      setAppropriatenessResponse("");
                      setAppropriatenessComment("");
                    } catch (err) {
                      toast.error('Failed to submit appropriateness review');
                    } finally {
                      setAppropriatenessSubmitting(false);
                    }
                  }}
                >
                  <div className="font-medium mb-2">Is the proposed action appropriate?</div>
                  <div className="flex gap-4 mb-2">
                    <label className="flex items-center gap-1">
                      <input
                        type="radio"
                        name="appropriateness"
                        value="YES"
                        checked={appropriatenessResponse === 'YES'}
                        onChange={() => { setAppropriatenessResponse('YES'); setAppropriatenessComment(''); }}
                        required
                        disabled={appropriatenessSubmitting}
                      />
                      Yes
                    </label>
                    <label className="flex items-center gap-1">
                      <input
                        type="radio"
                        name="appropriateness"
                        value="NO"
                        checked={appropriatenessResponse === 'NO'}
                        onChange={() => setAppropriatenessResponse('NO')}
                        required
                        disabled={appropriatenessSubmitting}
                      />
                      No
                    </label>
                  </div>
                  {appropriatenessResponse === 'NO' && (
                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-1">Comment (required if No)</label>
                      <Textarea
                        value={appropriatenessComment}
                        onChange={e => setAppropriatenessComment(e.target.value)}
                        required
                        minLength={3}
                        disabled={appropriatenessSubmitting}
                        placeholder="Please provide a reason why the proposed action is not appropriate."
                      />
                    </div>
                  )}
                  <div className="flex justify-end mt-4">
                    <Button
                      type="submit"
                      className="bg-blue-600 hover:bg-blue-700 text-white"
                      disabled={appropriatenessSubmitting || !appropriatenessResponse || (appropriatenessResponse === 'NO' && !appropriatenessComment.trim())}
                    >
                      {appropriatenessSubmitting ? 'Submitting...' : 'Commit'}
                    </Button>
                  </div>
                </form>
              )
            ) : (
              <div className="text-gray-400 italic mt-4">Root cause analysis must be submitted first.</div>
            )}
          </li>

          {/* Step 4: Follow Up */}
          <li className="mb-10 ml-6 group">
            <span className="absolute -left-4 flex items-center justify-center w-8 h-8 rounded-full border-2 bg-gray-100 border-gray-400 text-gray-700">
              4
            </span>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold flex items-center gap-2">Follow Up</h3>
                <p className="text-gray-500 text-sm mt-1">{steps[3].description}</p>
              </div>
            </div>
            {preventiveAction?.appropriatenessReview?.response === 'YES' ? (
              preventiveAction?.followUpAction ? (
                <>
                  <div className="space-y-2 bg-white dark:bg-gray-900 rounded-lg border border-muted px-4 py-3 shadow-sm mt-4">
                    <div className="font-medium">Follow Up Action</div>
                    <div>
                      <span className="font-semibold">Action:</span> {(() => {
                        switch (preventiveAction.followUpAction.action) {
                          case 'ACTION_FULLY_COMPLETED': return 'Action fully completed';
                          case 'ACTION_PARTIALLY_COMPLETED': return 'Action partially completed';
                          case 'NO_ACTION_TAKEN': return 'No action taken';
                          default: return preventiveAction.followUpAction.action;
                        }
                      })()}
                    </div>
                    <div>
                      <span className="font-semibold">Status:</span> {preventiveAction.followUpAction.status}
                    </div>
                    <div className="text-xs text-gray-500">
                      Auditor: {preventiveAction.followUpAction.updatedBy || "-"}
                    </div>
                  </div>
                  {/* Notify MR button (UI only) */}
                  <div className="mb-6">
                    <Button
                      className="bg-indigo-600 hover:bg-indigo-700 text-white"
                      onClick={() => setOpenNotifyMR(true)}
                      ref={notifyMRButtonRef}
                      disabled={!!preventiveAction?.mrNotified}
                    >
                      {preventiveAction?.mrNotified ? "Notified" : "Notify Management Representative"}
                    </Button>
                  </div>
                  {/* Notify MR Modal */}
                  <Dialog open={openNotifyMR} onOpenChange={setOpenNotifyMR}>
                    <DialogContent className="max-w-md rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 animate-fade-in p-0">
                      <div className="flex items-center justify-between px-6 pt-6 pb-2">
                        <DialogHeader className="p-0">
                          <DialogTitle className="text-xl font-bold">
                            Notify Management Representative
                          </DialogTitle>
                          <p className="text-gray-500 text-sm mt-1">
                            Please provide a comment to include in the message to the MR.
                          </p>
                        </DialogHeader>
                        <button
                          className="text-gray-400 hover:text-gray-600 transition text-2xl ml-4"
                          onClick={() => setOpenNotifyMR(false)}
                          aria-label="Close"
                          type="button"
                        >
                          <span aria-hidden="true">&times;</span>
                        </button>
                      </div>
                      <hr className="mb-0 border-gray-200 dark:border-gray-700" />
                      <div className="bg-gray-50 dark:bg-gray-800 p-6 rounded-b-2xl">
                        <form
                          onSubmit={e => {
                            e.preventDefault();
                            handleNotifyMR();
                          }}
                          className="space-y-4"
                        >
                          <div>
                            <label className="block text-xs font-medium text-gray-500 mb-1">Comment</label>
                            <Textarea
                              value={notifyMRComment}
                              onChange={e => setNotifyMRComment(e.target.value)}
                              required
                              minLength={3}
                              disabled={notifyMRSubmitting}
                              placeholder="Enter your comment for the MR"
                            />
                          </div>
                          <div className="flex justify-end gap-2 mt-4">
                            <Button type="button" variant="ghost" onClick={() => setOpenNotifyMR(false)}>
                              Cancel
                            </Button>
                            <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white" disabled={notifyMRSubmitting}>
                              {notifyMRSubmitting ? "Sending..." : "Send"}
                            </Button>
                          </div>
                        </form>
                      </div>
                    </DialogContent>
                  </Dialog>
                </>
              ) : (
                <form
                  className="space-y-4 bg-gray-50 dark:bg-gray-800 p-6 rounded-lg mt-4"
                  onSubmit={async e => {
                    e.preventDefault();
                    setFollowUpSubmitting(true);
                    try {
                      await submitFollowUpAction(String(improvementOpportunityId), { status: followUpStatus as any }, accessToken || '');
                      toast.success('Follow up action submitted.');
                      // Refetch
                      const res = await getPreventiveActionById(String(improvementOpportunityId), accessToken || '');
                      setPreventiveAction(res.preventiveAction);
                      setFollowUpStatus("");
                    } catch (err) {
                      toast.error('Failed to submit follow up action');
                    } finally {
                      setFollowUpSubmitting(false);
                    }
                  }}
                >
                  <div className="font-medium mb-2">Follow Up Action</div>
                  <select
                    className="border rounded px-2 py-1 w-full"
                    value={followUpStatus}
                    onChange={e => setFollowUpStatus(e.target.value)}
                    required
                    disabled={followUpSubmitting}
                  >
                    <option value="">Select...</option>
                    <option value="ACTION_FULLY_COMPLETED">Action fully completed</option>
                    <option value="ACTION_PARTIALLY_COMPLETED">Action partially completed</option>
                    <option value="NO_ACTION_TAKEN">No action taken</option>
                  </select>
                  <div className="flex justify-end mt-4">
                    <Button
                      type="submit"
                      className="bg-blue-600 hover:bg-blue-700 text-white"
                      disabled={followUpSubmitting || !followUpStatus}
                    >
                      {followUpSubmitting ? 'Submitting...' : 'Commit'}
                    </Button>
                  </div>
                </form>
              )
            ) : (
              <div className="text-gray-400 italic mt-4">Appropriateness review must be YES to proceed to follow up.</div>
            )}
          </li>

          {/* Step 5: Effectiveness */}
          <li className="mb-10 ml-6 group">
            <span className="absolute -left-4 flex items-center justify-center w-8 h-8 rounded-full border-2 bg-gray-100 border-gray-400 text-gray-700">
              5
            </span>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold flex items-center gap-2">Action Effectiveness</h3>
                <p className="text-gray-500 text-sm mt-1">{steps[4].description}</p>
              </div>
            </div>
            {preventiveAction?.followUpAction ? (
              preventiveAction?.actionEffectiveness ? (
                <div className="space-y-2 bg-white dark:bg-gray-900 rounded-lg border border-muted px-4 py-3 shadow-sm mt-4">
                  <div className="font-medium">Action Effectiveness Review</div>
                  <div><span className="font-semibold">Was preventive action effective?</span> {preventiveAction.actionEffectiveness.response}</div>
                  <div><span className="font-semibold">Details:</span> {preventiveAction.actionEffectiveness.details}</div>
                  <div><span className="font-semibold">Status:</span> {preventiveAction.actionEffectiveness.status}</div>
                  <div className="text-xs text-gray-500">
                    Auditor: {preventiveAction.actionEffectiveness.auditorId || "-"}
                  </div>
                </div>
              ) : (
                <form
                  className="space-y-4 bg-gray-50 dark:bg-gray-800 p-6 rounded-lg mt-4"
                  onSubmit={async e => {
                    e.preventDefault();
                    setEffectivenessSubmitting(true);
                    try {
                      await submitActionEffectiveness(String(improvementOpportunityId), {
                        response: effectivenessResponse as any,
                        details: effectivenessDetails,
                      }, accessToken || '');
                      toast.success('Action effectiveness review submitted.');
                      // Refetch
                      const res = await getPreventiveActionById(String(improvementOpportunityId), accessToken || '');
                      setPreventiveAction(res.preventiveAction);
                      setEffectivenessResponse("");
                      setEffectivenessDetails("");
                    } catch (err) {
                      toast.error('Failed to submit action effectiveness');
                    } finally {
                      setEffectivenessSubmitting(false);
                    }
                  }}
                >
                  <div className="font-medium mb-2">Was preventive action taken effective?</div>
                  <div className="flex gap-4 mb-2">
                    <label className="flex items-center gap-1">
                      <input
                        type="radio"
                        name="effectiveness"
                        value="YES"
                        checked={effectivenessResponse === 'YES'}
                        onChange={() => setEffectivenessResponse('YES')}
                        required
                        disabled={effectivenessSubmitting}
                      />
                      Yes
                    </label>
                    <label className="flex items-center gap-1">
                      <input
                        type="radio"
                        name="effectiveness"
                        value="NO"
                        checked={effectivenessResponse === 'NO'}
                        onChange={() => setEffectivenessResponse('NO')}
                        required
                        disabled={effectivenessSubmitting}
                      />
                      No
                    </label>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Details</label>
                    <Textarea
                      value={effectivenessDetails}
                      onChange={e => setEffectivenessDetails(e.target.value)}
                      required
                      minLength={3}
                      disabled={effectivenessSubmitting}
                      placeholder="Provide details about the effectiveness of the preventive action."
                    />
                  </div>
                  <div className="flex justify-end mt-4">
                    <Button
                      type="submit"
                      className="bg-blue-600 hover:bg-blue-700 text-white"
                      disabled={effectivenessSubmitting || !effectivenessResponse || !effectivenessDetails.trim()}
                    >
                      {effectivenessSubmitting ? 'Saving...' : 'Save'}
                    </Button>
                  </div>
                </form>
              )
            ) : (
              <div className="text-gray-400 italic mt-4">Follow up action must be completed to review effectiveness.</div>
            )}
          </li>
        </ol>
      </div>

      {/* Observation Requirement Modal */}
      <Dialog open={openObservationModal} onOpenChange={setOpenObservationModal}>
        <DialogContent className="max-w-md rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 animate-fade-in p-0">
          <div className="flex items-center justify-between px-6 pt-6 pb-2">
            <DialogHeader className="p-0">
              <DialogTitle className="text-xl font-bold text-blue-700 dark:text-blue-300">
                {preventiveAction?.observationRequirement ? "Edit" : "Add"} Observation Requirement
              </DialogTitle>
              <p className="text-gray-500 text-sm mt-1">
                Please provide the required details for this improvement opportunity.
              </p>
            </DialogHeader>
            <button
              className="text-gray-400 hover:text-gray-600 transition text-2xl ml-4"
              onClick={() => setOpenObservationModal(false)}
              aria-label="Close"
              type="button"
            >
              <span aria-hidden="true">&times;</span>
            </button>
          </div>
          <hr className="mb-0 border-gray-200 dark:border-gray-700" />
          <div className="bg-gray-50 dark:bg-gray-800 p-6 rounded-b-2xl">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await commitObservationRequirement(String(improvementOpportunityId), {
                    ...observationDraft,
                  }, accessToken || "");
                  toast.success("Observation Requirement saved");
                  setOpenObservationModal(false);
                  // Refetch data
                  const res = await getPreventiveActionById(String(improvementOpportunityId), accessToken || "");
                  setPreventiveAction(res.preventiveAction);
                } catch (err) {
                  toast.error("Failed to save observation requirement");
                }
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-sm font-medium mb-1 text-blue-700 dark:text-blue-300">Area under Review</label>
                <Input
                  value={observationDraft.area}
                  onChange={(e) => setObservationDraft((d) => ({ ...d, area: e.target.value }))}
                  required
                  className="rounded-lg border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1 text-blue-700 dark:text-blue-300">Observation</label>
                <Textarea
                  value={observationDraft.observation}
                  onChange={(e) => setObservationDraft((d) => ({ ...d, observation: e.target.value }))}
                  required
                  className="rounded-lg border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1 text-blue-700 dark:text-blue-300">Potential Non Conformity Evidence</label>
                <Textarea
                  value={observationDraft.evidence}
                  onChange={(e) => setObservationDraft((d) => ({ ...d, evidence: e.target.value }))}
                  required
                  className="rounded-lg border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                />
              </div>
              <div className="flex justify-end gap-2 mt-4">
                <Button type="button" variant="ghost" onClick={() => setOpenObservationModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow">
                  Save
                </Button>
              </div>
            </form>
          </div>
        </DialogContent>
      </Dialog>
      {/* ...rest of the page (future steps)... */}
    </div>
  );
} 