"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Save, X, FileText, Building, Target } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

import { useAuditStore } from "@/store/auditStore";
import { useAuthStore } from "@/store/authStore";
import { createFinding, updateFinding, getFindingById } from "@/api/findingService";

interface FindingFormData {
  title: string;
  description: string;
  criteria: string;
  department: string;
  category?: string;
}

export default function FindingFormPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { currentAudit, currentProgram } = useAuditStore();
  const { user, accessToken } = useAuthStore();

  // Get query params
  const auditId = searchParams.get('auditId');
  const findingId = searchParams.get('findingId');
  const isEditing = !!findingId;

  // Form state
  const [formData, setFormData] = useState<FindingFormData>({
    title: '',
    description: '',
    criteria: '',
    department: '',
    category: ''
  });
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(isEditing);

  // Get audit context
  const audit = currentAudit?.id === auditId ? currentAudit : null;
  const program = currentProgram;

  // Get available departments from audit scope
  const departments = audit?.scope || [];

  // Load existing finding if editing
  useEffect(() => {
    if (isEditing && findingId && accessToken) {
      loadFinding();
    }
  }, [isEditing, findingId, accessToken]);

  const loadFinding = async () => {
    if (!findingId || !accessToken) return;

    setInitialLoading(true);
    try {
      const response = await getFindingById(findingId, accessToken);
      const finding = response.finding;
      
      setFormData({
        title: finding.title || '',
        description: finding.description || '',
        criteria: finding.criteria || '',
        department: finding.department || '',
        category: finding.category || ''
      });
    } catch (error) {
      console.error("Failed to load finding:", error);
      toast.error("Failed to load finding");
      router.back();
    } finally {
      setInitialLoading(false);
    }
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!accessToken || !auditId) {
      toast.error("Missing required data");
      return;
    }

    // Validation
    if (!formData.title.trim()) {
      toast.error("Please enter a finding title");
      return;
    }
    
    if (!formData.description.trim()) {
      toast.error("Please enter a finding description");
      return;
    }
    
    if (!formData.criteria.trim()) {
      toast.error("Please enter audit criteria");
      return;
    }
    
    if (!formData.department) {
      toast.error("Please select a department");
      return;
    }

    setLoading(true);
    try {
      if (isEditing && findingId) {
        // Update existing finding
        await updateFinding(findingId, formData, accessToken);
        toast.success("Finding updated successfully");
      } else {
        // Create new finding
        await createFinding(auditId, {
          ...formData,
          createdById: user?.id
        }, accessToken);
        toast.success("Finding created successfully");
      }
      
      // Navigate back to audit findings
      router.push(`/audits/${program?.id}/${auditId}?tab=findings`);
    } catch (error) {
      console.error("Failed to save finding:", error);
      toast.error(`Failed to ${isEditing ? 'update' : 'create'} finding`);
    } finally {
      setLoading(false);
    }
  };

  // Handle input changes
  const handleInputChange = (field: keyof FindingFormData, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Handle cancel
  const handleCancel = () => {
    router.back();
  };

  if (initialLoading) {
    return (
      <div className="max-w-4xl mx-auto py-8 px-4">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-slate-200 dark:bg-slate-700 rounded w-1/3"></div>
          <div className="h-64 bg-slate-200 dark:bg-slate-700 rounded"></div>
        </div>
      </div>
    );
  }

  if (!audit || !program) {
    return (
      <div className="max-w-4xl mx-auto py-8 px-4">
        <Card>
          <CardContent className="text-center py-12">
            <FileText className="h-12 w-12 text-slate-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-slate-900 dark:text-slate-100 mb-2">
              Audit Context Required
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
              Please navigate to this page from within an audit context.
            </p>
            <Button onClick={() => router.push('/audits')}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Go to Audits
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button
          variant="outline"
          size="sm"
          onClick={handleCancel}
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            {isEditing ? 'Edit Finding' : 'Create New Finding'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {program.title} - Audit #{audit.auditNo}
          </p>
        </div>
      </div>

      {/* Audit Context Card */}
      <Card className="border-[#00A79D]/20 bg-gradient-to-r from-[#00A79D]/5 to-[#EF8201]/5">
        <CardHeader className="pb-4">
          <div className="flex items-center gap-3">
            <div className="bg-[#00A79D]/10 p-2 rounded-lg">
              <FileText className="h-5 w-5 text-[#00A79D]" />
            </div>
            <div>
              <CardTitle className="text-lg text-slate-900 dark:text-slate-100">
                {program.title}
              </CardTitle>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Audit #{audit.auditNo} • {audit.type} Audit
              </p>
            </div>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-slate-500" />
            <span className="text-sm text-slate-600 dark:text-slate-400">
              {departments.length} Departments
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Building className="h-4 w-4 text-slate-500" />
            <span className="text-sm text-slate-600 dark:text-slate-400">
              {audit.scope?.join(', ') || 'No scope defined'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-slate-500" />
            <span className="text-sm text-slate-600 dark:text-slate-400">
              {isEditing ? 'Editing Finding' : 'New Finding'}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Finding Form */}
      <Card className="border-slate-200/60 dark:border-slate-800/60">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Finding Details
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Title */}
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Finding Title <span className="text-red-500">*</span>
              </label>
              <Input
                value={formData.title}
                onChange={(e) => handleInputChange('title', e.target.value)}
                placeholder="Enter a clear, descriptive title for the finding"
                className="w-full"
                required
              />
            </div>

            {/* Department */}
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Department <span className="text-red-500">*</span>
              </label>
              <Select
                value={formData.department}
                onValueChange={(value) => handleInputChange('department', value)}
                required
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select department" />
                </SelectTrigger>
                <SelectContent>
                  {departments.map((dept: string) => (
                    <SelectItem key={dept} value={dept}>
                      {dept}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Category (optional) */}
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Category (Optional)
              </label>
              <Select
                value={formData.category}
                onValueChange={(value) => handleInputChange('category', value)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select category (can be set later)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">No category selected</SelectItem>
                  <SelectItem value="COMPLIANCE">Positive Finding</SelectItem>
                  <SelectItem value="IMPROVEMENT">Observation</SelectItem>
                  <SelectItem value="NON_CONFORMITY">Non-Conformity</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Description <span className="text-red-500">*</span>
              </label>
              <Textarea
                value={formData.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
                placeholder="Provide a detailed description of the finding, including what was observed, evidence gathered, and any relevant context"
                rows={5}
                className="w-full"
                required
              />
            </div>

            {/* Audit Criteria */}
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Audit Criteria <span className="text-red-500">*</span>
              </label>
              <Textarea
                value={formData.criteria}
                onChange={(e) => handleInputChange('criteria', e.target.value)}
                placeholder="Specify the audit criteria, standards, procedures, or requirements against which this finding was evaluated"
                rows={3}
                className="w-full"
                required
              />
            </div>

            {/* Form Actions */}
            <div className="flex items-center gap-3 pt-4 border-t border-slate-200/60 dark:border-slate-800/60">
              <Button
                type="submit"
                disabled={loading}
                className="bg-[#00A79D] hover:bg-[#00A79D]/90 text-white"
              >
                <Save className="h-4 w-4 mr-2" />
                {loading ? 'Saving...' : (isEditing ? 'Update Finding' : 'Create Finding')}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleCancel}
                disabled={loading}
              >
                <X className="h-4 w-4 mr-2" />
                Cancel
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Help Card */}
      <Card className="bg-blue-50/50 dark:bg-blue-900/10 border-blue-200/60 dark:border-blue-800/60">
        <CardContent className="p-4">
          <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-2">
            Finding Guidelines
          </h4>
          <div className="text-sm text-blue-800 dark:text-blue-200 space-y-1">
            <p>• <strong>Title:</strong> Use clear, concise language that summarizes the finding</p>
            <p>• <strong>Description:</strong> Include specific details, evidence, and observations</p>
            <p>• <strong>Criteria:</strong> Reference relevant standards, procedures, or requirements</p>
            <p>• <strong>Category:</strong> Can be assigned now or during the categorization phase</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
