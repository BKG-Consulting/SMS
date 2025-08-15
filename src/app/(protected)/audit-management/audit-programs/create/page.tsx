"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RichTextEditor } from "@/components/ui/RichTextEditor";
import { ArrowLeft, Save } from "lucide-react";
import { toast } from "sonner";
import { auditProgramService } from "@/api/auditProgramService";
import { useAuthStore } from "@/store/authStore";
import { usePermissions } from "@/context/permission-context";
import Link from "next/link";

export default function CreateAuditProgramPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { hasPermission, loading: permsLoading } = usePermissions();
  const [loading, setLoading] = useState(false);
  const [canCreate, setCanCreate] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    objectives: ""
  });

  const canCreateProgram = hasPermission('auditProgram:create');

  // Check if user has permission to create audit programs
  useEffect(() => {
    // Wait for permissions to finish loading to avoid false-negative redirects
    if (!user) return;
    if (permsLoading) return;
    if (canCreateProgram) {
      setCanCreate(true);
      return;
    }
    toast.error("You don't have permission to create audit programs");
    router.push("/audit-management/audit-programs");
  }, [user, permsLoading, canCreateProgram, router]);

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
              required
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
            <Button type="submit" disabled={loading} className="flex items-center gap-2">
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