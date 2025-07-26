import React, { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/store/authStore";

import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";

export interface CorrectionRequirement {
  area: string;
  requirement: string;
  evidence: string;
  category: string;
  auditor: string;
}

interface CorrectionRequirementFormProps {
  initial?: CorrectionRequirement | null;
  onSave: (data: CorrectionRequirement) => void;
  onCancel: () => void;
}

export default function CorrectionRequirementForm({ initial, onSave, onCancel }: CorrectionRequirementFormProps) {
  const { user } = useAuthStore();
  const [form, setForm] = useState<CorrectionRequirement>({
    area: initial?.area || "",
    requirement: initial?.requirement || "",
    evidence: initial?.evidence || "",
    category: initial?.category || "",
    auditor: initial?.auditor || "", // Don't pre-fill with current user
  });

  return (
    <form
      onSubmit={e => {
        e.preventDefault();
        onSave(form);
      }}
      className="space-y-4"
    >
      <div>
        <label className="block text-sm font-medium mb-1">Area under Review</label>
        <Input
          value={form.area}
          onChange={e => setForm(f => ({ ...f, area: e.target.value }))}
          required
          placeholder="e.g. Marketing Fundamentals"
        />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Requirement</label>
        <Input
          value={form.requirement}
          onChange={e => setForm(f => ({ ...f, requirement: e.target.value }))}
          required
          placeholder="e.g. All campaigns must be documented"
        />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Non Conformity Evidence</label>
        <Input
          value={form.evidence}
          onChange={e => setForm(f => ({ ...f, evidence: e.target.value }))}
          required
          placeholder="e.g. No documentation found for Q2 campaign"
        />
      </div>
      <div>
  <label className="block text-sm font-medium mb-1">Category</label>
  <Select
    value={form.category}
    onValueChange={v => setForm(f => ({ ...f, category: v }))}
    required
  >
    <SelectTrigger>
      <SelectValue placeholder="Select category" />
    </SelectTrigger>
    <SelectContent>
      <SelectItem value="MAJOR">Major</SelectItem>
      <SelectItem value="MINOR">Minor</SelectItem>
    </SelectContent>
  </Select>
</div>
      <div>
        <label className="block text-sm font-medium mb-1">Auditor</label>
        <Input
          value={form.auditor}
          readOnly
          placeholder="Will be set when correction requirement is committed"
        />
      </div>
      <div className="flex gap-2 justify-end mt-4">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit">Save</Button>
      </div>
    </form>
  );
} 