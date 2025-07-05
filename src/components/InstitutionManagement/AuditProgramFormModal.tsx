"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FileText, Target, Users, Calendar, CheckCircle, AlertCircle, Loader2 } from "lucide-react";
import { motion } from "framer-motion";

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

export function AuditProgramFormModal({ isOpen, onClose, onSubmit, loading = false }: AuditProgramFormModalProps) {
  const [formData, setFormData] = useState<AuditProgramFormData>({
    title: "",
    objectives: "",
  });
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleInputChange = (field: keyof AuditProgramFormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  const validateForm = (): boolean => {
    const newErrors: ValidationErrors = {};

    if (!formData.title.trim()) {
      newErrors.title = "Program title is required";
    } else if (formData.title.trim().length < 5) {
      newErrors.title = "Title must be at least 5 characters long";
    }

    if (!formData.objectives.trim()) {
      newErrors.objectives = "Program objectives are required";
    } else if (formData.objectives.trim().length < 20) {
      newErrors.objectives = "Objectives must be at least 20 characters long";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    try {
      setIsSubmitting(true);
      await onSubmit(formData);
      // Reset form on success
      setFormData({ title: "", objectives: "" });
      setErrors({});
    } catch (error) {
      // Error handling is done by parent component
      console.error('Form submission error:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      setFormData({ title: "", objectives: "" });
      setErrors({});
      onClose();
    }
  };

  const isFormValid = formData.title.trim() && formData.objectives.trim();

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl w-full">
        <DialogHeader>
          <DialogTitle className="text-xl flex items-center gap-2">
            <FileText className="h-5 w-5 text-blue-600" />
            Create New Audit Program
          </DialogTitle>
          <DialogDescription>
            Set up a comprehensive audit program for your institution. You'll be able to add individual audits after creation.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Form Fields */}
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
                className={`mt-1 ${errors.title ? 'border-red-500 focus:border-red-500' : ''}`}
                disabled={isSubmitting}
              />
              {errors.title && (
                <p className="text-sm text-red-600 mt-1 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />
                  {errors.title}
                </p>
              )}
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
                className={`mt-1 min-h-[120px] ${errors.objectives ? 'border-red-500 focus:border-red-500' : ''}`}
                disabled={isSubmitting}
              />
              {errors.objectives && (
                <p className="text-sm text-red-600 mt-1 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />
                  {errors.objectives}
                </p>
              )}
              <p className="text-xs text-gray-500 mt-1">
                Explain what this audit program aims to achieve (minimum 20 characters)
              </p>
            </div>
          </div>

          {/* Next Steps Preview */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card className="bg-blue-50 border-blue-200">
              <CardContent className="pt-4">
                <h4 className="font-medium text-blue-900 mb-3 flex items-center gap-2">
                  <CheckCircle className="h-4 w-4" />
                  What happens next?
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                  <div className="flex items-start gap-2">
                    <Target className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <div className="font-medium text-blue-900">Add Audits</div>
                      <div className="text-blue-700">Create individual audits with detailed planning</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Users className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <div className="font-medium text-green-900">Assign Teams</div>
                      <div className="text-green-700">Assign team leaders and members</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Calendar className="h-4 w-4 text-orange-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <div className="font-medium text-orange-900">Schedule & Execute</div>
                      <div className="text-orange-700">Set dates and conduct audits</div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Tips Section */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <Card className="bg-gray-50 border-gray-200">
              <CardContent className="pt-4">
                <h4 className="font-medium text-gray-900 mb-2">💡 Tips for Effective Audit Programs</h4>
                <ul className="text-sm text-gray-700 space-y-1">
                  <li>• Align objectives with organizational goals and compliance requirements</li>
                  <li>• Consider risk-based approach for audit planning</li>
                  <li>• Include both internal and external audit requirements</li>
                  <li>• Plan for continuous improvement and follow-up actions</li>
                </ul>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-end gap-3 pt-6 border-t">
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!isFormValid || isSubmitting || loading}
            className="min-w-[120px]"
          >
            {isSubmitting || loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Creating...
              </>
            ) : (
              <>
                <CheckCircle className="mr-2 h-4 w-4" />
                Create Program
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
} 