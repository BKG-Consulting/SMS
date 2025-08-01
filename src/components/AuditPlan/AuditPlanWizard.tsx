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
      toast.success('Audit plan created successfully!');
      onComplete(plan);
      setShowCommit(true); // <-- Only after successful save
      console.log("handleSubmit: setShowCommit(true)");
    } catch (error: any) {
      toast.error(error.message || 'Failed to create audit plan');
      console.log("handleSubmit: error, showCommit remains", showCommit);
    }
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
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex flex-col items-center justify-center py-16">
              <div className="relative">
                <div className="w-16 h-16 border-4 border-slate-200 border-t-blue-600 rounded-full animate-spin"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-blue-600" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M10 2a8 8 0 100 16 8 8 0 000-16zm1 13H9v-2h2v2zm0-4H9V7h2v4z" />
                  </svg>
                </div>
              </div>
              <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mt-6 mb-2">Loading Audit Information</h2>
              <p className="text-slate-600 dark:text-slate-400 text-center max-w-md">
                Please wait while we load the audit details and prepare your workspace...
              </p>
          </div>
        </div>
      </div>
    );
  }

  if (contextError) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex flex-col items-center justify-center py-16">
              <div className="w-16 h-16 bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center mb-6">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-red-600 dark:text-red-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 2a8 8 0 100 16 8 8 0 000-16zm1 11H9v-2h2v2zm0-4H9V7h2v2z" clipRule="evenodd" />
                </svg>
              </div>
              <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mb-2">Error Loading Data</h2>
              <p className="text-slate-600 dark:text-slate-400 mb-6 text-center max-w-md">{contextError}</p>
              <button 
                onClick={() => loadContext(auditId, programId, accessToken)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md"
              >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!context) {
    return null;
  }

  const CurrentStepComponent = STEPS[currentStep - 1]?.component;
  const visibleSteps = getVisibleSteps();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      {/* Header */}
      <AuditPlanHeader context={context} />
      
      {/* Team Section */}
      <AuditPlanTeamSection context={context} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 xl:grid-cols-4 gap-8">
          {/* Sidebar - Progress */}
          <div className="xl:col-span-1">
            <div className="sticky top-8 space-y-6">
              {/* Progress Overview */}
              

              {/* Steps Navigation */}
              
                {/* Auto-save Status */}
              
            </div>
          </div>

          {/* Main Content */}
          <div className="xl:col-span-3">
            <div className="border border-slate-200/60 shadow-sm bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
              
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                      {(() => {
                        const IconComponent = STEPS[currentStep - 1]?.icon;
                        return IconComponent ? <IconComponent className="h-5 w-5 text-white" /> : null;
                      })()}
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                        {STEPS[currentStep - 1]?.title}
                      </h2>
                      {/* Only render description if it exists */}
                      {STEPS[currentStep - 1]?.description && (
                        <p className="text-slate-600 dark:text-slate-400">
                          {STEPS[currentStep - 1]?.description}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs">
                    Step {currentStep} of {totalSteps}
                  </span>
                </div>
              </div>
              
              <div className="min-h-[600px] pb-8">
                {CurrentStepComponent && <CurrentStepComponent />}
              </div>
            </div>

            {/* Navigation Footer */}
            <div className="mt-8 flex items-center justify-between">
              <button
                onClick={onCancel}
                disabled={isSubmitting}
                className="px-4 py-2 border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 rounded-md"
              >
                Cancel
              </button>

              <div className="flex items-center gap-3">
                {currentStep > 1 && (
                  <button
                    onClick={handlePrevious}
                    disabled={isSubmitting}
                    className="px-4 py-2 border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 rounded-md"
                  >
                    Previous
                  </button>
                )}

                {currentStep < totalSteps ? (
                  <button
                    onClick={handleNext}
                    disabled={isSubmitting}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md"
                  >
                    Next
                  </button>
                ) : (
                  <>
                    {/* Show Save button first, then show Commit button only after a successful save */}
                    {!showCommit && (
                      <button
                        onClick={handleSubmit}
                        disabled={isSubmitting}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md"
                      >
                        {isSubmitting ? 'Saving...' : 'Save Plan'}
                      </button>
                    )}
                    {/* Commit button only appears after save */}
                    {showCommit && (
                      <>
                        {console.log("Rendering Commit for Approval button, showCommit:", showCommit)}
                        <button
                          onClick={async () => {
                            try {
                              await submitPlan(auditId, accessToken);
                              toast.success('Plan committed for approval!');
                            } catch (error: any) {
                              toast.error(error?.message || 'Failed to commit plan');
                            }
                          }}
                          disabled={isSubmitting}
                          className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-md ml-2"
                        >
                          Commit for Approval
                        </button>
                      </>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};