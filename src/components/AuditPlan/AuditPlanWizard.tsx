import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { 
  ArrowLeft, 
  ArrowRight, 
  CheckCircle, 
  Circle, 
  Save, 
  Loader2,
  AlertCircle,
  Info,
  Users,
  Calendar,
  Target,
  FileText,
  Settings,
  Clock
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuditPlanStore, AuditPlanFormData } from '@/store/auditPlanStore';
import { AuditPlanContext } from '@/store/auditPlanStore';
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

const STEPS = [
  { id: 1, title: 'Basic Information', icon: Info, component: AuditPlanBasicInfo },
  { id: 2, title: 'Objectives', icon: Target, component: AuditPlanObjectives },
  { id: 3, title: 'Scope', icon: FileText, component: AuditPlanScope },
  { id: 4, title: 'Criteria', icon: Settings, component: AuditPlanCriteria },
  { id: 5, title: 'Methods', icon: Target, component: AuditPlanMethods },
  { id: 6, title: 'Schedule', icon: Calendar, component: AuditPlanSchedule },
  { id: 7, title: 'Review & Submit', icon: CheckCircle, component: AuditPlanReview }
];

export const AuditPlanWizard: React.FC<AuditPlanWizardProps> = ({
  auditId,
  programId,
  accessToken,
  onComplete,
  onCancel
}) => {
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

  // Handle step navigation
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
      clearDraft(auditId);
      toast.success('Audit plan created successfully!');
      onComplete(plan);
    } catch (error: any) {
      toast.error(error.message || 'Failed to create audit plan');
    }
  };

  // Calculate progress
  const progress = (currentStep / totalSteps) * 100;
  const completedSteps = Object.values(stepCompletion).filter(Boolean).length;

  if (contextLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
        <Card className="w-full max-w-2xl">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Loader2 className="h-12 w-12 animate-spin text-blue-600 mb-4" />
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Loading Audit Information</h2>
            <p className="text-gray-600">Please wait while we load the audit details...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (contextError) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
        <Card className="w-full max-w-2xl">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <AlertCircle className="h-12 w-12 text-red-500 mb-4" />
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <AuditPlanHeader context={context} />
      
      {/* Team Section */}
      <AuditPlanTeamSection context={context} />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar - Progress */}
          <div className="lg:col-span-1">
            <Card className="sticky top-8">
              <CardHeader>
                <CardTitle className="text-lg font-semibold">Progress</CardTitle>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <span>Step {currentStep} of {totalSteps}</span>
                  <Badge variant="secondary">{completedSteps} completed</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Progress Bar */}
                <div className="space-y-2">
                  <Progress value={progress} className="h-2" />
                  <p className="text-xs text-gray-500">{Math.round(progress)}% complete</p>
                </div>

                {/* Steps List */}
                <div className="space-y-3">
                  {STEPS.map((step) => {
                    const isActive = step.id === currentStep;
                    const isCompleted = stepCompletion[step.id];
                    const Icon = step.icon;

                    return (
                      <div
                        key={step.id}
                        className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors ${
                          isActive
                            ? 'bg-blue-50 border border-blue-200'
                            : isCompleted
                            ? 'bg-green-50 border border-green-200'
                            : 'bg-gray-50 border border-gray-200 hover:bg-gray-100'
                        }`}
                        onClick={() => setStep(step.id)}
                      >
                        <div className="flex-shrink-0">
                          {isCompleted ? (
                            <CheckCircle className="h-5 w-5 text-green-600" />
                          ) : isActive ? (
                            <Icon className="h-5 w-5 text-blue-600" />
                          ) : (
                            <Circle className="h-5 w-5 text-gray-400" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm font-medium ${
                            isActive ? 'text-blue-900' : isCompleted ? 'text-green-900' : 'text-gray-700'
                          }`}>
                            {step.title}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Auto-save Status */}
                <div className="pt-4 border-t border-gray-200">
                  <div className="flex items-center gap-2 text-xs text-gray-500">
                    {autoSaveStatus === 'saving' && <Loader2 className="h-3 w-3 animate-spin" />}
                    {autoSaveStatus === 'saved' && <CheckCircle className="h-3 w-3 text-green-500" />}
                    {autoSaveStatus === 'error' && <AlertCircle className="h-3 w-3 text-red-500" />}
                    <span>
                      {autoSaveStatus === 'saving' && 'Saving...'}
                      {autoSaveStatus === 'saved' && 'Auto-saved'}
                      {autoSaveStatus === 'error' && 'Save failed'}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-2xl font-bold text-gray-900">
                      {STEPS[currentStep - 1]?.title}
                    </CardTitle>
                    <p className="text-gray-600 mt-1">
                      {currentStep === 1 && 'Provide basic information about the audit plan'}
                      {currentStep === 2 && 'Define the objectives of this audit'}
                      {currentStep === 3 && 'Specify the scope and areas to be audited'}
                      {currentStep === 4 && 'Define the criteria and standards for evaluation'}
                      {currentStep === 5 && 'Outline the methods and approaches to be used'}
                      {currentStep === 6 && 'Set the schedule and timeline for the audit'}
                      {currentStep === 7 && 'Review all information before submitting'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs">
                      Step {currentStep} of {totalSteps}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="min-h-[500px]">
                {CurrentStepComponent && <CurrentStepComponent />}
              </CardContent>
            </Card>

            {/* Navigation Footer */}
            <div className="mt-6 flex items-center justify-between">
              <Button
                variant="outline"
                onClick={onCancel}
                disabled={isSubmitting}
                className="flex items-center gap-2"
              >
                <ArrowLeft className="h-4 w-4" />
                Cancel
              </Button>

              <div className="flex items-center gap-3">
                {currentStep > 1 && (
                  <Button
                    variant="outline"
                    onClick={handlePrevious}
                    disabled={isSubmitting}
                    className="flex items-center gap-2"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Previous
                  </Button>
                )}

                {currentStep < totalSteps ? (
                  <Button
                    onClick={handleNext}
                    disabled={isSubmitting}
                    className="flex items-center gap-2"
                  >
                    Next
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button
                    onClick={handleSubmit}
                    disabled={isSubmitting}
                    className="flex items-center gap-2 bg-green-600 hover:bg-green-700"
                  >
                    {isSubmitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle className="h-4 w-4" />
                    )}
                    {isSubmitting ? 'Creating Plan...' : 'Create Audit Plan'}
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}; 