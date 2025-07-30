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
  Clock,
  ChevronRight,
  Building2,
  ClipboardList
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
  { id: 1, title: 'Basic Information', icon: Info, component: AuditPlanBasicInfo, description: 'Core audit details and context' },
  { id: 2, title: 'Objectives', icon: Target, component: AuditPlanObjectives, description: 'What we aim to achieve' },
  { id: 3, title: 'Scope', icon: FileText, component: AuditPlanScope, description: 'Areas and processes to audit' },
  { id: 4, title: 'Criteria', icon: Settings, component: AuditPlanCriteria, description: 'Standards and benchmarks' },
  { id: 5, title: 'Methods', icon: Target, component: AuditPlanMethods, description: 'How we will conduct the audit' },
  { id: 6, title: 'Schedule', icon: Calendar, component: AuditPlanSchedule, description: 'Timeline and milestones' },
  { id: 7, title: 'Review & Submit', icon: CheckCircle, component: AuditPlanReview, description: 'Final review and submission' }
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
    } catch (error: any) {
      toast.error(error.message || 'Failed to create audit plan');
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
          <Card className="w-full">
            <CardContent className="flex flex-col items-center justify-center py-16">
              <div className="relative">
                <div className="w-16 h-16 border-4 border-slate-200 border-t-blue-600 rounded-full animate-spin"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <Building2 className="h-8 w-8 text-blue-600" />
                </div>
              </div>
              <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mt-6 mb-2">Loading Audit Information</h2>
              <p className="text-slate-600 dark:text-slate-400 text-center max-w-md">
                Please wait while we load the audit details and prepare your workspace...
              </p>
          </CardContent>
        </Card>
        </div>
      </div>
    );
  }

  if (contextError) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <Card className="w-full">
            <CardContent className="flex flex-col items-center justify-center py-16">
              <div className="w-16 h-16 bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center mb-6">
                <AlertCircle className="h-8 w-8 text-red-600 dark:text-red-400" />
              </div>
              <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mb-2">Error Loading Data</h2>
              <p className="text-slate-600 dark:text-slate-400 mb-6 text-center max-w-md">{contextError}</p>
              <Button 
                onClick={() => loadContext(auditId, programId, accessToken)}
                className="bg-blue-600 hover:bg-blue-700"
              >
              Try Again
            </Button>
          </CardContent>
        </Card>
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
              <Card className="border border-slate-200/60 shadow-sm bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
                <CardHeader className="pb-4">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                      Audit Plan Progress
                    </CardTitle>
                    <Badge variant="outline" className="text-xs">
                      {completedSteps}/{totalSteps}
                    </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Progress Bar */}
                <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600 dark:text-slate-400">Progress</span>
                      <span className="font-medium text-slate-900 dark:text-slate-100">{Math.round(progress)}%</span>
                    </div>
                  <Progress value={progress} className="h-2" />
                </div>

                  {/* Current Step Info */}
                  <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
                        <span className="text-white text-sm font-medium">{currentStep}</span>
                      </div>
                      <div>
                        <h4 className="font-semibold text-blue-900 dark:text-blue-100">
                          {STEPS[currentStep - 1]?.title}
                        </h4>
                        <p className="text-xs text-blue-700 dark:text-blue-300">
                          {STEPS[currentStep - 1]?.description}
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Steps Navigation */}
              <Card className="border border-slate-200/60 shadow-sm bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Plan Sections
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {visibleSteps.map((step) => {
                    const isActive = step.id === currentStep;
                    const isCompleted = stepCompletion[step.id];
                      const isAccessible = step.id <= currentStep || stepCompletion[step.id];
                    const Icon = step.icon;

                    return (
                      <div
                        key={step.id}
                          className={`group relative flex items-center gap-3 p-3 rounded-lg transition-all duration-200 ${
                          isActive
                              ? 'bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800'
                            : isCompleted
                              ? 'bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800'
                              : isAccessible
                              ? 'bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700/50 cursor-pointer'
                              : 'bg-slate-50/50 dark:bg-slate-800/30 border border-slate-200/50 dark:border-slate-700/50 opacity-60'
                          }`}
                          onClick={isAccessible ? () => setStep(step.id) : undefined}
                      >
                        <div className="flex-shrink-0">
                          {isCompleted ? (
                              <div className="w-6 h-6 bg-green-600 rounded-full flex items-center justify-center">
                                <CheckCircle className="h-4 w-4 text-white" />
                              </div>
                          ) : isActive ? (
                              <div className="w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center">
                                <Icon className="h-4 w-4 text-white" />
                              </div>
                          ) : (
                              <div className="w-6 h-6 bg-slate-300 dark:bg-slate-600 rounded-full flex items-center justify-center">
                                <Icon className="h-4 w-4 text-slate-600 dark:text-slate-400" />
                              </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm font-medium ${
                              isActive 
                                ? 'text-blue-900 dark:text-blue-100' 
                                : isCompleted 
                                ? 'text-green-900 dark:text-green-100' 
                                : isAccessible
                                ? 'text-slate-700 dark:text-slate-300'
                                : 'text-slate-500 dark:text-slate-500'
                          }`}>
                            {step.title}
                          </p>
                            {isActive && (
                              <p className="text-xs text-blue-700 dark:text-blue-300 mt-1">
                                {step.description}
                              </p>
                            )}
                        </div>
                          {isAccessible && !isActive && (
                            <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300" />
                          )}
                      </div>
                    );
                  })}
                </div>
                </CardContent>
              </Card>

                {/* Auto-save Status */}
              <Card className="border border-slate-200/60 shadow-sm bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
                <CardContent className="py-3">
                  <div className="flex items-center gap-2 text-xs">
                    {autoSaveStatus === 'saving' && <Loader2 className="h-3 w-3 animate-spin text-blue-600" />}
                    {autoSaveStatus === 'saved' && <CheckCircle className="h-3 w-3 text-green-500" />}
                    {autoSaveStatus === 'error' && <AlertCircle className="h-3 w-3 text-red-500" />}
                    <span className="text-slate-600 dark:text-slate-400">
                      {autoSaveStatus === 'saving' && 'Saving draft...'}
                      {autoSaveStatus === 'saved' && 'Draft saved'}
                      {autoSaveStatus === 'error' && 'Save failed'}
                    </span>
                </div>
              </CardContent>
            </Card>
            </div>
          </div>

          {/* Main Content */}
          <div className="xl:col-span-3">
            <Card className="border border-slate-200/60 shadow-sm bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
              <CardHeader className="pb-6">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                        {(() => {
                          const IconComponent = STEPS[currentStep - 1]?.icon;
                          return IconComponent ? <IconComponent className="h-5 w-5 text-white" /> : null;
                        })()}
                      </div>
                  <div>
                        <CardTitle className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                      {STEPS[currentStep - 1]?.title}
                    </CardTitle>
                        <p className="text-slate-600 dark:text-slate-400">
                          {STEPS[currentStep - 1]?.description}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs">
                      Step {currentStep} of {totalSteps}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="min-h-[600px] pb-8">
                {CurrentStepComponent && <CurrentStepComponent />}
              </CardContent>
            </Card>

            {/* Navigation Footer */}
            <div className="mt-8 flex items-center justify-between">
              <Button
                variant="outline"
                onClick={onCancel}
                disabled={isSubmitting}
                className="flex items-center gap-2 border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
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
                    className="flex items-center gap-2 border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Previous
                  </Button>
                )}

                {currentStep < totalSteps ? (
                  <Button
                    onClick={handleNext}
                    disabled={isSubmitting}
                    className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    Next
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button
                    onClick={handleSubmit}
                    disabled={isSubmitting}
                    className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white"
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