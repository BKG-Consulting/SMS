"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RichTextEditor } from "@/components/ui/RichTextEditor";
import { ArrowLeft, Save } from "lucide-react";
import { toast } from "sonner";
import { permissionAwareAuditProgramService } from "@/api/auditProgramService";
import { useAuthStore } from "@/store/authStore";
import { usePermissionAction } from "@/hooks/usePermissionAction";
import Link from "next/link";

export default function CreateAuditProgramPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { executeWithPermission } = usePermissionAction();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    objectives: ""
  });
  const isValid = formData.title.trim().length > 0 && formData.objectives.trim().length > 0;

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
      
      const result = await permissionAwareAuditProgramService.createAuditProgram({
        title: formData.title.trim(),
        objectives: formData.objectives.trim()
      });

      if (result.success && result.data) {
        const responseData = result.data as any;
        console.log('🔧 Audit program creation response:', responseData);
        console.log('🔧 Result structure:', { success: result.success, hasData: !!result.data });
        
        // The backend returns: { message: "...", auditProgram: { id: "...", ... } }
        // But executeWithPermission wraps it as: { success: true, data: { message: "...", auditProgram: { id: "...", ... } } }
        const auditProgramId = responseData.auditProgram?.id || responseData.id || responseData.auditProgramId;
        console.log('🔧 Extracted audit program ID:', auditProgramId);
        
        if (auditProgramId) {
          const targetUrl = `/audit-management/audit-programs/${auditProgramId}/add-audit`;
          console.log('🔧 Routing to add-audit page with URL:', targetUrl);
          router.push(targetUrl);
        } else {
          console.error('❌ No audit program ID found in response:', responseData);
          toast.error('Program created but could not navigate to add audits page');
        }
      } else {
        console.log('🔧 Result not successful or no data:', result);
      }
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
    <div className="min-h-screen bg-white p-6">
      <div className="max-w-3xl mx-auto">
        <div className="mb-6 flex items-center justify-between">
          <Link href="/audit-management/audit-programs" className="inline-flex items-center text-gray-600 hover:text-gray-900">
            <ArrowLeft className="h-4 w-4 mr-2" /> Back
          </Link>
          <div className="text-sm text-gray-500">Create Program</div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="title">Program Title *</Label>
            <Input
              id="title"
              placeholder="Enter program title"
              value={formData.title}
              onChange={(e) => handleInputChange("title", e.target.value)}
              aria-required
            />
          </div>

        <div className="space-y-2">
            <RichTextEditor
              value={formData.objectives}
              onChange={(value) => handleInputChange("objectives", value)}
              label="Program Objectives *"
              placeholder="Describe the objectives and scope"
            />
          </div>

          <div className="flex items-center gap-3 pt-2">
            <Button type="submit" disabled={loading || !isValid} className="flex items-center gap-2">
              {loading ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {loading ? "Creating..." : "Create Program"}
            </Button>
            <Link href="/audit-management/audit-programs">
              <Button type="button" variant="outline">Cancel</Button>
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
} 