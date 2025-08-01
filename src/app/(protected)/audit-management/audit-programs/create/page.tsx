"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RichTextEditor } from "@/components/ui/RichTextEditor";
import { ArrowLeft, Save, Plus } from "lucide-react";
import { toast } from "sonner";
import { auditProgramService } from "@/api/auditProgramService";
import { useAuthStore } from "@/store/authStore";
import { hasRolePermission } from "@/utils/permissionUtils";
import Link from "next/link";

export default function CreateAuditProgramPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [canCreate, setCanCreate] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    objectives: ""
  });

  // Check if user has permission to create audit programs
  useEffect(() => {
    if (user) {
      const hasPermission = hasRolePermission(user, { module: 'auditProgram', action: 'create' });
      console.log('Can create audit program:', hasPermission, 'for user:', user.email);
      setCanCreate(hasPermission);
      
      // Redirect if user doesn't have permission
      if (!hasPermission) {
        toast.error("You don't have permission to create audit programs");
        router.push("/audit-management/audit-programs");
      }
    }
  }, [user, router]);

  // Show loading or redirect if no permission
  if (!canCreate) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-4xl mx-auto">
          <div className="text-center py-8">
            <p className="text-gray-600">Checking permissions...</p>
          </div>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title.trim()) {
      toast.error("Program title is required");
      return;
    }

    if (!formData.objectives.trim()) {
      toast.error("Program objectives are required");
      return;
    }

    try {
      setLoading(true);
      const response = await auditProgramService.createAuditProgram({
        title: formData.title.trim(),
        objectives: formData.objectives.trim()
      });

      toast.success("Audit program created successfully! Now add individual audits.");
      router.push(`/audit-management/audit-programs/${response.auditProgram.id}/add-audit`);
    } catch (error: any) {
      console.error('Error creating audit program:', error);
      toast.error(error.message || "Failed to create audit program");
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="mb-8">
          <Link 
            href="/audit-management/audit-programs"
            className="inline-flex items-center text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Audit Programs
          </Link>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Create New Audit Program
          </h1>
          <p className="text-gray-600">
            Define the scope and objectives for your new audit program
          </p>
          </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Form */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Plus className="h-5 w-5" />
                  Program Details
                </CardTitle>
                <CardDescription>
                  Provide the basic information for your audit program
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                    <Label htmlFor="title">Program Title *</Label>
                  <Input
                    id="title"
                      placeholder="Enter program title..."
                      value={formData.title}
                      onChange={(e) => handleInputChange("title", e.target.value)}
                    required
                  />
                    <p className="text-sm text-gray-500">
                      Choose a clear, descriptive title for your audit program
                    </p>
                </div>

                <div className="space-y-2">
                    <RichTextEditor
                      value={formData.objectives}
                      onChange={(value) => handleInputChange("objectives", value)}
                    placeholder="Describe the objectives and scope of this audit program..."
                      label="Program Objectives *"
                  />
                    <p className="text-sm text-gray-500">
                      Include the main goals, scope, and expected outcomes of this audit program. Use the toolbar above to format your content with headings, lists, highlights, and more.
                  </p>
                </div>

                  <div className="flex items-center gap-4 pt-4">
                  <Button
                    type="submit"
                      disabled={loading}
                      className="flex items-center gap-2"
                  >
                    {loading ? (
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                    ) : (
                        <Save className="h-4 w-4" />
                    )}
                      {loading ? "Creating..." : "Create Program"}
                    </Button>
                    <Link href="/audit-management/audit-programs">
                      <Button type="button" variant="outline">
                        Cancel
                  </Button>
                    </Link>
                </div>
              </form>
            </CardContent>
          </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Program Status */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Program Status</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Initial Status:</span>
                    <span className="text-sm font-medium text-gray-900">Draft</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Created By:</span>
                    <span className="text-sm font-medium text-gray-900">
                      {user?.firstName} {user?.lastName}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Next Step:</span>
                    <span className="text-sm font-medium text-blue-600">Add Audits</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Workflow Guide */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Next Steps</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-start space-x-3">
                    <div className="flex-shrink-0 w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center">
                      <span className="text-xs font-medium text-blue-600">1</span>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">Create Program</p>
                      <p className="text-xs text-gray-600">Define title and objectives</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start space-x-3">
                    <div className="flex-shrink-0 w-6 h-6 bg-gray-100 rounded-full flex items-center justify-center">
                      <span className="text-xs font-medium text-gray-600">2</span>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-600">Add Audits</p>
                      <p className="text-xs text-gray-500">Create individual audits within the program</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start space-x-3">
                    <div className="flex-shrink-0 w-6 h-6 bg-gray-100 rounded-full flex items-center justify-center">
                      <span className="text-xs font-medium text-gray-600">3</span>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-600">Submit for Approval</p>
                      <p className="text-xs text-gray-500">Send to Principal for review</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start space-x-3">
                    <div className="flex-shrink-0 w-6 h-6 bg-gray-100 rounded-full flex items-center justify-center">
                      <span className="text-xs font-medium text-gray-600">4</span>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-600">Begin Execution</p>
                      <p className="text-xs text-gray-500">Start audit activities once approved</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Tips */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Tips</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 text-sm text-gray-600">
                  <p>• Be specific about the scope and objectives</p>
                  <p>• Consider the timeline and resources needed</p>
                  <p>• Include any regulatory or compliance requirements</p>
                  <p>• You can edit the program later while in Draft status</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
} 