"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, FileText, Calendar, User, Building, Target, CheckCircle, Clock, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuditStore } from "@/store/auditStore";
import { useAuthStore } from "@/store/authStore";
import { toast } from "sonner";
import { format } from "date-fns";

// Import the existing corrective action workflow component logic
import { useNonConformityStore } from "@/store/nonConformityStore";
import { getFindingById } from "@/api/findingService";
import { getOrCreateCorrectiveActionForNonConformity } from "@/api/correctiveActionService";

export default function ContextAwareCorrectiveActionPage() {
  const router = useRouter();
  const params = useParams();
  const { currentAudit, currentProgram } = useAuditStore();
  const { user, accessToken } = useAuthStore();
  const { setSelectedNonConformity } = useNonConformityStore();
  
  const [finding, setFinding] = useState<any>(null);
  const [correctiveAction, setCorrectiveAction] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Extract params
  const programId = Array.isArray(params.programId) ? params.programId[0] : params.programId;
  const auditId = Array.isArray(params.auditId) ? params.auditId[0] : params.auditId;
  const findingId = Array.isArray(params.findingId) ? params.findingId[0] : params.findingId;

  // Helper function to determine if corrective action is completed
  const isCorrectiveActionCompleted = (correctiveAction: any) => {
    if (!correctiveAction) return false;
    
    // Check if the corrective action has reached a final state
    const finalStatuses = ['COMPLETED', 'VERIFIED', 'CLOSED'];
    if (finalStatuses.includes(correctiveAction.status)) {
      return true;
    }
    
    // Also check if all workflow steps are completed
    const hasCorrectionRequirement = !!correctiveAction.correctionRequirement;
    const hasProposedAction = !!correctiveAction.proposedAction;
    const hasAppropriatenessReview = !!correctiveAction.appropriatenessReview;
    const hasFollowUpAction = !!correctiveAction.followUpAction;
    const hasActionEffectiveness = !!correctiveAction.actionEffectiveness;
    
    // If appropriateness review is NO, we don't need follow-up and effectiveness
    const needsFollowUp = !correctiveAction.appropriatenessReview || 
                         correctiveAction.appropriatenessReview.response === 'YES';
    
    return hasCorrectionRequirement && 
           hasProposedAction && 
           hasAppropriatenessReview && 
           (!needsFollowUp || (hasFollowUpAction && hasActionEffectiveness));
  };

  // Helper function to get status badge variant
  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'COMPLETED':
      case 'VERIFIED':
      case 'CLOSED':
        return 'default';
      case 'IN_PROGRESS':
        return 'secondary';
      case 'OPEN':
      default:
        return 'outline';
    }
  };

  // Helper function to get status display text
  const getStatusDisplayText = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return 'Completed';
      case 'VERIFIED':
        return 'Verified';
      case 'CLOSED':
        return 'Closed';
      case 'IN_PROGRESS':
        return 'In Progress';
      case 'OPEN':
        return 'Open';
      default:
        return status;
    }
  };

  // Helper function to get workflow progress
  const getWorkflowProgress = (correctiveAction: any) => {
    if (!correctiveAction) return { completed: 0, total: 5, steps: [] };
    
    const steps = [
      { key: 'correctionRequirement', label: 'Correction Requirement', completed: !!correctiveAction.correctionRequirement },
      { key: 'proposedAction', label: 'Proposed Action', completed: !!correctiveAction.proposedAction },
      { key: 'appropriateness', label: 'Appropriateness Review', completed: !!correctiveAction.appropriatenessReview },
      { key: 'followUp', label: 'Follow Up Action', completed: !!correctiveAction.followUpAction },
      { key: 'effectiveness', label: 'Action Effectiveness', completed: !!correctiveAction.actionEffectiveness }
    ];
    
    const completed = steps.filter(step => step.completed).length;
    const total = steps.length;
    
    return { completed, total, steps };
  };

  // Load finding and corrective action data
  useEffect(() => {
    async function loadData() {
      if (!findingId || !accessToken) return;
      
      setLoading(true);
      setError(null);
      
      try {
        // Get finding details
        const findingResponse = await getFindingById(findingId, accessToken);
        const findingData = findingResponse.finding;
        setFinding(findingData);

        // Check if finding has non-conformity
        if (!findingData.nonConformities || findingData.nonConformities.length === 0) {
          setError("No non-conformity record found for this finding.");
          return;
        }

        const nonConformityId = findingData.nonConformities[0].id;
        
        // Set non-conformity in store for the workflow component
        setSelectedNonConformity(findingData.nonConformities[0]);

        // Get or create corrective action
        const correctiveActionResponse = await getOrCreateCorrectiveActionForNonConformity(
          nonConformityId, 
          accessToken
        );
        setCorrectiveAction(correctiveActionResponse.correctiveAction);

      } catch (err: any) {
        console.error("Failed to load corrective action data:", err);
        setError(err.message || "Failed to load corrective action data");
        toast.error("Failed to load corrective action data");
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [findingId, accessToken, setSelectedNonConformity]);

  // Handle navigation back to findings
  const handleBack = () => {
    router.push(`/audits/${programId}/${auditId}/findings`);
  };

  // Handle navigation to legacy route (for compatibility)
  const handleViewFullWorkflow = () => {
    if (finding?.nonConformities?.[0]?.id) {
      router.push(`/auditors/corrective-actions/${finding.nonConformities[0].id}`);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-slate-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#00A79D] mx-auto mb-4"></div>
              <p className="text-gray-500 dark:text-gray-400">Loading corrective action workflow...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-slate-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Card className="max-w-2xl mx-auto">
            <CardHeader>
              <CardTitle className="text-red-600">Error</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600 dark:text-gray-400 mb-4">{error}</p>
              <div className="flex gap-3">
                <Button onClick={handleBack} variant="outline">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Findings
                </Button>
                <Button onClick={() => window.location.reload()}>
                  Retry
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const isCompleted = isCorrectiveActionCompleted(correctiveAction);
  const progress = getWorkflowProgress(correctiveAction);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Breadcrumb Navigation */}
        <div className="flex items-center gap-2 mb-6 text-sm text-gray-500 dark:text-gray-400">
          <span 
            className="cursor-pointer hover:text-[#00A79D] transition-colors"
            onClick={() => router.push(`/audits/${programId}/${auditId}`)}
          >
            {currentProgram?.title || 'Audit Program'}
          </span>
          <span>›</span>
          <span 
            className="cursor-pointer hover:text-[#00A79D] transition-colors"
            onClick={() => router.push(`/audits/${programId}/${auditId}/findings`)}
          >
            Findings
          </span>
          <span>›</span>
          <span 
            className="cursor-pointer hover:text-[#00A79D] transition-colors"
            onClick={() => router.push(`/audits/${programId}/${auditId}/findings/${findingId}`)}
          >
            Finding #{finding?.findingNumber || findingId}
          </span>
          <span>›</span>
          <span className="text-[#00A79D] font-medium">Corrective Action</span>
        </div>

        {/* Header Card */}
        <Card className="mb-6 border-l-4 border-l-orange-500">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleBack}
                  className="hover:bg-gray-100 dark:hover:bg-gray-800"
                >
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Findings
                </Button>
                <div>
                  <CardTitle className="text-xl font-semibold text-gray-900 dark:text-gray-100">
                    Corrective Action Workflow
                  </CardTitle>
                  <p className="text-gray-600 dark:text-gray-400 mt-1">
                    Finding #{finding?.findingNumber} - {finding?.category || 'NON_CONFORMITY'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-200">
                  Non-Conformity
                </Badge>
                <Badge variant={getStatusBadgeVariant(correctiveAction?.status)}>
                  {getStatusDisplayText(correctiveAction?.status)}
                </Badge>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleViewFullWorkflow}
                  className="text-[#00A79D] border-[#00A79D] hover:bg-[#00A79D]/10"
                >
                  {isCompleted ? 'View Workflow' : 'View Full Workflow'}
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex items-center gap-3">
                <Building className="h-5 w-5 text-gray-400" />
                <div>
                  <p className="text-sm text-gray-500">Department</p>
                  <p className="font-medium">{finding?.department || 'N/A'}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <User className="h-5 w-5 text-gray-400" />
                <div>
                  <p className="text-sm text-gray-500">Auditee (HOD)</p>
                  <p className="font-medium">
                    {finding?.auditee || (finding?.department ? `HOD for ${finding.department} (Not Assigned)` : 'N/A')}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Calendar className="h-5 w-5 text-gray-400" />
                <div>
                  <p className="text-sm text-gray-500">Created</p>
                  <p className="font-medium">
                    {finding?.createdAt ? format(new Date(finding.createdAt), 'MMM dd, yyyy') : 'N/A'}
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Finding Details Card */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Finding Details
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Description</p>
                <p className="text-gray-900 dark:text-gray-100">{finding?.description || 'No description available'}</p>
              </div>
              {finding?.evidence && (
                <div>
                  <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Evidence</p>
                  <p className="text-gray-900 dark:text-gray-100">{finding.evidence}</p>
                </div>
              )}
              <div className="flex gap-4">
                <Badge variant={finding?.status === 'ACCEPTED' ? 'default' : 'secondary'}>
                  {finding?.status || 'PENDING'}
                </Badge>
                <Badge variant="outline">
                  {finding?.category || 'NON_CONFORMITY'}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Workflow Status Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5" />
              Corrective Action Progress
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isCompleted ? (
              <div className="text-center py-8">
                <div className="flex items-center justify-center mb-4">
                  <CheckCircle className="h-16 w-16 text-green-500" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">
                  Corrective Action Completed
                </h3>
                <p className="text-gray-600 dark:text-gray-400 mb-6">
                  This corrective action workflow has been successfully completed. All required steps have been finished.
                </p>
                <div className="flex justify-center gap-3">
                  <Button onClick={handleViewFullWorkflow} variant="outline">
                    View Completed Workflow
                  </Button>
                  <Button onClick={handleBack} variant="ghost">
                    Back to Findings
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Progress Overview */}
                <div className="text-center">
                  <div className="flex items-center justify-center mb-4">
                    <Clock className="h-12 w-12 text-blue-500" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
                    Workflow Progress
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400 mb-4">
                    {progress.completed} of {progress.total} steps completed
                  </p>
                  
                  {/* Progress Bar */}
                  <div className="w-full bg-gray-200 rounded-full h-2 mb-6">
                    <div 
                      className="bg-[#00A79D] h-2 rounded-full transition-all duration-300"
                      style={{ width: `${(progress.completed / progress.total) * 100}%` }}
                    ></div>
                  </div>
                </div>

                {/* Step Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {progress.steps.map((step, index) => (
                    <div key={step.key} className="flex items-center gap-3 p-3 rounded-lg border">
                      {step.completed ? (
                        <CheckCircle className="h-5 w-5 text-green-500 flex-shrink-0" />
                      ) : (
                        <div className="h-5 w-5 rounded-full border-2 border-gray-300 flex-shrink-0"></div>
                      )}
                      <div className="flex-1">
                        <p className={`text-sm font-medium ${step.completed ? 'text-gray-900 dark:text-gray-100' : 'text-gray-500 dark:text-gray-400'}`}>
                          {step.label}
                        </p>
                        <p className="text-xs text-gray-400">
                          {step.completed ? 'Completed' : 'Pending'}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Action Button */}
                <div className="text-center pt-4">
                  <Button onClick={handleViewFullWorkflow} className="bg-[#00A79D] hover:bg-[#008A82]">
                    {progress.completed === 0 ? 'Start Corrective Action Workflow' : 'Continue Workflow'}
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
