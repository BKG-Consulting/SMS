import React, { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { useAuditPlanStore } from '@/store/auditPlanStore';
import { AuditPlanHeader } from './AuditPlanHeader';
import { AuditPlanTeamSection } from './AuditPlanTeamSection';
import { AuditPlanBasicInfo } from './steps/AuditPlanBasicInfo';
import { AuditPlanObjectives } from './steps/AuditPlanObjectives';
import { AuditPlanScope } from './steps/AuditPlanScope';
import { AuditPlanCriteria } from './steps/AuditPlanCriteria';
import { AuditPlanMethods } from './steps/AuditPlanMethods';
import { AuditPlanSchedule } from './steps/AuditPlanSchedule';
import { AuditPlanReview } from './steps/AuditPlanReview';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AlertCircle } from 'lucide-react';

interface AuditPlanWizardProps {
  auditId: string;
  programId: string;
  accessToken: string;
  onComplete: (plan: any) => void;
  onCancel: () => void;
}

// Define a type for wizard steps
interface WizardStep {
  id: number;
  title: string;
  component: React.FC<any>;
  icon?: React.FC<any>;
  description?: string;
}

const STEPS: WizardStep[] = [
  { id: 1, title: 'Basic Information', component: AuditPlanBasicInfo },
  { id: 2, title: 'Objectives', component: AuditPlanObjectives },
  { id: 3, title: 'Scope', component: AuditPlanScope },
  { id: 4, title: 'Criteria', component: AuditPlanCriteria },
  { id: 5, title: 'Methods', component: AuditPlanMethods },
  { id: 6, title: 'Schedule', component: AuditPlanSchedule },
  { id: 7, title: 'Review & Submit', component: AuditPlanReview }
];

// Utility to strip HTML tags and decode HTML entities
function stripHtml(html: string): string {
  if (!html) return "";
  // Remove tags
  let text = html.replace(/<[^>]+>/g, ' ');
  // Decode HTML entities (basic)
  const textarea = typeof window !== "undefined" ? document.createElement("textarea") : null;
  if (textarea) {
    textarea.innerHTML = text;
    text = textarea.value;
  }
  // Collapse whitespace
  return text.replace(/\s+/g, ' ').trim();
}

export function AuditPlanWizard({
  auditId,
  programId,
  accessToken,
  onComplete,
  onCancel
}: AuditPlanWizardProps) {
  const {
    context,
    contextLoading,
    contextError,
    currentStep,
    totalSteps,
    stepCompletion,
    isDirty,
    isSubmitting,
    loadContext,
    setStep,
    markStepComplete,
    submitPlan,
    saveDraft,
    clearDraft
  } = useAuditPlanStore();

  const [autoSaveStatus, setAutoSaveStatus] = useState<'saved' | 'saving' | 'error'>('saved');
  const [showCommit, setShowCommit] = useState(false);

  // Debug: log showCommit state changes
  useEffect(() => {
    console.log("showCommit state changed:", showCommit);
  }, [showCommit]);

  // Load context on mount
  useEffect(() => {
    loadContext(auditId, programId, accessToken);
  }, [auditId, programId, accessToken, loadContext]);

  // Auto-save effect
  useEffect(() => {
    if (!isDirty || !context?.audit?.id) return;

    const timeoutId = setTimeout(() => {
      setAutoSaveStatus('saving');
      try {
        saveDraft(context.audit.id);
        setAutoSaveStatus('saved');
      } catch (error) {
        setAutoSaveStatus('error');
      }
    }, 2000);

    return () => clearTimeout(timeoutId);
  }, [isDirty, context?.audit?.id, saveDraft]);

  const handleNext = () => {
    if (currentStep < totalSteps) {
      markStepComplete(currentStep, true);
      setStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setStep(currentStep - 1);
    }
  };

  const handleSubmit = async () => {
    try {
      const plan = await submitPlan(auditId, accessToken);
      toast.success('Audit plan saved successfully!');
      
      // After successful save, redirect to timetable page to complete the timetable
      const planId = (plan as any)?.id || (plan as any)?.auditPlan?.id;
      if (planId && programId) {
        toast.success('Please complete the timetable before submitting for approval.');
        // Navigate to timetable page to add timetable
        window.location.href = `/audits/${programId}/${auditId}/timetable?planId=${planId}`;
      } else {
        onComplete(plan);
      }
    } catch (error: any) {
      const message = error?.message || 'Failed to create audit plan';
      // Surface server message more clearly
      toast.error(message);
    }
  };

  // Check if timetable exists and is valid
  const hasValidTimetable = () => {
    const { formData } = useAuditPlanStore.getState();
    const timetable = formData.timetable;
    return Array.isArray(timetable) && timetable.length > 0 && 
           timetable.every((item: any) => item && item.activity && item.startDate && item.endDate && item.responsible);
  };

  // Check if we should show the commit button (only after timetable is complete)
  const canCommit = () => {
    return hasValidTimetable();
  };

  // Calculate progress
  const progress = (currentStep / totalSteps) * 100;
  const completedSteps = Object.values(stepCompletion).filter(Boolean).length;

  // Get visible steps (current, completed, and next 2)
  const getVisibleSteps = () => {
    const steps = [];
    for (let i = 1; i <= totalSteps; i++) {
      if (i <= currentStep || stepCompletion[i] || i <= currentStep + 2) {
        steps.push(STEPS[i - 1]);
      }
    }
    return steps;
  };

  if (contextLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center py-12">
          <div className="flex items-center gap-3">
            <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
            <span className="text-gray-600">Loading audit information...</span>
          </div>
        </div>
      </div>
    );
  }

  if (contextError) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card>
          <CardContent className="p-8 text-center">
            <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Error Loading Data</h2>
            <p className="text-gray-600 mb-4">{contextError}</p>
            <Button onClick={() => loadContext(auditId, programId, accessToken)}>
              Try Again
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!context) {
    return null;
  }

  const CurrentStepComponent = STEPS[currentStep - 1]?.component;
  const visibleSteps = getVisibleSteps();

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Create Audit Plan</h1>
          <p className="text-gray-600 mt-2">
            Step {currentStep} of {totalSteps}: {STEPS[currentStep - 1]?.title}
          </p>
        </div>

        {/* Progress Bar */}
        <div className="mb-8">
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${(currentStep / totalSteps) * 100}%` }}
            />
          </div>
          <div className="flex justify-between text-sm text-gray-600 mt-2">
            <span>Step {currentStep} of {totalSteps}</span>
            <span>{Math.round((currentStep / totalSteps) * 100)}% Complete</span>
          </div>
        </div>

        {/* Main Content */}
        <Card>
          <CardContent className="p-6">
            <div className="mb-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-2">
                {STEPS[currentStep - 1]?.title}
              </h2>
              {STEPS[currentStep - 1]?.description && (
                <p className="text-gray-600">
                  {STEPS[currentStep - 1]?.description}
                </p>
              )}
            </div>
            
            <div className="min-h-[600px] pb-8">
              {CurrentStepComponent && <CurrentStepComponent />}
            </div>

            {/* Navigation Footer */}
            <div className="mt-8 flex items-center justify-between">
              <Button
                variant="outline"
                onClick={onCancel}
                disabled={isSubmitting}
              >
                Cancel
              </Button>

              <div className="flex items-center gap-3">
                {currentStep > 1 && (
                  <Button
                    variant="outline"
                    onClick={handlePrevious}
                    disabled={isSubmitting}
                  >
                    Previous
                  </Button>
                )}

                {currentStep < totalSteps ? (
                  <Button
                    onClick={handleNext}
                    disabled={isSubmitting}
                  >
                    Next
                  </Button>
                ) : (
                  <>
                    {/* Always show Save Plan button on final step */}
                    <Button
                      onClick={handleSubmit}
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? 'Saving...' : 'Save Plan & Continue to Timetable'}
                    </Button>
                  </>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};