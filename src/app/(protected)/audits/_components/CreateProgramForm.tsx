// src/components/CreateProgramForm.tsx
"use client";

import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useState } from "react";
import { toast } from "react-toastify";
import AuditObjectiveInput from "./AuditObjectiveInput";

interface CreateProgramFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreate: (title: string, objectives: string) => Promise<void>;
  creating: boolean;
}

export function CreateProgramForm({ open, onOpenChange, onCreate, creating }: CreateProgramFormProps) {
  const [form, setForm] = useState({ title: "", objectives: "" });
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!form.title.trim()) {
      setFormError("Title is required");
      return;
    }
    if (!form.objectives.trim()) {
      setFormError("Objectives are required");
      return;
    }
    await onCreate(form.title, form.objectives);
    setForm({ title: "", objectives: "" });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg p-6">
        <DialogTitle>Create New Audit Program</DialogTitle>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <Label htmlFor="program-title">Title <span className="text-red-500">*</span></Label>
            <Input
              id="program-title"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              required
              placeholder="Enter program title"
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="program-objectives">Objectives <span className="text-red-500">*</span></Label>
            <AuditObjectiveInput
              value={form.objectives}
              onChange={(val) => setForm((f) => ({ ...f, objectives: val }))}
            />
          </div>
          {formError && <div className="text-red-500 text-sm">{formError}</div>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={creating} className="mr-2">
              Cancel
            </Button>
            <Button type="submit" disabled={creating}>
              {creating ? "Creating..." : "Create"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}