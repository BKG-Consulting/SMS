"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RichTextEditor } from "@/components/ui/RichTextEditor";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DepartmentSelector } from "@/components/ui/DepartmentSelector";
import { 
  ArrowLeft, 
  Save, 
  Target, 
  Calendar, 
  Users, 
  CheckCircle,
  Building2
} from "lucide-react";
import { toast } from "sonner";
import { permissionAwareAuditProgramService } from "@/api/auditProgramService";
import { departmentService, Department } from "@/api/departmentService";
import { useAuthStore } from "@/store/authStore";

import Link from "next/link";

const AUDIT_TYPES = [
  { value: 'FIRST_INTERNAL', label: 'First Internal Audit', description: 'Initial internal audit of the system' },
  { value: 'FIRST_SURVEILLANCE', label: 'First Surveillance Audit', description: 'First surveillance audit by external body' },
  { value: 'SECOND_INTERNAL', label: 'Second Internal Audit', description: 'Follow-up internal audit' },
  { value: 'SECOND_SURVEILLANCE', label: 'Second Surveillance Audit', description: 'Second surveillance audit by external body' },
  { value: 'THIRD_INTERNAL', label: 'Third Internal Audit', description: 'Third internal audit cycle' },
  { value: 'RECERTIFICATION', label: 'Recertification Audit', description: 'Full recertification audit' },
];

export default function AddAuditPage() {
  const router = useRouter();
  const params = useParams();
  const programId = params.programId as string;
  const { user } = useAuthStore();

  
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [program, setProgram] = useState<any>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loadingDepartments, setLoadingDepartments] = useState(false);
  const [selectedDepartments, setSelectedDepartments] = useState<string[]>([]);
  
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

  // Remove role-based check - we'll use permission-based checks on actions instead

  useEffect(() => {
    if (programId) {
      fetchProgram();
      loadDepartments();
    }
  }, [programId]);

  const fetchProgram = async () => {
    try {
      setLoading(true);
      const response = await permissionAwareAuditProgramService.getAuditProgramById(programId);
      setProgram(response.auditProgram);
    } catch (error) {
      console.error('Error fetching audit program:', error);
      toast.error('Failed to fetch audit program details');
      router.push('/audit-management/audit-programs');
    } finally {
      setLoading(false);
    }
  };

  const loadDepartments = async () => {
    try {
      setLoadingDepartments(true);
      const response = await departmentService.getDepartments();
      setDepartments(response.departments);
    } catch (error) {
      console.error('Error loading departments:', error);
      toast.error('Failed to load departments');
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

  const handleSubmit = async () => {
    if (!formData.type || !formData.objectives || !formData.scope || !formData.criteria || !formData.methods) {
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      setSubmitting(true);
      const auditData = {
        ...formData,
        auditNo: (program?.audits?.length || 0) + 1,
        auditProgramId: programId,
        objectives: [formData.objectives], // Store as single HTML string in array
        scope: formData.scope.split(',').map(s => s.trim()).filter(Boolean),
        criteria: [formData.criteria], // Store as single HTML string in array
        methods: [formData.methods], // Store as single HTML string in array
      };
      
      await permissionAwareAuditProgramService.createAudit(auditData);
      toast.success('Audit created successfully!');
      router.push(`/audit-management/audit-programs/${programId}`);
    } catch (error: any) {
      console.error('Error creating audit:', error);
      toast.error(error.message || 'Failed to create audit');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-4xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
            <div className="h-96 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  // Remove role-based redirect - we'll use permission-based checks on actions instead

  if (!program) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-4xl mx-auto text-center py-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Program Not Found</h2>
          <p className="text-gray-600 mb-6">The audit program you're looking for doesn't exist.</p>
          <Link href="/audit-management/audit-programs">
            <Button>Back to Programs</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <Link 
            href={`/audit-management/audit-programs/${programId}`}
            className="inline-flex items-center text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Program Details
          </Link>
          
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Add New Audit</h1>
              <p className="text-gray-600">
                Create a new audit for program: <span className="font-medium">{program.title}</span>
              </p>
            </div>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5" />
              Add New Audit
            </CardTitle>
            <CardDescription>
              Program: {program.title}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Audit Type */}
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

            {/* Objectives */}
            <div>
              <RichTextEditor
                value={formData.objectives}
                onChange={(value) => handleInputChange("objectives", value)}
                placeholder="Define the specific goals and objectives of this audit..."
                label="Objectives"
                className="mt-1"
              />
              <p className="text-xs text-gray-500 mt-1">
                What do you want to achieve with this audit? Use the toolbar above to format your content with headings, lists, highlights, and more.
              </p>
            </div>

            {/* Departments */}
            <DepartmentSelector
              departments={departments}
              selectedDepartments={selectedDepartments}
              onSelectionChange={handleDepartmentSelection}
              loading={loadingDepartments}
              label="Audit Scope (Departments) *"
              placeholder="Search departments..."
              maxHeight="max-h-60"
            />
            <p className="text-xs text-gray-500 mt-1">
              Select the departments that will be audited. Use search to find specific departments or select all departments at once.
            </p>

            {/* Criteria */}
            <div>
              <RichTextEditor
                value={formData.criteria}
                onChange={(value) => handleInputChange("criteria", value)}
                placeholder="Define the standards, requirements, or criteria against which the audit will be conducted..."
                label="Criteria"
                className="mt-1"
              />
              <p className="text-xs text-gray-500 mt-1">
                What standards, policies, or requirements will be used as audit criteria? Use the toolbar above to format your content with headings, lists, highlights, and more.
              </p>
            </div>

            {/* Methods */}
            <div>
              <RichTextEditor
                value={formData.methods}
                onChange={(value) => handleInputChange("methods", value)}
                placeholder="Define the methodologies, approaches, and techniques to be used during the audit..."
                label="Methods"
                className="mt-1"
              />
              <p className="text-xs text-gray-500 mt-1">
                How will the audit be conducted? What methodologies will be used? Use the toolbar above to format your content with headings, lists, highlights, and more.
              </p>
            </div>

            {/* Audit Dates */}
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">Audit Execution Dates</h3>
                <p className="text-sm text-gray-600 mb-4">Set the dates for when the actual audit will be conducted.</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="auditDateFrom" className="text-sm font-medium">
                    Audit Start Date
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
                    Audit End Date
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
            </div>

            {/* Team Appointment Dates */}
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">Team Appointment Dates</h3>
                <p className="text-sm text-gray-600 mb-4">Schedule when team leaders and members will be appointed.</p>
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
            </div>

            {/* Follow-up Dates */}
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">Follow-up Dates</h3>
                <p className="text-sm text-gray-600 mb-4">Schedule follow-up activities for corrective action verification.</p>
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
            </div>

            {/* Management Review Dates */}
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">Management Review Dates</h3>
                <p className="text-sm text-gray-600 mb-4">Schedule management review of findings and recommendations.</p>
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
            </div>

            {/* Submit Buttons */}
            <div className="flex items-center gap-4 pt-6 border-t">
              <Button 
                onClick={handleSubmit}
                disabled={submitting || !formData.type || !formData.objectives.trim() || selectedDepartments.length === 0 || !formData.criteria.trim() || !formData.methods.trim()}
                className="flex items-center gap-2"
              >
                {submitting ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                ) : (
                  <Save className="h-4 w-4" />
                )}
                {submitting ? "Creating..." : "Create Audit"}
              </Button>
              <Link href={`/audit-management/audit-programs/${programId}`}>
                <Button variant="outline">
                  Cancel
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
} 