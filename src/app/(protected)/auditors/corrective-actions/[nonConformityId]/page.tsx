"use client";
import React, { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CheckCircle, Circle, Edit2, Plus, ChevronRight, Send, BarChart2 } from "lucide-react";
import { useNonConformityStore } from "@/store/nonConformityStore";
import CorrectionRequirementForm from "../CorrectionRequirementForm";
import type { CorrectionRequirement } from "../CorrectionRequirementForm";
import { commitCorrectionRequirement } from "@/api/correctiveActionService";
import { useAuthStore } from "@/store/authStore";
import { hasDefaultRole, hasRole, isHOD } from "@/utils/roleUtils";
import { useParams } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import { toast } from 'sonner';
import { getOrCreateCorrectiveActionForNonConformity, getCorrectiveActionById, updateCorrectiveAction, submitAppropriatenessReview, submitFollowUpAction, submitActionEffectiveness, notifyMR } from '@/api/correctiveActionService';
import type { CorrectiveAction } from '@/types/audit';
import { getNonConformityById } from '@/api/findingService';
import { Dialog as NotifyDialog, DialogContent as NotifyDialogContent, DialogHeader as NotifyDialogHeader, DialogTitle as NotifyDialogTitle } from "@/components/ui/dialog";
import { useRef } from "react";

const steps = [
  {
    key: "correctionRequirement",
    label: "Correction Requirement",
    status: "pending",
    description: "Define the correction requirement for this non-conformity.",
  },
  {
    key: "proposedAction",
    label: "Proposed Action",
    status: "pending",
    description: "Propose actions to address the root cause and prevent recurrence.",
  },
  {
    key: "appropriateness",
    label: "Appropriateness",
    status: "pending",
    description: "Review if the corrective action is appropriate.",
  },
  {
    key: "followUp",
    label: "Follow Up",
    status: "pending",
    description: "Track follow-up actions and their status.",
  },
  {
    key: "effectiveness",
    label: "Action Effectiveness",
    status: "pending",
    description: "Evaluate if the corrective action was effective.",
  },
];

export default function CorrectiveActionPage() {
  console.log('🔍 [COMPONENT_DEBUG] CorrectiveActionPage component mounted');
  
  const { selectedNonConformity, setSelectedNonConformity } = useNonConformityStore();
  const [openCorrectionModal, setOpenCorrectionModal] = useState(false);
  const [correctionRequirement, setCorrectionRequirement] = useState<CorrectionRequirement | null>(null);
  const { user, accessToken } = useAuthStore();
  const [submitting, setSubmitting] = useState(false);
  const params = useParams();
  const nonConformityId = params?.nonConformityId ? String(params.nonConformityId) : "";
  const [openProposedActionModal, setOpenProposedActionModal] = useState(false);
  const [proposedAction, setProposedAction] = useState<any>(null);
  const [proposedActionDraft, setProposedActionDraft] = useState({
    rootCause: "",
    correction: "",
    correctiveAction: "",
    completionDate: "",
  });
  const [correctiveAction, setCorrectiveAction] = useState<CorrectiveAction | null>(null);
  const [loading, setLoading] = useState(true);
  // Add state for appropriateness review
  const [appropriatenessResponse, setAppropriatenessResponse] = useState<string>('');
  const [appropriatenessComment, setAppropriatenessComment] = useState('');
  const [appropriatenessSubmitting, setAppropriatenessSubmitting] = useState(false);
  // Add state for follow up action
  const [followUpStatus, setFollowUpStatus] = useState<string>('');
  const [followUpSubmitting, setFollowUpSubmitting] = useState(false);
  // Add state for action effectiveness
  const [effectivenessResponse, setEffectivenessResponse] = useState<string>('');
  const [effectivenessDetails, setEffectivenessDetails] = useState('');
  const [effectivenessStatus, setEffectivenessStatus] = useState('');
  const [effectivenessSubmitting, setEffectivenessSubmitting] = useState(false);
  // Add state for Notify MR modal
  const [openNotifyMR, setOpenNotifyMR] = useState(false);
  const [notifyMRComment, setNotifyMRComment] = useState("");
  const [notifyMRSubmitting, setNotifyMRSubmitting] = useState(false);
  const notifyMRButtonRef = useRef<HTMLButtonElement>(null);

  // Debug logging for user and role information
  useEffect(() => {
    console.log('🔍 [ROLE_DEBUG] User data loaded:', {
      userId: user?.id,
      userEmail: user?.email,
      userName: user ? `${user.firstName} ${user.lastName}` : 'No user',
      userRoles: user?.userRoles?.map((r: any) => r.name),
      userDepartmentRoles: user?.departmentRoles?.map((dr: any) => dr.role?.name),
      defaultRole: user?.defaultRole?.name,
      headedDepartments: user?.headedDepartments?.length || 0
    });

    if (user) {
      console.log('🔍 [ROLE_DEBUG] Detailed user role structure:', {
        defaultRole: user.defaultRole,
        userRoles: user.userRoles,
        userDepartmentRoles: user.departmentRoles,
        headedDepartments: user.headedDepartments
      });

      console.log('🔍 [ROLE_DEBUG] Role check results:', {
        isHOD: isHOD(user),
        hasRoleHOD: hasRole(user, 'HOD'),
        hasDefaultRoleHOD: hasDefaultRole(user, 'HOD'),
        hasRoleAUDITOR: hasRole(user, 'AUDITOR'),
        hasDefaultRoleAUDITOR: hasDefaultRole(user, 'AUDITOR')
      });

      console.log('🔍 [ROLE_DEBUG] HOD check breakdown:', {
        hasDefaultRoleHOD: hasDefaultRole(user, 'HOD'),
        hasRoleHOD: hasRole(user, 'HOD'),
        isHOD: isHOD(user),
        headedDepartmentsCount: user.headedDepartments?.length || 0
      });
    }

    console.log('🔍 [PAGE_RENDER_DEBUG] Page rendering with user context:', {
      canAddProposedAction: isHOD(user),
      canReviewAppropriateness: hasDefaultRole(user, 'AUDITOR'),
      canSubmitFollowUp: hasDefaultRole(user, 'AUDITOR'),
      canSubmitEffectiveness: hasDefaultRole(user, 'AUDITOR')
    });
  }, [user, correctiveAction]);

  // Function to determine step status based on corrective action data
  const getStepStatus = (stepKey: string) => {
    if (!correctiveAction) return 'pending';

    switch (stepKey) {
      case 'correctionRequirement':
        return correctiveAction.correctionRequirement ? 'completed' : 'pending';
      
      case 'proposedAction':
        return correctiveAction.proposedAction ? 'completed' : 'pending';
      
      case 'appropriateness':
        if (!correctiveAction.proposedAction) return 'pending';
        return correctiveAction.appropriatenessReview ? 'completed' : 'pending';
      
      case 'followUp':
        if (!correctiveAction.appropriatenessReview || correctiveAction.appropriatenessReview.response !== 'YES') return 'pending';
        return correctiveAction.followUpAction ? 'completed' : 'pending';
      
      case 'effectiveness':
        if (!correctiveAction.followUpAction) return 'pending';
        return correctiveAction.actionEffectiveness ? 'completed' : 'pending';
      
      default:
        return 'pending';
    }
  };

  // Function to get auditor display name safely
  const getAuditorDisplayName = (auditorData: any, fallbackUserId?: string) => {
    if (auditorData?.firstName && auditorData?.lastName) {
      return `${auditorData.firstName} ${auditorData.lastName}`;
    }
    
    // If we have a fallback user ID and it's not the current user, show "Unknown Auditor"
    if (fallbackUserId && fallbackUserId !== user?.id) {
      return 'Unknown Auditor';
    }
    
    // If it's the current user, show their name
    if (user?.firstName && user?.lastName) {
      return `${user.firstName} ${user.lastName}`;
    }
    
    return 'Unknown Auditor';
  };

  // Fetch data on mount
  useEffect(() => {
    async function fetchData() {
      if (!nonConformityId || !accessToken) return;
      
      console.log('🔍 [PAGE_DEBUG] Starting data fetch:', {
        nonConformityId,
        hasAccessToken: !!accessToken,
        userId: user?.id
      });
      
      setLoading(true);
      try {
        // Fetch non-conformity first
        const nonConformityData = await getNonConformityById(nonConformityId, accessToken);
        console.log('🔍 [PAGE_DEBUG] Non-conformity data fetched:', {
          nonConformityId: nonConformityData?.id,
          title: nonConformityData?.title,
          department: nonConformityData?.department
        });
        setSelectedNonConformity(nonConformityData);
        
        // Get or create corrective action for this non-conformity
        const res = await getOrCreateCorrectiveActionForNonConformity(nonConformityId, accessToken);
        console.log('🔍 [PAGE_DEBUG] Corrective action data fetched:', {
          correctiveActionId: res.correctiveAction?.id,
          status: res.correctiveAction?.status,
          hasProposedAction: !!res.correctiveAction?.proposedAction,
          hasCorrectionRequirement: !!res.correctiveAction?.correctionRequirement
        });
        setCorrectiveAction(res.correctiveAction);
        
        // Debug: Log user role information
        console.log('🔍 [DEBUG] User role information:', {
          userId: user?.id,
          userEmail: user?.email,
          defaultRole: user?.defaultRole,
          userRoles: user?.userRoles,
          departmentRoles: user?.departmentRoles,
          headedDepartments: user?.headedDepartments,
          isHOD: isHOD(user),
          hasRoleHOD: hasRole(user, 'HOD'),
          hasDefaultRoleHOD: hasDefaultRole(user, 'HOD')
        });
      } catch (err) {
        console.error('❌ [PAGE_DEBUG] Failed to fetch data:', err);
        toast.error('Failed to load corrective action data');
      } finally {
        setLoading(false);
      }
    }
    
    fetchData();
  }, [nonConformityId, accessToken, setSelectedNonConformity, user]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500">
        Loading corrective action data...
      </div>
    );
  }

  if (!selectedNonConformity) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500">
        Non-conformity not found.
      </div>
    );
  }

  // Map correctiveAction.status to stepper and badge visuals
  const correctionStepStatus =
    correctiveAction?.status === 'OPEN'
      ? 'pending'
      : ['IN_PROGRESS', 'COMPLETED', 'VERIFIED', 'CLOSED'].includes(correctiveAction?.status || '')
      ? 'complete'
      : 'pending';

  const correctionStepColor =
    correctiveAction?.status === 'OPEN'
      ? 'bg-blue-100 border-blue-500 text-blue-700'
      : correctiveAction?.status === 'IN_PROGRESS'
      ? 'bg-green-100 border-teal-500 text-teal-700'
      : correctiveAction?.status === 'COMPLETED'
      ? 'bg-purple-100 border-purple-500 text-purple-700'
      : 'bg-gray-100 border-gray-400 text-gray-700';

  // Normalize status for robust badge rendering
  const normalizedStatus = correctiveAction?.status ? correctiveAction.status.trim().toUpperCase() : '';

  // Debug logs for status
  console.log('Corrective Action Status (raw):', correctiveAction?.status);
  console.log('Corrective Action Status (normalized):', normalizedStatus);
  // Log FollowUpAction for debugging
  console.log('FollowUpAction:', correctiveAction?.followUpAction);

  // Add the Notify MR modal and logic
  async function handleNotifyMR() {
    if (!correctiveAction?.id) return;
    setNotifyMRSubmitting(true);
    try {
      await notifyMR(correctiveAction.id, notifyMRComment, accessToken || "");
      toast.success("Message sent to Management Representative.");
      // setNotifyMRSent(true); // This state is no longer needed
      setOpenNotifyMR(false);
    } catch (err: any) {
      toast.error(String((err && typeof err.message === "string" && err.message) || "Failed to notify MR"));
    } finally {
      setNotifyMRSubmitting(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto py-8 px-2 md:px-6">
      {/* Header Card */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-lg border border-gray-100 dark:border-gray-800 px-6 py-5 mb-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-bold flex items-center gap-2">
              Corrective Action: {selectedNonConformity.title}
              <Badge variant="default">{selectedNonConformity.status || ""}</Badge>
            </h1>
          </div>
          <div className="flex items-center gap-6 flex-wrap text-sm text-gray-500 dark:text-gray-400">
            <span>Department: <span className="font-medium text-gray-900 dark:text-white">{selectedNonConformity.department}</span></span>
           
            <span>Date: <span className="font-medium text-gray-900 dark:text-white">{new Date(selectedNonConformity.createdAt).toLocaleDateString()}</span></span>
          </div>
        </div>

      </div>

      {/* Stepper Workflow Section */}
      <div className="flex flex-col gap-8">
        {/* Vertical Stepper */}
        <ol className="relative border-l-2 border-gray-200 dark:border-gray-700">
          {steps.map((step, idx) => {
            const stepStatus = getStepStatus(step.key);
            return (
            <li key={step.key} className="mb-10 ml-6 group">
              <span className={`absolute -left-4 flex items-center justify-center w-8 h-8 rounded-full border-2 ${step.key === 'correctionRequirement' ? correctionStepColor : (stepStatus === 'completed' ? 'bg-green-100 border-green-500' : 'bg-white border-gray-300 dark:bg-gray-900 dark:border-gray-700')} group-hover:border-primary transition-all`}>
                {step.key === 'correctionRequirement'
                  ? (correctionStepStatus === 'complete' ? <CheckCircle className="w-5 h-5 text-green-500" /> : <Circle className="w-5 h-5 text-blue-400" />)
                  : (stepStatus === 'completed' ? <CheckCircle className="w-5 h-5 text-green-500" /> : <Circle className="w-5 h-5 text-gray-400" />)
                }
              </span>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold flex items-center gap-2">
                    {step.label}
                    {/* Status badge */}
                    {step.key === 'correctionRequirement' ? (
                      <Badge variant="default" className={`ml-2 ${correctionStepColor}`}>
                        {normalizedStatus === 'IN_PROGRESS' && 'In Progress'}
                        {normalizedStatus === 'COMPLETED' && 'Completed'}
                        {normalizedStatus === 'VERIFIED' && 'Verified'}
                        {normalizedStatus === 'CLOSED' && 'Closed'}
                        {normalizedStatus === 'OPEN' && 'Pending'}
                        {['IN_PROGRESS','COMPLETED','VERIFIED','CLOSED','OPEN'].indexOf(normalizedStatus) === -1 && normalizedStatus}
                      </Badge>
                    ) : (
                      <Badge variant={stepStatus === 'completed' ? 'default' : 'outline'} className="ml-2">
                        {stepStatus === 'completed' ? 'Complete' : 'Pending'}
                      </Badge>
                    )}
                  </h3>
                  <p className="text-gray-500 text-sm mt-1">{step.description}</p>
                </div>
                <div className="flex gap-2">
                  {/* Correction Requirement Step: Add/Edit button */}
                  {step.key === 'correctionRequirement' && !correctionRequirement && (
                    <Button size="icon" variant="ghost" title="Add" onClick={() => setOpenCorrectionModal(true)}>
                      <Plus className="w-4 h-4" />
                    </Button>
                  )}
                  {step.key === 'correctionRequirement' && correctionRequirement && (
                    <>
                      <Button size="sm" variant="outline" onClick={() => setOpenCorrectionModal(true)} disabled={correctiveAction?.status !== 'OPEN'}>
                        <Edit2 className="h-4 w-4 mr-1" /> Edit
                      </Button>
                      {correctiveAction === null && (
                        <span className="text-gray-400 italic">Loading corrective action...</span>
                      )}
                      {correctiveAction?.status === 'OPEN' && (
                        <Button
                          size="sm"
                          className="bg-blue-600 hover:bg-blue-700 text-white"
                          disabled={submitting}
                          onClick={async () => {
                            if (!correctionRequirement || !correctiveAction?.id) return;
                            setSubmitting(true);
                            try {
                              await commitCorrectionRequirement(correctiveAction.id, correctionRequirement, accessToken || "");
                              toast.success("Correction requirement committed and HOD notified.");
                              // Refetch corrective action to update status
                              if (correctiveAction.id && accessToken) {
                                const res = await getCorrectiveActionById(correctiveAction.id, accessToken);
                                setCorrectiveAction(res.correctiveAction);
                              }
                            } catch (err: any) {
                              toast.error(String((err && typeof err.message === 'string' && err.message) || 'Failed to commit correction requirement'));
                            } finally {
                              setSubmitting(false);
                            }
                          }}
                        >
                          <Send className="h-4 w-4 mr-1" /> Commit
                        </Button>
                      )}
                      {typeof correctiveAction?.status === 'string' && normalizedStatus !== 'OPEN' && (
                        <Badge className={`ml-2 ${correctionStepColor}`}>
                          {normalizedStatus === 'IN_PROGRESS' && 'In Progress'}
                          {normalizedStatus === 'COMPLETED' && 'Completed'}
                          {normalizedStatus === 'VERIFIED' && 'Verified'}
                          {normalizedStatus === 'CLOSED' && 'Closed'}
                          {['IN_PROGRESS','COMPLETED','VERIFIED','CLOSED'].indexOf(normalizedStatus) === -1 && normalizedStatus}
                        </Badge>
                      )}
                    </>
                  )}
                  <Button size="icon" variant="ghost" title="Go to step">
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              {/* Section content for Correction Requirement */}
              {step.key === 'correctionRequirement' && correctiveAction?.correctionRequirement && (
                <div className="mt-4 ml-2 pl-4 border-l-2 border-dashed border-gray-200 dark:border-gray-700">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <div className="text-xs text-gray-500">Area under Review</div>
                      <div>{correctiveAction.correctionRequirement.area}</div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-500">Requirement</div>
                      <div>{correctiveAction.correctionRequirement.requirement}</div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-500">Non Conformity Evidence</div>
                      <div>{correctiveAction.correctionRequirement.evidence}</div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-500">Category</div>
                      <div>{correctiveAction.correctionRequirement.category}</div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-500">Auditor</div>
                      <div>{correctiveAction.correctionRequirement.auditor}</div>
                    </div>
                  </div>
                </div>
              )}
              {/* Proposed Action Section */}
              {step.key === 'proposedAction' && (
                <div className="mt-4 ml-2 pl-4 border-l-2 border-dashed border-gray-200 dark:border-gray-700">
                  {correctiveAction?.proposedAction ? (
                    // If appropriatenessReview is NO and user is HOD, allow editing
                    correctiveAction?.appropriatenessReview?.response === 'NO' && isHOD(user) ? (
                      <div className="space-y-4">
                        <div className="bg-yellow-50 border-l-4 border-yellow-400 p-3 text-yellow-800 rounded">
                          <div className="font-semibold mb-1">Auditor Feedback:</div>
                          <div className="mb-1">{correctiveAction.appropriatenessReview.comment}</div>
                          <div className="text-xs text-gray-500">Auditor: {correctiveAction.appropriatenessReview.auditorId}</div>
                        </div>
                        <Button variant="outline" onClick={() => setOpenProposedActionModal(true)}>
                          Edit & Resubmit Proposed Action
                        </Button>
                        {/* Modal for editing proposed action is already implemented below */}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <div className="text-xs text-gray-500">Root Cause</div>
                          <div>{correctiveAction.proposedAction.rootCause}</div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-500">Correction (as applicable)</div>
                          <div>{correctiveAction.proposedAction.correction}</div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-500">Corrective Action to Prevent Recurrence</div>
                          <div>{correctiveAction.proposedAction.correctiveAction}</div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-500">Completion Date</div>
                          <div>{correctiveAction.proposedAction.completionDate ? new Date(correctiveAction.proposedAction.completionDate).toLocaleDateString() : '-'}</div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-500">Auditee</div>
                          <div>{correctiveAction.proposedAction.auditee}</div>
                        </div>
                      </div>
                    )
                  ) : (
                    <>
                      {(() => {
                        console.log('🔍 [PROPOSED_ACTION_DEBUG] Checking if user can add proposed action:', {
                          isHOD: isHOD(user),
                          userId: user?.id,
                          userEmail: user?.email,
                          hasProposedAction: !!correctiveAction?.proposedAction
                        });
                        return null;
                      })()}
                      {isHOD(user) && (
                        <div className="flex flex-col gap-2">
                          <div className="text-gray-400 italic mb-2">No proposed action/root cause analysis provided. Click below to add.</div>
                          <Button variant="outline" onClick={() => setOpenProposedActionModal(true)}>
                            <BarChart2 className="h-4 w-4 mr-2" /> Root Cause Analysis
                          </Button>
                        </div>
                      )}
                    </>
                  )}
                  {/* Modal for Proposed Action / Root Cause Analysis (HOD only) */}
                  {isHOD(user) && (
                    <Dialog open={openProposedActionModal} onOpenChange={setOpenProposedActionModal}>
                      <DialogContent className="max-w-lg rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 animate-fade-in p-0">
                        <div className="flex items-center justify-between px-6 pt-6 pb-2">
                          <DialogHeader className="p-0">
                            <DialogTitle className="text-xl font-bold">
                              Root Cause Analysis & Proposed Action
                            </DialogTitle>
                            <p className="text-gray-500 text-sm mt-1">
                              Please provide the required details for root cause analysis and proposed action.
                            </p>
                          </DialogHeader>
                          <button
                            className="text-gray-400 hover:text-gray-600 transition text-2xl ml-4"
                            onClick={() => setOpenProposedActionModal(false)}
                            aria-label="Close"
                          >
                            &times;
                          </button>
                        </div>
                        <form
                          className="px-6 pb-6 pt-2 flex flex-col gap-4"
                          onSubmit={async e => {
                            e.preventDefault();
                            try {
                              await updateCorrectiveAction(correctiveAction?.id || '', {
                                proposedAction: {
                                  ...proposedActionDraft,
                                  completionDate: proposedActionDraft.completionDate ? String(proposedActionDraft.completionDate) : "",
                                  auditee: user?.firstName + ' ' + user?.lastName
                                }
                              }, accessToken || "");
                              toast.success('Root cause analysis submitted and auditor notified.');
                              setOpenProposedActionModal(false);
                              // Refetch corrective action to show the new data
                              if (correctiveAction?.id && accessToken) {
                                const res = await getCorrectiveActionById(correctiveAction.id, accessToken);
                                setCorrectiveAction(res.correctiveAction);
                              }
                            } catch (err: any) {
                              toast.error(String((err && typeof err.message === 'string' && err.message) || 'Failed to submit root cause analysis'));
                            }
                          }}
                        >
                          <div>
                            <label className="block text-xs font-medium text-gray-500 mb-1">Root Cause</label>
                            <Textarea
                              value={proposedActionDraft.rootCause}
                              onChange={e => setProposedActionDraft(d => ({ ...d, rootCause: e.target.value }))}
                              required
                              placeholder="Describe the root cause of the non-conformity"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-500 mb-1">Correction (as applicable)</label>
                            <Textarea
                              value={proposedActionDraft.correction}
                              onChange={e => setProposedActionDraft(d => ({ ...d, correction: e.target.value }))}
                              placeholder="Describe any immediate correction taken"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-500 mb-1">Corrective Action to Prevent Recurrence</label>
                            <Textarea
                              value={proposedActionDraft.correctiveAction}
                              onChange={e => setProposedActionDraft(d => ({ ...d, correctiveAction: e.target.value }))}
                              required
                              placeholder="Describe the corrective action to prevent recurrence"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-500 mb-1">Completion Date</label>
                            <Input
                              type="date"
                              value={proposedActionDraft.completionDate}
                              onChange={e => setProposedActionDraft(d => ({ ...d, completionDate: e.target.value }))}
                              required
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-500 mb-1">Auditee</label>
                            <Input value={user?.firstName + ' ' + user?.lastName} disabled />
                          </div>
                          <div className="flex justify-end gap-2 mt-4">
                            <Button type="button" variant="ghost" onClick={() => setOpenProposedActionModal(false)}>
                              Cancel
                            </Button>
                            <Button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white">
                              Save
                            </Button>
                          </div>
                        </form>
                      </DialogContent>
                    </Dialog>
                  )}
                </div>
              )}
              {/* Appropriateness Step */}
              {step.key === 'appropriateness' && (
                <div className="mt-4 ml-2 pl-4 border-l-2 border-dashed border-gray-200 dark:border-gray-700">
                  {correctiveAction?.proposedAction ? (
                    correctiveAction?.appropriatenessReview ? (
                      <div className="space-y-2">
                        <div className="font-medium">Appropriateness Review</div>
                        <div>
                          <span className="font-semibold">Response:</span> {correctiveAction.appropriatenessReview.response}
                        </div>
                        {correctiveAction.appropriatenessReview.response === 'NO' && (
                          <div>
                            <span className="font-semibold">Comment:</span> {correctiveAction.appropriatenessReview.comment}
                          </div>
                        )}
                        <div className="text-xs text-gray-500">
                          Auditor: {getAuditorDisplayName(correctiveAction.appropriatenessReview.auditor, correctiveAction.appropriatenessReview.auditorId)}
                        </div>
                      </div>
                    ) : (
                      hasDefaultRole(user, 'AUDITOR') && (
                        <form
                          className="space-y-4"
                          onSubmit={async e => {
                            e.preventDefault();
                            setAppropriatenessSubmitting(true);
                            try {
                              await submitAppropriatenessReview(correctiveAction?.id || '', {
                                response: appropriatenessResponse as 'YES' | 'NO',
                                comment: appropriatenessResponse === 'NO' ? appropriatenessComment : undefined,
                                commit: true,
                              }, accessToken || '');
                              toast.success('Appropriateness review submitted and HOD notified.');
                              // Refetch corrective action
                              if (correctiveAction?.id && accessToken) {
                                const res = await getCorrectiveActionById(correctiveAction.id, accessToken);
                                setCorrectiveAction(res.correctiveAction);
                              }
                            } catch (err: any) {
                              toast.error(String((err && typeof err.message === 'string' && err.message) || 'Failed to submit appropriateness review'));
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
                    )
                  ) : (
                    <div className="text-gray-400 italic">Root cause analysis must be submitted first.</div>
                  )}
                </div>
              )}
              {/* Follow Up Section */}
              {step.key === 'followUp' && (
                <div className="mt-4 ml-2 pl-4 border-l-2 border-dashed border-gray-200 dark:border-gray-700">
                  {correctiveAction?.appropriatenessReview?.response === 'YES' ? (
                    correctiveAction?.followUpAction ? (
                      <>
                        <div className="space-y-2 mb-4">
                          <div className="font-medium">Follow Up Action</div>
                          <div>
                            <span className="font-semibold">Action:</span> {(() => {
                              switch (correctiveAction.followUpAction.action) {
                                case 'ACTION_FULLY_COMPLETED': return 'Action fully completed';
                                case 'ACTION_PARTIALLY_COMPLETED': return 'Action partially completed';
                                case 'NO_ACTION_TAKEN': return 'No action taken';
                                default: return correctiveAction.followUpAction.action;
                              }
                            })()}
                          </div>
                          <div>
                            <span className="font-semibold">Status:</span> {correctiveAction.followUpAction.status}
                          </div>
                          <div className="text-xs text-gray-500">
                            Auditor: {getAuditorDisplayName(correctiveAction.followUpAction.auditor)}
                          </div>
                        </div>
                        {/* Notify MR button (UI only) */}
                        <div className="mb-6">
                          <Button
                            className="bg-indigo-600 hover:bg-indigo-700 text-white"
                            onClick={() => setOpenNotifyMR(true)}
                            ref={notifyMRButtonRef}
                            disabled={!!correctiveAction?.mrNotified}
                          >
                            {correctiveAction?.mrNotified ? "Notified" : "Notify Management Representative"}
                          </Button>
                        </div>
                        {/* Notify MR Modal */}
                        <NotifyDialog open={openNotifyMR} onOpenChange={setOpenNotifyMR}>
                          <NotifyDialogContent className="max-w-md rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 animate-fade-in p-0">
                            <div className="flex items-center justify-between px-6 pt-6 pb-2">
                              <NotifyDialogHeader className="p-0">
                                <NotifyDialogTitle className="text-xl font-bold">
                                  Notify Management Representative
                                </NotifyDialogTitle>
                                <p className="text-gray-500 text-sm mt-1">
                                  Please provide a comment to include in the message to the MR.
                                </p>
                              </NotifyDialogHeader>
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
                          </NotifyDialogContent>
                        </NotifyDialog>
                      </>
                    ) : (
                      hasDefaultRole(user, 'AUDITOR') && (
                        <form
                          className="space-y-4"
                          onSubmit={async e => {
                            e.preventDefault();
                            setFollowUpSubmitting(true);
                            try {
                              await submitFollowUpAction(correctiveAction?.id || '', { status: followUpStatus as any }, accessToken || '');
                              toast.success('Follow up action submitted.');
                              // Refetch corrective action
                              if (correctiveAction?.id && accessToken) {
                                const res = await getCorrectiveActionById(correctiveAction.id, accessToken);
                                setCorrectiveAction(res.correctiveAction);
                              }
                            } catch (err: any) {
                              toast.error(String((err && typeof err.message === 'string' && err.message) || 'Failed to submit follow up action'));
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
                    )
                  ) : (
                    <div className="text-gray-400 italic">Appropriateness review must be YES to proceed to follow up.</div>
                  )}
                </div>
              )}
              {/* Action Effectiveness Section */}
              {step.key === 'effectiveness' && (
                <div className="mt-4 ml-2 pl-4 border-l-2 border-dashed border-gray-200 dark:border-gray-700">
                  {correctiveAction?.followUpAction ? (
                    correctiveAction?.actionEffectiveness ? (
                      <div className="space-y-2">
                        <div className="font-medium">Action Effectiveness Review</div>
                        <div><span className="font-semibold">Was corrective action effective?</span> {correctiveAction.actionEffectiveness.response}</div>
                        <div><span className="font-semibold">Details:</span> {correctiveAction.actionEffectiveness.details}</div>
                        <div><span className="font-semibold">Status:</span> {correctiveAction.actionEffectiveness.status}</div>
                                                  <div className="text-xs text-gray-500">
                            Auditor: {getAuditorDisplayName(correctiveAction.actionEffectiveness.auditor)}
                          </div>
                      </div>
                    ) : (
                      hasDefaultRole(user, 'AUDITOR') && (
                        <form
                          className="space-y-4"
                          onSubmit={async e => {
                            e.preventDefault();
                            setEffectivenessSubmitting(true);
                            try {
                              await submitActionEffectiveness(correctiveAction?.id || '', {
                                response: effectivenessResponse as any,
                                details: effectivenessDetails,
                                status: '', // status is set by backend
                              }, accessToken || '');
                              toast.success('Action effectiveness review submitted.');
                              // Refetch corrective action
                              if (correctiveAction?.id && accessToken) {
                                const res = await getCorrectiveActionById(correctiveAction.id, accessToken);
                                setCorrectiveAction(res.correctiveAction);
                              }
                            } catch (err: any) {
                              toast.error(String((err && typeof err.message === 'string' && err.message) || 'Failed to submit action effectiveness'));
                            } finally {
                              setEffectivenessSubmitting(false);
                            }
                          }}
                        >
                          <div className="font-medium mb-2">Was corrective action taken effective?</div>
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
                              placeholder="Provide details about the effectiveness of the corrective action."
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
                    )
                  ) : (
                    <div className="text-gray-400 italic">Follow up action must be completed to review effectiveness.</div>
                  )}
                </div>
              )}
            </li>
          )})}
        </ol>
      </div>

      {/* Modal for Correction Requirement */}
      <Dialog open={openCorrectionModal} onOpenChange={setOpenCorrectionModal}>
        <DialogContent className="max-w-md rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 animate-fade-in p-0">
          <div className="flex items-center justify-between px-6 pt-6 pb-2">
            <DialogHeader className="p-0">
              <DialogTitle className="text-xl font-bold">
                {correctionRequirement ? "Edit" : "Add"} Correction Requirement
              </DialogTitle>
              <p className="text-gray-500 text-sm mt-1">
                Please provide the required details for this non-conformity.
              </p>
            </DialogHeader>
            <button
              className="text-gray-400 hover:text-gray-600 transition text-2xl ml-4"
              onClick={() => setOpenCorrectionModal(false)}
              aria-label="Close"
              type="button"
            >
              <span aria-hidden="true">&times;</span>
            </button>
          </div>
          <hr className="mb-0 border-gray-200 dark:border-gray-700" />
          <div className="bg-gray-50 dark:bg-gray-800 p-6 rounded-b-2xl">
            <CorrectionRequirementForm
              initial={correctionRequirement}
              onSave={(data: CorrectionRequirement) => {
                setCorrectionRequirement(data);
                setOpenCorrectionModal(false);
              }}
              onCancel={() => setOpenCorrectionModal(false)}
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
} 