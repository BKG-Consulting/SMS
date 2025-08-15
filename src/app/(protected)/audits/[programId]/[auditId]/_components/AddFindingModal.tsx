"use client";

import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Plus, Save, X } from "lucide-react";
import { toast } from "sonner";
import { createFinding } from "@/api/findingService";
import { useAuthStore } from "@/store/authStore";

interface AddFindingModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  audit: any;
  departments: string[];
  onSuccess: () => void;
  existingFindings?: any[]; // Add this to get existing findings count
  currentUser?: any; // Add current user for access control
  userAssignedDepartments?: string[]; // Add user's assigned departments from checklists
}

export default function AddFindingModal({
  open,
  onOpenChange,
  audit,
  departments,
  onSuccess,
  existingFindings = [],
  currentUser,
  userAssignedDepartments = []
}: AddFindingModalProps) {
  const { accessToken } = useAuthStore();
  const [loading, setLoading] = useState(false);
  
  // Determine which departments to show in dropdown
  const availableDepartments = userAssignedDepartments.length > 0 
    ? userAssignedDepartments 
    : departments;
  
  // Prefill with first assigned department or first available department
  const defaultDepartment = userAssignedDepartments.length > 0 
    ? userAssignedDepartments[0] 
    : departments.length > 0 ? departments[0] : "";
  
  const [formData, setFormData] = useState({
    description: "",
    criteria: "",
    department: defaultDepartment
  });

  // Reset form when modal opens/closes or when assigned departments change
  useEffect(() => {
    if (open) {
      const newDefaultDepartment = userAssignedDepartments.length > 0 
        ? userAssignedDepartments[0] 
        : departments.length > 0 ? departments[0] : "";
      
      console.log('[AddFindingModal] Department prefilling debug:', {
        open,
        userAssignedDepartments,
        departments,
        newDefaultDepartment,
        availableDepartments
      });
      
      setFormData({
        description: "",
        criteria: "",
        department: newDefaultDepartment
      });
    }
  }, [open, userAssignedDepartments, departments]);

  // Auto-generate finding title based on count
  const generateFindingTitle = (department: string) => {
    const departmentFindings = existingFindings.filter(f => f.department === department);
    const findingNumber = departmentFindings.length + 1;
    return `${department} Finding ${findingNumber.toString().padStart(2, '0')}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.description.trim() || !formData.criteria.trim() || !formData.department) {
      toast.error("Please fill in all required fields");
      return;
    }

    if (!accessToken) {
      toast.error("Authentication required");
      return;
    }

    setLoading(true);
    try {
      const autoTitle = generateFindingTitle(formData.department);
      
      await createFinding(audit.id, {
        title: autoTitle,
        description: formData.description.trim(),
        criteria: formData.criteria.trim(),
        department: formData.department,
        attachments: [],
        createdById: currentUser?.id
      }, accessToken);
      
      toast.success(`Finding created: ${autoTitle}`);
      setFormData({ description: "", criteria: "", department: "" });
      onOpenChange(false);
      onSuccess();
    } catch (error: any) {
      console.error("Failed to create finding:", error);
      toast.error(error.message || "Failed to create finding");
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setFormData({ description: "", criteria: "", department: "" });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Plus className="h-5 w-5 text-[#00A79D]" />
            Add New Finding
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            {/* Department Selection */}
            <div className="space-y-2">
              <Label htmlFor="department" className="text-sm font-medium">
                Department *
                {userAssignedDepartments.length > 0 && (
                  <span className="ml-2 text-xs text-blue-600 dark:text-blue-400 font-normal">
                    (Filtered by your assignments)
                  </span>
                )}
              </Label>
              <Select
                value={formData.department}
                onValueChange={(value) => setFormData({ ...formData, department: value })}
                required
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select department" />
                </SelectTrigger>
                <SelectContent>
                  {availableDepartments.map((dept) => (
                    <SelectItem key={dept} value={dept}>
                      {dept}
                      {userAssignedDepartments.includes(dept) && (
                        <span className="ml-2 text-xs text-blue-600">(Assigned)</span>
                      )}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {userAssignedDepartments.length === 0 && departments.length > 0 && (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  All departments shown. Create checklists to filter by your assignments.
                </p>
              )}
            </div>

            {/* Auto-Generated Title Preview */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">
                Finding Title (Auto-Generated)
              </Label>
              <div className="flex items-center h-10 px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md">
                {formData.department ? (
                  <span className="text-slate-700 dark:text-slate-300">
                    {generateFindingTitle(formData.department)}
                  </span>
                ) : (
                  <span className="text-slate-400 dark:text-slate-500">
                    Select department first
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Finding Description */}
          <div className="space-y-2">
            <Label htmlFor="description" className="text-sm font-medium">
              Finding Description *
            </Label>
            <Textarea
              id="description"
              placeholder="Detailed description of the finding..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={4}
              required
            />
          </div>

          {/* Audit Criteria/Clause Citation */}
          <div className="space-y-2">
            <Label htmlFor="criteria" className="text-sm font-medium">
              Audit Criteria / Clause Citation *
            </Label>
            <Textarea
              id="criteria"
              placeholder="Reference to the audit standard, clause, or criteria..."
              value={formData.criteria}
              onChange={(e) => setFormData({ ...formData, criteria: e.target.value })}
              rows={3}
              required
            />
          </div>

          <DialogFooter className="gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={handleCancel}
              disabled={loading}
            >
              <X className="h-4 w-4 mr-2" />
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="bg-[#00A79D] hover:bg-[#00A79D]/90 text-white"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Creating...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Create Finding
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
