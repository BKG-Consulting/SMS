"use client";

import React from 'react';
import { useRouter } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { Save } from "lucide-react";
import { useMeetingCreation } from "@/hooks/useMeetingCreation";
import MeetingDetailsForm from "./MeetingDetailsForm";
import MeetingDetailsFormSkeleton from "./MeetingDetailsFormSkeleton";
import AttendeesSection from "./AttendeesSection";
import AgendasSection from "./AgendasSection";
import OpeningMeetingView from "./OpeningMeetingView";
import ClosingMeetingView from "./ClosingMeetingView";
import PlanningMeetingView from "./PlanningMeetingView";
import ManagementReviewView from "./ManagementReviewView";

interface CreateMeetingFormProps {
  onSuccess: () => void;
  onCancel: () => void;
  initialMeetingType?: string;
}

export default function CreateMeetingForm({ onSuccess, onCancel, initialMeetingType = '' }: CreateMeetingFormProps) {
  const router = useRouter();
  const {
    loading,
    loadingAuditPrograms,
    loadingAttendees,
    loadingAgendas,
    checkingExistingMeeting,
    auditPrograms,
    existingMeeting,
    fullMeetingData,
    formData,
    updateFormData,
    handleToggleAttendance,
    handleToggleAgendaDiscussed,
    handleAddAgenda,
    handleRemoveAgenda,
    handleSaveMeeting
  } = useMeetingCreation();

  // Set initial meeting type if provided
  React.useEffect(() => {
    if (initialMeetingType && !formData.meetingType) {
      updateFormData({ meetingType: initialMeetingType });
    }
  }, [initialMeetingType, formData.meetingType, updateFormData]);

  // Redirect to Management Review page when Management Review is selected
  React.useEffect(() => {
    if (formData.meetingType === 'MANAGEMENT_REVIEW' && formData.selectedAuditId) {
      router.push(`/audit-management/meetings/management-review/${formData.selectedAuditId}`);
    }
  }, [formData.meetingType, formData.selectedAuditId, router]);

  const handleSave = () => {
    handleSaveMeeting(onSuccess);
  };

  const handleViewExistingMeeting = (meetingId: string) => {
    // Navigate to the appropriate meeting page based on type
    const basePath = `/audits/${formData.selectedProgramId}/${formData.selectedAuditId}`;
    
    switch (formData.meetingType) {
      case 'OPENING':
        router.push(`${basePath}/opening-meeting?meetingId=${meetingId}`);
        break;
      case 'CLOSING':
        router.push(`${basePath}/closing-meeting?meetingId=${meetingId}`);
        break;
      case 'PLANNING':
        router.push(`${basePath}/planning-meeting?meetingId=${meetingId}`);
        break;
      case 'MANAGEMENT_REVIEW':
        router.push(`/audit-management/meetings/management-review/${formData.selectedAuditId}`);
        break;
      default:
        router.push(`${basePath}/meetings`);
    }
  };

  // Get tenant name from user context
  const tenantName = "Aurora Institute of Management"; // This should come from user context

  // Show organized view directly if a meeting already exists
  if (existingMeeting && fullMeetingData && tenantName) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <Button 
            variant="outline" 
            onClick={() => window.history.back()}
            className="flex items-center gap-2"
          >
            ← Go Back
          </Button>
          <Button 
            onClick={() => handleViewExistingMeeting(existingMeeting.id)}
            className="flex items-center gap-2"
          >
            View in Full Page
          </Button>
        </div>
        
        {formData.meetingType === 'OPENING' && (
          <OpeningMeetingView meeting={fullMeetingData} tenantName={tenantName} />
        )}
        
        {formData.meetingType === 'CLOSING' && (
          <ClosingMeetingView meeting={fullMeetingData} tenantName={tenantName} />
        )}
        
        {formData.meetingType === 'PLANNING' && (
          <PlanningMeetingView meeting={fullMeetingData} tenantName={tenantName} />
        )}
        
        {formData.meetingType === 'MANAGEMENT_REVIEW' && (
          <ManagementReviewView meeting={fullMeetingData} tenantName={tenantName} />
        )}
        

      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Meeting Details Section */}
      {loadingAuditPrograms ? (
        <MeetingDetailsFormSkeleton />
      ) : (
      <MeetingDetailsForm
        auditPrograms={auditPrograms}
        loadingAuditPrograms={loadingAuditPrograms}
        selectedProgramId={formData.selectedProgramId}
        selectedAuditId={formData.selectedAuditId}
        meetingType={formData.meetingType}
        notes={formData.notes}
        onProgramChange={(programId) => updateFormData({ selectedProgramId: programId, selectedAuditId: '' })}
        onAuditChange={(auditId) => updateFormData({ selectedAuditId: auditId })}
        onMeetingTypeChange={(type) => updateFormData({ meetingType: type })}
        onNotesChange={(notes) => updateFormData({ notes })}
      />
      )}

      {/* Checking for existing meeting */}
      {checkingExistingMeeting && (
        <div className="flex items-center justify-center py-8">
          <div className="text-center">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-blue-600 border-t-transparent mx-auto mb-4" />
            <p className="text-gray-600">Checking for existing meetings...</p>
          </div>
        </div>
      )}

      {/* Attendees Section */}
      {!checkingExistingMeeting && (
      <AttendeesSection
        attendees={formData.attendees}
        loadingAttendees={loadingAttendees}
        onToggleAttendance={handleToggleAttendance}
      />
      )}

      {/* Agendas Section - Only for non-Management Review meetings */}
      {!checkingExistingMeeting && formData.meetingType !== 'MANAGEMENT_REVIEW' && (
      <AgendasSection
        agendas={formData.agendas}
        newAgendaText={formData.newAgendaText}
        loadingAgendas={loadingAgendas}
        onNewAgendaTextChange={(text) => updateFormData({ newAgendaText: text })}
        onAddAgenda={handleAddAgenda}
        onToggleAgendaDiscussed={handleToggleAgendaDiscussed}
        onRemoveAgenda={handleRemoveAgenda}
      />
      )}



      {/* Action Buttons */}
      {!checkingExistingMeeting && (
      <div className="flex justify-end gap-4">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button onClick={handleSave} disabled={loading || loadingAuditPrograms || loadingAttendees || loadingAgendas || checkingExistingMeeting}>
          <Save className="h-4 w-4 mr-2" />
          {loading ? 'Creating...' : 'Create Meeting'}
        </Button>
      </div>
      )}
    </div>
  );
} 