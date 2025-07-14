"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { auditProgramService, UpdateAuditData } from "@/api/auditProgramService";
import { Target, Gavel, Settings, Building2, Save, Loader2 } from "lucide-react";
import { useAuditStore } from "@/store/auditStore";

interface AuditDetailsFormProps {
  audit: any;
  onSave: () => Promise<void>;
  canEdit: boolean;
}

const AUDIT_TYPES = [
  { value: 'FIRST_INTERNAL', label: 'First Internal Audit' },
  { value: 'FIRST_SURVEILLANCE', label: 'First Surveillance Audit' },
  { value: 'SECOND_INTERNAL', label: 'Second Internal Audit' },
  { value: 'SECOND_SURVEILLANCE', label: 'Second Surveillance Audit' },
  { value: 'THIRD_INTERNAL', label: 'Third Internal Audit' },
  { value: 'RECERTIFICATION', label: 'Recertification Audit' },
];

export default function AuditDetailsForm({ audit, onSave, canEdit }: AuditDetailsFormProps) {
  const [formData, setFormData] = useState({
    type: audit.type || '',
    objectives: audit.objectives || '',
    scope: audit.scope || '',
    criteria: audit.criteria || '',
    methods: audit.methods || '',
  });
  const [isSaving, setIsSaving] = useState(false);
  const { setCurrentAudit } = useAuditStore();

  useEffect(() => {
    setFormData({
      type: audit.type || '',
      objectives: audit.objectives || '',
      scope: audit.scope || '',
      criteria: audit.criteria || '',
      methods: audit.methods || '',
    });
  }, [audit]);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    try {
      setIsSaving(true);
      // Normalize fields to arrays for backend
      const normalizeToArray = (val: string) =>
        val && typeof val === 'string'
          ? val.split('\n').map(s => s.trim()).filter(Boolean)
          : Array.isArray(val) ? val : [];
      const updateData: UpdateAuditData = {
        ...formData,
        objectives: normalizeToArray(formData.objectives),
        criteria: normalizeToArray(formData.criteria),
        scope: normalizeToArray(formData.scope),
        methods: normalizeToArray(formData.methods),
      };
      const response = await auditProgramService.updateAudit(audit.id, updateData);
      toast.success("Audit details saved successfully!");
      setCurrentAudit(response.audit);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to save audit details.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Manage Audit Details</CardTitle>
        <CardDescription>
          Update the core planning details for this audit. Changes can only be made while the program is in DRAFT.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <Label htmlFor="type" className="flex items-center gap-2"><Gavel className="h-4 w-4" />Audit Type</Label>
            <Select 
              value={formData.type} 
              onValueChange={(value) => handleInputChange("type", value)}
              disabled={!canEdit}
            >
              <SelectTrigger id="type">
                <SelectValue placeholder="Select audit type" />
              </SelectTrigger>
              <SelectContent>
                {AUDIT_TYPES.map((type) => (
                  <SelectItem key={type.value} value={type.value}>
                    {type.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="scope" className="flex items-center gap-2"><Building2 className="h-4 w-4" />Audit Scope</Label>
            <Input
              id="scope"
              placeholder="e.g., IT Department, HR Department"
              value={formData.scope}
              onChange={(e) => handleInputChange("scope", e.target.value)}
              disabled={!canEdit}
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="objectives" className="flex items-center gap-2"><Target className="h-4 w-4" />Audit Objectives</Label>
          <Textarea
            id="objectives"
            placeholder="Define the specific goals for this audit..."
            value={formData.objectives}
            onChange={(e) => handleInputChange("objectives", e.target.value)}
            className="min-h-[100px]"
            disabled={!canEdit}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="criteria" className="flex items-center gap-2"><Gavel className="h-4 w-4" />Audit Criteria</Label>
          <Textarea
            id="criteria"
            placeholder="e.g., ISO 9001:2015 Clauses 4-10, Company Quality Manual"
            value={formData.criteria}
            onChange={(e) => handleInputChange("criteria", e.target.value)}
            className="min-h-[80px]"
            disabled={!canEdit}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="methods" className="flex items-center gap-2"><Settings className="h-4 w-4" />Audit Methods</Label>
          <Input
            id="methods"
            placeholder="e.g., Interviews, Document Review, Observation"
            value={formData.methods}
            onChange={(e) => handleInputChange("methods", e.target.value)}
            disabled={!canEdit}
          />
        </div>
        
        {canEdit && (
          <div className="flex justify-end">
            <Button onClick={handleSave} disabled={isSaving}>
              {isSaving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  Save Details
                </>
              )}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
} 