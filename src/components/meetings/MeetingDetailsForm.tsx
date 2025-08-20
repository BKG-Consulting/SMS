"use client";

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Clock } from "lucide-react";
import { usePermissionCheck } from "@/hooks/usePermissionCheck";

interface MeetingDetailsFormProps {
  auditPrograms: any[];
  loadingAuditPrograms: boolean;
  selectedProgramId: string;
  selectedAuditId: string;
  meetingType: string;
  notes: string;
  onProgramChange: (programId: string) => void;
  onAuditChange: (auditId: string) => void;
  onMeetingTypeChange: (type: string) => void;
  onNotesChange: (notes: string) => void;
}

export default function MeetingDetailsForm({
  auditPrograms,
  loadingAuditPrograms,
  selectedProgramId,
  selectedAuditId,
  meetingType,
  notes,
  onProgramChange,
  onAuditChange,
  onMeetingTypeChange,
  onNotesChange
}: MeetingDetailsFormProps) {
  const { hasPermission } = usePermissionCheck();
  const selectedProgram = auditPrograms.find(p => p.id === selectedProgramId);

  // Permission state for Management Review
  const [canCreateManagementReview, setCanCreateManagementReview] = useState<boolean | null>(null);

  // Check permissions on mount
  useEffect(() => {
    checkPermissions();
  }, []);

  const checkPermissions = async () => {
    try {
      const managementReviewPermission = await hasPermission('managementReview:create');
      setCanCreateManagementReview(managementReviewPermission);
    } catch (error) {
      console.error('Error checking Management Review permission:', error);
      setCanCreateManagementReview(false);
    }
  };

  // Debug permissions
  console.log('🔐 Management Review Permission:', {
    canCreateManagementReview
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="h-5 w-5" />
          Meeting Details
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="program">Audit Program</Label>
            <Select 
              value={selectedProgramId} 
              onValueChange={onProgramChange}
              disabled={loadingAuditPrograms}
            >
              <SelectTrigger>
                <SelectValue placeholder={loadingAuditPrograms ? "Loading..." : "Select audit program"} />
              </SelectTrigger>
              <SelectContent>
                {loadingAuditPrograms ? (
                  <SelectItem value="loading" disabled>Loading audit programs...</SelectItem>
                ) : (
                  auditPrograms.map((program) => (
                    <SelectItem key={program.id} value={program.id}>
                      {program.title}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="audit">Audit</Label>
            <Select 
              value={selectedAuditId} 
              onValueChange={onAuditChange}
              disabled={loadingAuditPrograms || !selectedProgramId}
            >
              <SelectTrigger>
                <SelectValue placeholder={
                  loadingAuditPrograms 
                    ? "Loading..." 
                    : !selectedProgramId 
                      ? "Select audit program first" 
                      : "Select audit"
                } />
              </SelectTrigger>
              <SelectContent>
                {loadingAuditPrograms ? (
                  <SelectItem value="loading" disabled>Loading audits...</SelectItem>
                ) : !selectedProgramId ? (
                  <SelectItem value="no-program" disabled>Please select an audit program first</SelectItem>
                ) : (
                  selectedProgram?.audits?.map((audit: any) => (
                    <SelectItem key={audit.id} value={audit.id}>
                      {audit.auditNo} - {audit.type}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="type">Meeting Type</Label>
            <Select 
              value={meetingType} 
              onValueChange={onMeetingTypeChange}
              disabled={loadingAuditPrograms || !selectedAuditId}
            >
              <SelectTrigger>
                <SelectValue placeholder={
                  loadingAuditPrograms 
                    ? "Loading..." 
                    : !selectedAuditId 
                      ? "Select audit first" 
                      : "Select meeting type"
                } />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="OPENING">Opening Meeting</SelectItem>
                <SelectItem value="CLOSING">Closing Meeting</SelectItem>
                <SelectItem value="PLANNING">Planning Meeting</SelectItem>
                {canCreateManagementReview && (
                  <SelectItem value="MANAGEMENT_REVIEW">Management Review Meeting</SelectItem>
                )}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="notes">Notes</Label>
            <Input
              id="notes"
              value={notes}
              onChange={(e) => onNotesChange(e.target.value)}
              placeholder="Meeting notes..."
              disabled={loadingAuditPrograms}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
} 