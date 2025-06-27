"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, FileText, Target, Users, Clock, CheckCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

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

const steps = [
  {
    id: 1,
    title: "Program Details",
    description: "Define the audit program title and objectives",
    icon: FileText,
  },
  {
    id: 2,
    title: "Audit Planning",
    description: "Create audits for the program",
    icon: Target,
  },
  {
    id: 3,
    title: "Team Assignment",
    description: "Assign team leaders and members",
    icon: Users,
  },
  {
    id: 4,
    title: "Schedule & Dates",
    description: "Set audit dates and timelines",
    icon: Calendar,
  },
  {
    id: 5,
    title: "Review & Commit",
    description: "Review and commit for approval",
    icon: CheckCircle,
  },
];

export function AuditProgramFormModal({ isOpen, onClose, onSubmit, loading = false }: AuditProgramFormModalProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState<AuditProgramFormData>({
    title: "",
    objectives: "",
  });

  const handleInputChange = (field: keyof AuditProgramFormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleNext = () => {
    if (currentStep < steps.length) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSubmit = async () => {
    if (formData.title.trim() && formData.objectives.trim()) {
      await onSubmit(formData);
    }
  };

  const isStepValid = () => {
    switch (currentStep) {
      case 1:
        return formData.title.trim() && formData.objectives.trim();
      case 2:
        return true; // Will be validated in audit creation step
      case 3:
        return true; // Will be validated in team assignment step
      case 4:
        return true; // Will be validated in scheduling step
      case 5:
        return true; // Final review step
      default:
        return false;
    }
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <div className="space-y-4">
              <div>
                <Label htmlFor="title" className="text-sm font-medium">
                  Audit Program Title *
                </Label>
                <Input
                  id="title"
                  placeholder="e.g., QMS Internal Audit Program 2024"
                  value={formData.title}
                  onChange={(e) => handleInputChange("title", e.target.value)}
                  className="mt-1"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Provide a clear, descriptive title for the audit program
                </p>
              </div>

              <div>
                <Label htmlFor="objectives" className="text-sm font-medium">
                  Program Objectives *
                </Label>
                <Textarea
                  id="objectives"
                  placeholder="Describe the main objectives and goals of this audit program..."
                  value={formData.objectives}
                  onChange={(e) => handleInputChange("objectives", e.target.value)}
                  className="mt-1 min-h-[120px]"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Explain what this audit program aims to achieve
                </p>
              </div>
            </div>

            <div className="bg-blue-50 p-4 rounded-lg">
              <h4 className="font-medium text-blue-900 mb-2">💡 Tips for Effective Audit Programs</h4>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>• Align objectives with organizational goals and compliance requirements</li>
                <li>• Consider risk-based approach for audit planning</li>
                <li>• Include both internal and external audit requirements</li>
                <li>• Plan for continuous improvement and follow-up actions</li>
              </ul>
            </div>
          </motion.div>
        );

      case 2:
        return (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <div className="text-center py-8">
              <Target className="h-12 w-12 text-blue-600 mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Audit Planning</h3>
              <p className="text-gray-600 mb-6">
                After creating the program, you'll be able to add individual audits with detailed planning.
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">Audit Types</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="space-y-2">
                      <Badge variant="outline">First Internal Audit</Badge>
                      <Badge variant="outline">Second Internal Audit</Badge>
                      <Badge variant="outline">Surveillance Audit</Badge>
                      <Badge variant="outline">Recertification Audit</Badge>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">Planning Elements</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center gap-2">
                        <CheckCircle className="h-4 w-4 text-green-600" />
                        <span>Scope & Objectives</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle className="h-4 w-4 text-green-600" />
                        <span>Audit Criteria</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle className="h-4 w-4 text-green-600" />
                        <span>Methods & Procedures</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </motion.div>
        );

      case 3:
        return (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <div className="text-center py-8">
              <Users className="h-12 w-12 text-green-600 mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Team Assignment</h3>
              <p className="text-gray-600 mb-6">
                Assign qualified team leaders and members for each audit in the program.
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">Team Leader</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center gap-2">
                        <CheckCircle className="h-4 w-4 text-green-600" />
                        <span>Lead Auditor qualification</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle className="h-4 w-4 text-green-600" />
                        <span>Experience in audit type</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle className="h-4 w-4 text-green-600" />
                        <span>Conflict of interest check</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">Team Members</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center gap-2">
                        <CheckCircle className="h-4 w-4 text-green-600" />
                        <span>Technical expertise</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle className="h-4 w-4 text-green-600" />
                        <span>Audit training</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle className="h-4 w-4 text-green-600" />
                        <span>Availability confirmation</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </motion.div>
        );

      case 4:
        return (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <div className="text-center py-8">
              <Calendar className="h-12 w-12 text-orange-600 mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Schedule & Dates</h3>
              <p className="text-gray-600 mb-6">
                Set important dates for each audit including team appointments and management review.
              </p>
              
              <div className="grid grid-cols-1 gap-4 text-left">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">Key Dates to Schedule</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="space-y-3 text-sm">
                      <div className="flex items-center gap-3">
                        <Clock className="h-4 w-4 text-blue-600" />
                        <div>
                          <div className="font-medium">Audit Dates</div>
                          <div className="text-gray-500">Start and end dates for each audit</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Users className="h-4 w-4 text-green-600" />
                        <div>
                          <div className="font-medium">Team Leader Appointment</div>
                          <div className="text-gray-500">When team leader is assigned</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Users className="h-4 w-4 text-purple-600" />
                        <div>
                          <div className="font-medium">Team Members Appointment</div>
                          <div className="text-gray-500">When team members are assigned</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <CheckCircle className="h-4 w-4 text-orange-600" />
                        <div>
                          <div className="font-medium">Management Review</div>
                          <div className="text-gray-500">Management review of audit results</div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </motion.div>
        );

      case 5:
        return (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <div className="text-center py-8">
              <CheckCircle className="h-12 w-12 text-green-600 mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Review & Commit</h3>
              <p className="text-gray-600 mb-6">
                Review the complete audit program before committing for approval.
              </p>
              
              <Card className="text-left">
                <CardHeader>
                  <CardTitle className="text-lg">Program Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label className="text-sm font-medium text-gray-600">Title</Label>
                    <p className="text-sm mt-1">{formData.title}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-600">Objectives</Label>
                    <p className="text-sm mt-1">{formData.objectives}</p>
                  </div>
                  <div className="bg-yellow-50 p-4 rounded-lg">
                    <h4 className="font-medium text-yellow-900 mb-2">⚠️ Important Notes</h4>
                    <ul className="text-sm text-yellow-800 space-y-1">
                      <li>• Once committed, the program will be sent for approval</li>
                      <li>• You can still add audits after commitment but before approval</li>
                      <li>• The Principal will receive a notification for approval</li>
                      <li>• Approved programs can be executed according to the schedule</li>
                    </ul>
                  </div>
                </CardContent>
              </Card>
            </div>
          </motion.div>
        );

      default:
        return null;
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl w-full max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl">Create New Audit Program</DialogTitle>
          <DialogDescription>
            Set up a comprehensive audit program for your institution
          </DialogDescription>
        </DialogHeader>

        {/* Progress Steps */}
        <div className="mb-6">
          <div className="flex items-center justify-between">
            {steps.map((step, index) => (
              <div key={step.id} className="flex items-center">
                <div className="flex flex-col items-center">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium ${
                      currentStep >= step.id
                        ? "bg-blue-600 text-white"
                        : "bg-gray-200 text-gray-600"
                    }`}
                  >
                    {currentStep > step.id ? (
                      <CheckCircle className="h-5 w-5" />
                    ) : (
                      <step.icon className="h-5 w-5" />
                    )}
                  </div>
                  <div className="text-xs mt-2 text-center max-w-20">
                    {step.title}
                  </div>
                </div>
                {index < steps.length - 1 && (
                  <div
                    className={`w-16 h-0.5 mx-2 ${
                      currentStep > step.id ? "bg-blue-600" : "bg-gray-200"
                    }`}
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Step Content */}
        <AnimatePresence mode="wait">
          {renderStepContent()}
        </AnimatePresence>

        {/* Navigation Buttons */}
        <div className="flex justify-between pt-6 border-t">
          <Button
            variant="outline"
            onClick={handlePrevious}
            disabled={currentStep === 1}
          >
            Previous
          </Button>

          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            
            {currentStep === steps.length ? (
              <Button
                onClick={handleSubmit}
                disabled={loading || !isStepValid()}
                className="bg-green-600 hover:bg-green-700"
              >
                {loading ? "Creating..." : "Create Program"}
              </Button>
            ) : (
              <Button
                onClick={handleNext}
                disabled={!isStepValid()}
              >
                Next
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
} 