"use client";

import { useState } from "react";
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
}

export default function AddFindingModal({
  open,
  onOpenChange,
  audit,
  departments,
  onSuccess
}: AddFindingModalProps) {
  const { accessToken } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    criteria: "",
    department: ""
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title.trim() || !formData.description.trim() || !formData.criteria.trim() || !formData.department) {
      toast.error("Please fill in all required fields");
      return;
    }

    if (!accessToken) {
      toast.error("Authentication required");
      return;
    }

    setLoading(true);
    try {
      await createFinding(audit.id, {
        title: formData.title.trim(),
        description: formData.description.trim(),
        criteria: formData.criteria.trim(),
        department: formData.department,
        attachments: []
      }, accessToken);
      
      toast.success("Finding created successfully");
      setFormData({ title: "", description: "", criteria: "", department: "" });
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
    setFormData({ title: "", description: "", criteria: "", department: "" });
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
                  {departments.map((dept) => (
                    <SelectItem key={dept} value={dept}>
                      {dept}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Finding Title */}
            <div className="space-y-2">
              <Label htmlFor="title" className="text-sm font-medium">
                Finding Title *
              </Label>
              <Input
                id="title"
                placeholder="Brief title for the finding"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                required
              />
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
