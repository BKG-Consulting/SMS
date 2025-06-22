"use client";

import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, Target, Users, Clock, CheckCircle, FileText, MapPin, Gavel, Settings, Building2 } from "lucide-react";
import { motion } from "framer-motion";
import { departmentService, Department } from "@/api/departmentService";

interface AddAuditModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: any) => Promise<void>;
  programId: string;
  existingAudits: any[];
}

const AUDIT_TYPES = [
  { value: 'FIRST_INTERNAL', label: 'First Internal Audit', description: 'Initial internal audit of the system' },
  { value: 'FIRST_SURVEILLANCE', label: 'First Surveillance Audit', description: 'First surveillance audit by external body' },
  { value: 'SECOND_INTERNAL', label: 'Second Internal Audit', description: 'Follow-up internal audit' },
  { value: 'SECOND_SURVEILLANCE', label: 'Second Surveillance Audit', description: 'Second surveillance audit by external body' },
  { value: 'THIRD_INTERNAL', label: 'Third Internal Audit', description: 'Third internal audit cycle' },
  { value: 'RECERTIFICATION', label: 'Recertification Audit', description: 'Full recertification audit' },
];

export function AddAuditModal({ isOpen, onClose, onSubmit, programId, existingAudits }: AddAuditModalProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    type: '',
    objectives: '',
    scope: '',
    criteria: '',
    methods: '',
    auditDateFrom: '',
    auditDateTo: '',
    teamLeaderAppointmentDate: '',
    teamMemberAppointmentDate: '',
    followUpDateFrom: '',
    followUpDateTo: '',
    managementReviewDateFrom: '',
    managementReviewDateTo: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loadingDepartments, setLoadingDepartments] = useState(false);
  const [selectedDepartments, setSelectedDepartments] = useState<string[]>([]);

  // Load departments when modal opens
  useEffect(() => {
    if (isOpen) {
      loadDepartments();
    }
  }, [isOpen]);

  const loadDepartments = async () => {
    try {
      setLoadingDepartments(true);
      const response = await departmentService.getDepartments();
      setDepartments(response.departments);
    } catch (error) {
      console.error('Error loading departments:', error);
    } finally {
      setLoadingDepartments(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleDepartmentSelection = (departmentIds: string[]) => {
    setSelectedDepartments(departmentIds);
    
    // Create a formatted scope string from selected departments
    const selectedDepts = departments.filter(dept => departmentIds.includes(dept.id));
    const scopeText = selectedDepts.map(dept => dept.name).join(', ');
    
    setFormData(prev => ({ ...prev, scope: scopeText }));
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
    if (!formData.type || !formData.objectives || !formData.scope || !formData.criteria || !formData.methods) {
      return;
    }
  
    try {
      setIsSubmitting(true);
      const auditData = {
        ...formData,
        auditNo: existingAudits.length + 1,
        auditProgramId: programId,
        objectives: formData.objectives.split('\n').map(s => s.trim()).filter(Boolean),
        scope: formData.scope.split(',').map(s => s.trim()).filter(Boolean),
        criteria: formData.criteria.split('\n').map(s => s.trim()).filter(Boolean),
        methods: formData.methods.split('\n').map(s => s.trim()).filter(Boolean),
      };
      await onSubmit(auditData);
      setFormData({
        type: '',
        objectives: '',
        scope: '',
        criteria: '',
        methods: '',
        auditDateFrom: '',
        auditDateTo: '',
        teamLeaderAppointmentDate: '',
        teamMemberAppointmentDate: '',
        followUpDateFrom: '',
        followUpDateTo: '',
        managementReviewDateFrom: '',
        managementReviewDateTo: '',
      });
      setSelectedDepartments([]);
      setCurrentStep(1);
    } catch (error) {
      console.error('Error creating audit:', error);
    } finally {
      setIsSubmitting(false);
    }
  };
  const isStepValid = () => {
    switch (currentStep) {
      case 1:
        return formData.type && formData.objectives.trim() && selectedDepartments.length > 0 && formData.criteria.trim() && formData.methods.trim();
      case 2:
        return formData.auditDateFrom && formData.auditDateTo;
      case 3:
        return true; // Optional step
      case 4:
        return true; // Review step
      default:
        return false;
    }
  };

  const steps = [
    {
      id: 1,
      title: "Audit Type & Planning",
      description: "Define the audit type and planning elements",
      icon: Target,
    },
    {
      id: 2,
      title: "Audit Dates",
      description: "Set audit execution dates",
      icon: Calendar,
    },
    {
      id: 3,
      title: "Team & Follow-up",
      description: "Schedule team and follow-up activities",
      icon: Users,
    },
    {
      id: 4,
      title: "Review & Create",
      description: "Review and create the audit",
      icon: CheckCircle,
    },
  ];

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
                <Label htmlFor="type" className="text-sm font-medium">
                  Audit Type *
                </Label>
                <Select value={formData.type} onValueChange={(value) => handleInputChange("type", value)}>
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Select audit type" />
                  </SelectTrigger>
                  <SelectContent>
                    {AUDIT_TYPES.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        <div>
                          <div className="font-medium">{type.label}</div>
                          <div className="text-xs text-gray-500">{type.description}</div>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
              <Label htmlFor="objectives" className="text-sm font-medium">
  Objectives <span className="text-xs text-gray-500">(one per line)</span>
</Label>
                <Textarea
                  id="objectives"
                  placeholder="Define the specific goals and objectives of this audit..."
                  value={formData.objectives}
                  onChange={(e) => handleInputChange("objectives", e.target.value)}
                  className="mt-1 min-h-[100px]"
                />
                <p className="text-xs text-gray-500 mt-1">
                  What do you want to achieve with this audit?
                </p>
              </div>

              <div>
                <Label htmlFor="scope" className="text-sm font-medium flex items-center gap-2">
                  <Building2 className="h-4 w-4" />
                  Audit Scope (Departments) *
                </Label>
                <div className="mt-1">
                  {loadingDepartments ? (
                    <div className="flex items-center justify-center py-4">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                      <span className="ml-2 text-sm text-gray-500">Loading departments...</span>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-40 overflow-y-auto border rounded-md p-3">
                        {departments.map((dept) => (
                          <label key={dept.id} className="flex items-center space-x-2 cursor-pointer hover:bg-gray-50 p-2 rounded">
                            <input
                              type="checkbox"
                              checked={selectedDepartments.includes(dept.id)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  handleDepartmentSelection([...selectedDepartments, dept.id]);
                                } else {
                                  handleDepartmentSelection(selectedDepartments.filter(id => id !== dept.id));
                                }
                              }}
                              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                            <span className="text-sm">{dept.name}</span>
                            {dept.code && (
                              <Badge variant="outline" className="text-xs">
                                {dept.code}
                              </Badge>
                            )}
                          </label>
                        ))}
                      </div>
                      {selectedDepartments.length > 0 && (
                        <div className="mt-2">
                          <p className="text-xs text-gray-600 mb-1">Selected departments:</p>
                          <div className="flex flex-wrap gap-1">
                            {selectedDepartments.map(deptId => {
                              const dept = departments.find(d => d.id === deptId);
                              return dept ? (
                                <Badge key={deptId} variant="secondary" className="text-xs">
                                  {dept.name}
                                </Badge>
                              ) : null;
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Select the departments that will be audited
                </p>
              </div>

              <div>
              <Label htmlFor="criteria" className="text-sm font-medium">
  Criteria <span className="text-xs text-gray-500">(one per line)</span>
</Label>
                <Textarea
                  id="criteria"
                  placeholder="Define the standards, requirements, or criteria against which the audit will be conducted..."
                  value={formData.criteria}
                  onChange={(e) => handleInputChange("criteria", e.target.value)}
                  className="mt-1 min-h-[100px]"
                />
                <p className="text-xs text-gray-500 mt-1">
                  What standards, policies, or requirements will be used as audit criteria?
                </p>
              </div>

              <div>
              <Label htmlFor="methods" className="text-sm font-medium">
  Methods <span className="text-xs text-gray-500">(one per line)</span>
</Label>
                <Textarea
                  id="methods"
                  placeholder="Define the methodologies, approaches, and techniques to be used during the audit..."
                  value={formData.methods}
                  onChange={(e) => handleInputChange("methods", e.target.value)}
                  className="mt-1 min-h-[100px]"
                />
                <p className="text-xs text-gray-500 mt-1">
                  How will the audit be conducted? What methodologies will be used?
                </p>
              </div>
            </div>

            <div className="bg-blue-50 p-4 rounded-lg">
              <h4 className="font-medium text-blue-900 mb-2">💡 Audit Planning Guidelines</h4>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>• <strong>Objectives:</strong> Be specific about what you want to achieve</li>
                <li>• <strong>Scope:</strong> Select the departments that will be audited</li>
                <li>• <strong>Criteria:</strong> Reference relevant standards, policies, or requirements</li>
                <li>• <strong>Methods:</strong> Specify audit techniques, sampling approaches, and tools</li>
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
            <div className="text-center mb-6">
              <Calendar className="h-12 w-12 text-blue-600 mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Audit Execution Dates</h3>
              <p className="text-gray-600">
                Set the dates for when the actual audit will be conducted.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="auditDateFrom" className="text-sm font-medium">
                  Audit Start Date *
                </Label>
                <Input
                  id="auditDateFrom"
                  type="date"
                  value={formData.auditDateFrom}
                  onChange={(e) => handleInputChange("auditDateFrom", e.target.value)}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="auditDateTo" className="text-sm font-medium">
                  Audit End Date *
                </Label>
                <Input
                  id="auditDateTo"
                  type="date"
                  value={formData.auditDateTo}
                  onChange={(e) => handleInputChange("auditDateTo", e.target.value)}
                  className="mt-1"
                />
              </div>
            </div>

            <div className="bg-yellow-50 p-4 rounded-lg">
              <h4 className="font-medium text-yellow-900 mb-2">📅 Scheduling Guidelines</h4>
              <ul className="text-sm text-yellow-800 space-y-1">
                <li>• Allow sufficient time for audit preparation and execution</li>
                <li>• Consider availability of auditees and team members</li>
                <li>• Plan for follow-up activities and management review</li>
                <li>• Ensure compliance with certification body requirements</li>
              </ul>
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
            <div className="text-center mb-6">
              <Users className="h-12 w-12 text-green-600 mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Team & Follow-up Planning</h3>
              <p className="text-gray-600">
                Schedule team appointments and follow-up activities.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="teamLeaderAppointmentDate" className="text-sm font-medium">
                  Team Leader Appointment Date
                </Label>
                <Input
                  id="teamLeaderAppointmentDate"
                  type="date"
                  value={formData.teamLeaderAppointmentDate}
                  onChange={(e) => handleInputChange("teamLeaderAppointmentDate", e.target.value)}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="teamMemberAppointmentDate" className="text-sm font-medium">
                  Team Member Appointment Date
                </Label>
                <Input
                  id="teamMemberAppointmentDate"
                  type="date"
                  value={formData.teamMemberAppointmentDate}
                  onChange={(e) => handleInputChange("teamMemberAppointmentDate", e.target.value)}
                  className="mt-1"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="followUpDateFrom" className="text-sm font-medium">
                  Follow-up Start Date
                </Label>
                <Input
                  id="followUpDateFrom"
                  type="date"
                  value={formData.followUpDateFrom}
                  onChange={(e) => handleInputChange("followUpDateFrom", e.target.value)}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="followUpDateTo" className="text-sm font-medium">
                  Follow-up End Date
                </Label>
                <Input
                  id="followUpDateTo"
                  type="date"
                  value={formData.followUpDateTo}
                  onChange={(e) => handleInputChange("followUpDateTo", e.target.value)}
                  className="mt-1"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="managementReviewDateFrom" className="text-sm font-medium">
                  Management Review Start Date
                </Label>
                <Input
                  id="managementReviewDateFrom"
                  type="date"
                  value={formData.managementReviewDateFrom}
                  onChange={(e) => handleInputChange("managementReviewDateFrom", e.target.value)}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="managementReviewDateTo" className="text-sm font-medium">
                  Management Review End Date
                </Label>
                <Input
                  id="managementReviewDateTo"
                  type="date"
                  value={formData.managementReviewDateTo}
                  onChange={(e) => handleInputChange("managementReviewDateTo", e.target.value)}
                  className="mt-1"
                />
              </div>
            </div>

            <div className="bg-green-50 p-4 rounded-lg">
              <h4 className="font-medium text-green-900 mb-2">👥 Team Assignment Notes</h4>
              <ul className="text-sm text-green-800 space-y-1">
                <li>• Team leaders and members will be assigned after the audit is created</li>
                <li>• Follow-up dates are for corrective action verification</li>
                <li>• Management review dates are for leadership review of findings</li>
                <li>• All dates are optional and can be set later</li>
              </ul>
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
            <div className="text-center py-4">
              <CheckCircle className="h-12 w-12 text-green-600 mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Review Audit Details</h3>
              <p className="text-gray-600 mb-6">
                Review the audit information before creating it.
              </p>
            </div>
            
            <Card className="text-left">
              <CardHeader>
                <CardTitle className="text-lg">Audit Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="text-sm font-medium text-gray-600">Audit Type</Label>
                  <p className="text-sm mt-1">
                    {AUDIT_TYPES.find(t => t.value === formData.type)?.label || 'Not selected'}
                  </p>
                </div>
                
                <div>
                  <Label className="text-sm font-medium text-gray-600">Objectives</Label>
                  <p className="text-sm mt-1">{formData.objectives || 'Not specified'}</p>
                </div>
                
                <div>
                  <Label className="text-sm font-medium text-gray-600">Scope (Departments)</Label>
                  <div className="mt-1">
                    {selectedDepartments.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {selectedDepartments.map(deptId => {
                          const dept = departments.find(d => d.id === deptId);
                          return dept ? (
                            <Badge key={deptId} variant="secondary" className="text-xs">
                              {dept.name}
                            </Badge>
                          ) : null;
                        })}
                      </div>
                    ) : (
                      <p className="text-sm text-gray-500">No departments selected</p>
                    )}
                  </div>
                </div>
                
                <div>
                  <Label className="text-sm font-medium text-gray-600">Criteria</Label>
                  <p className="text-sm mt-1">{formData.criteria || 'Not specified'}</p>
                </div>
                
                <div>
                  <Label className="text-sm font-medium text-gray-600">Methods</Label>
                  <p className="text-sm mt-1">{formData.methods || 'Not specified'}</p>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium text-gray-600">Audit Start</Label>
                    <p className="text-sm mt-1">{formData.auditDateFrom || 'Not set'}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-600">Audit End</Label>
                    <p className="text-sm mt-1">{formData.auditDateTo || 'Not set'}</p>
                  </div>
                </div>
                
                <div className="bg-green-50 p-4 rounded-lg">
                  <h4 className="font-medium text-green-900 mb-2">✅ Ready to Create</h4>
                  <p className="text-sm text-green-800">
                    This audit will be added to your program and can be managed from the audit details page.
                  </p>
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
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl">Add New Audit</DialogTitle>
          <DialogDescription>
            Create a new audit for this program with structured planning elements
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
        {renderStepContent()}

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
                disabled={isSubmitting || !isStepValid()}
                className="bg-green-600 hover:bg-green-700"
              >
                {isSubmitting ? "Creating..." : "Create Audit"}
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