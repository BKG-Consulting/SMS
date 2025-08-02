"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  FileText, 
  Target, 
  Users, 
  Calendar, 
  CheckCircle, 
  AlertCircle, 
  Loader2, 
  ArrowRight, 
  ArrowLeft,
  Info,
  Lightbulb
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";

interface AuditProgramFormData {
  title: string;
  objectives: string;
}

interface AuditProgramFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: AuditProgramFormData) => Promise<void>;
  loading?: boolean;
}

interface ValidationErrors {
  title?: string;
  objectives?: string;
}

interface Step {
  id: number;
  title: string;
  description: string;
  icon: React.ComponentType<any>;
}

const STEPS: Step[] = [
  {
    id: 1,
    title: "Program Details",
    description: "Define the basic information for your audit program",
    icon: FileText
  },
  {
    id: 2,
    title: "Objectives & Scope",
    description: "Set clear objectives and define the scope of audits",
    icon: Target
  },
  {
    id: 3,
    title: "Review & Create",
    description: "Review your program details and create the program",
    icon: CheckCircle
  }
];

export function AuditProgramFormModal({ isOpen, onClose, onSubmit, loading = false }: AuditProgramFormModalProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState<AuditProgramFormData>({
    title: "",
    objectives: "",
  });
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationAttempted, setValidationAttempted] = useState(false);

  const handleInputChange = (field: keyof AuditProgramFormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  const validateStep = (step: number): boolean => {
    const newErrors: ValidationErrors = {};

    if (step >= 1) {
      if (!formData.title.trim()) {
        newErrors.title = "Program title is required";
      } else if (formData.title.trim().length < 5) {
        newErrors.title = "Title must be at least 5 characters long";
      } else if (formData.title.trim().length > 100) {
        newErrors.title = "Title must be less than 100 characters";
      }
    }

    if (step >= 2) {
      if (!formData.objectives.trim()) {
        newErrors.objectives = "Program objectives are required";
      } else if (formData.objectives.trim().length < 20) {
        newErrors.objectives = "Objectives must be at least 20 characters long";
      } else if (formData.objectives.trim().length > 1000) {
        newErrors.objectives = "Objectives must be less than 1000 characters";
      }
    }

    setErrors(newErrors);
    setValidationAttempted(true);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      if (currentStep < STEPS.length) {
        setCurrentStep(currentStep + 1);
        setValidationAttempted(false);
      }
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
      setValidationAttempted(false);
    }
  };

  const handleSubmit = async () => {
    if (!validateStep(currentStep)) return;

    try {
      setIsSubmitting(true);
      
      // Show loading toast
      const loadingToastId = toast.loading('Creating audit program...', {
        description: 'Please wait while we set up your program'
      });

      await onSubmit(formData);
      
      // Dismiss loading toast and show success
      toast.dismiss(loadingToastId);
      toast.success('Audit Program Created Successfully!', {
        description: 'Your program is now ready for audit creation',
        duration: 5000
      });

      // Reset form on success
      setFormData({ title: "", objectives: "" });
      setErrors({});
      setCurrentStep(1);
      setValidationAttempted(false);
    } catch (error: any) {
      // Error handling is done by parent component, but we can add additional feedback
      console.error('Form submission error:', error);
      
      toast.error('Failed to create audit program', {
        description: error.message || 'Please check your input and try again',
        duration: 6000
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      setFormData({ title: "", objectives: "" });
      setErrors({});
      setCurrentStep(1);
      setValidationAttempted(false);
      onClose();
    }
  };

  const progress = (currentStep / STEPS.length) * 100;
  const isLastStep = currentStep === STEPS.length;
  
  // Separate validation for Next button (current step only) and Create button (all steps)
  const canProceedToNext = () => {
    switch (currentStep) {
      case 1:
        return formData.title.trim().length >= 5 && formData.title.trim().length <= 100;
      case 2:
        return formData.objectives.trim().length >= 20 && formData.objectives.trim().length <= 1000;
      default:
        return false;
    }
  };
  
  const canCreateProgram = formData.title.trim() && formData.objectives.trim() && 
    formData.title.trim().length >= 5 && formData.title.trim().length <= 100 &&
    formData.objectives.trim().length >= 20 && formData.objectives.trim().length <= 1000;

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="space-y-6"
          >
            <div className="space-y-4">
              <div>
                <Label htmlFor="title" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Program Title *
                </Label>
                <Input
                  id="title"
                  placeholder="e.g., QMS Internal Audit Program 2024"
                  value={formData.title}
                  onChange={(e) => handleInputChange('title', e.target.value)}
                  className={`mt-1 ${errors.title ? 'border-red-500 focus:border-red-500' : ''}`}
                  disabled={isSubmitting}
                />
                {errors.title && (
                  <motion.p
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-sm text-red-600 mt-1 flex items-center gap-1"
                  >
                    <AlertCircle className="h-3 w-3" />
                    {errors.title}
                  </motion.p>
                )}
                <p className="text-xs text-gray-500 mt-1">
                  Choose a clear, descriptive title that identifies the audit program
                </p>
              </div>
            </div>

            <Card className="bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <Lightbulb className="h-5 w-5 text-blue-600 mt-0.5" />
                  <div>
                    <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-1">
                      Tips for a Good Title
                    </h4>
                    <ul className="text-sm text-blue-700 dark:text-blue-300 space-y-1">
                      <li>• Include the year or period</li>
                      <li>• Specify the type of audit (Internal, External, etc.)</li>
                      <li>• Keep it concise but descriptive</li>
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        );

      case 2:
        return (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="space-y-6"
          >
            <div className="space-y-4">
              <div>
                <Label htmlFor="objectives" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Program Objectives *
                </Label>
                <Textarea
                  id="objectives"
                  placeholder="Describe the main objectives of this audit program..."
                  value={formData.objectives}
                  onChange={(e) => handleInputChange('objectives', e.target.value)}
                  className={`mt-1 min-h-[120px] ${errors.objectives ? 'border-red-500 focus:border-red-500' : ''}`}
                  disabled={isSubmitting}
                />
                {errors.objectives && (
                  <motion.p
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-sm text-red-600 mt-1 flex items-center gap-1"
                  >
                    <AlertCircle className="h-3 w-3" />
                    {errors.objectives}
                  </motion.p>
                )}
                <p className="text-xs text-gray-500 mt-1">
                  {formData.objectives.length}/1000 characters
                </p>
              </div>
            </div>

            <Card className="bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-800">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <Target className="h-5 w-5 text-green-600 mt-0.5" />
                  <div>
                    <h4 className="font-medium text-green-900 dark:text-green-100 mb-1">
                      What to Include in Objectives
                    </h4>
                    <ul className="text-sm text-green-700 dark:text-green-300 space-y-1">
                      <li>• Compliance verification goals</li>
                      <li>• Process improvement objectives</li>
                      <li>• Risk assessment targets</li>
                      <li>• Quality management system evaluation</li>
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        );

      case 3:
        return (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="space-y-6"
          >
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Review Your Audit Program</CardTitle>
                <CardDescription>
                  Please review the details below before creating your audit program
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium text-gray-500">Program Title</Label>
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100 mt-1">
                      {formData.title}
                    </p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-500">Status</Label>
                    <Badge variant="secondary" className="mt-1">
                      Draft
                    </Badge>
                  </div>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-500">Objectives</Label>
                  <p className="text-sm text-gray-700 dark:text-gray-300 mt-1 whitespace-pre-wrap">
                    {formData.objectives}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <Info className="h-5 w-5 text-amber-600 mt-0.5" />
                  <div>
                    <h4 className="font-medium text-amber-900 dark:text-amber-100 mb-1">
                      Next Steps After Creation
                    </h4>
                    <ul className="text-sm text-amber-700 dark:text-amber-300 space-y-1">
                      <li>• Add individual audits to this program</li>
                      <li>• Assign team members and leaders</li>
                      <li>• Schedule planning meetings</li>
                      <li>• Commit for approval when ready</li>
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        );

      default:
        return null;
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl flex items-center gap-2">
            <FileText className="h-5 w-5 text-blue-600" />
            Create New Audit Program
          </DialogTitle>
          <DialogDescription>
            Set up a new audit program with clear objectives and scope
          </DialogDescription>
        </DialogHeader>

        {/* Progress Bar */}
        <div className="space-y-4">
          <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-400">
            <span>Step {currentStep} of {STEPS.length}</span>
            <span>{Math.round(progress)}% Complete</span>
          </div>
          <Progress value={progress} className="h-2" />
          
          {/* Step Indicators */}
          <div className="flex items-center justify-between">
            {STEPS.map((step, index) => {
              const isActive = currentStep === step.id;
              const isCompleted = currentStep > step.id;
              const Icon = step.icon;
              
              return (
                <div key={step.id} className="flex items-center">
                  <div className={`flex items-center justify-center w-8 h-8 rounded-full border-2 ${
                    isCompleted 
                      ? 'bg-green-500 border-green-500 text-white' 
                      : isActive 
                        ? 'bg-blue-500 border-blue-500 text-white' 
                        : 'bg-gray-100 border-gray-300 text-gray-500 dark:bg-gray-700 dark:border-gray-600'
                  }`}>
                    {isCompleted ? (
                      <CheckCircle className="h-4 w-4" />
                    ) : (
                      <Icon className="h-4 w-4" />
                    )}
                  </div>
                  {index < STEPS.length - 1 && (
                    <div className={`w-12 h-0.5 mx-2 ${
                      isCompleted ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-600'
                    }`} />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Step Content */}
        <div className="py-6">
          <AnimatePresence mode="wait">
            {renderStepContent()}
          </AnimatePresence>
        </div>

        {/* Navigation Buttons */}
        <div className="flex items-center justify-between pt-4 border-t">
          <Button
            type="button"
            variant="outline"
            onClick={handlePrevious}
            disabled={currentStep === 1 || isSubmitting}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Previous
          </Button>

          <div className="flex items-center gap-2">
            {!isLastStep ? (
              <Button
                type="button"
                onClick={handleNext}
                disabled={!canProceedToNext() || isSubmitting}
                className="flex items-center gap-2"
              >
                Next
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button
                type="button"
                onClick={handleSubmit}
                disabled={isSubmitting || !canCreateProgram}
                className="flex items-center gap-2 bg-green-600 hover:bg-green-700"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <CheckCircle className="h-4 w-4" />
                    Create Program
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
} 