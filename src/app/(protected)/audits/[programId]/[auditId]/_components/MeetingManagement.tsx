"use client";

import { useState } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Users } from "lucide-react";
import { MeetingType, MeetingManagementProps } from "./meetings/types";
import { useMeetingState } from "./meetings/hooks/useMeetingState";
import { MeetingTypeSelector } from "./meetings/MeetingTypeSelector";
import { OpeningMeeting } from "./meetings/opening/OpeningMeeting";
import { ClosingMeeting } from "./meetings/closing/ClosingMeeting";
import { ManagementReviewMeeting } from "./meetings/management-review/ManagementReviewMeeting";

export default function MeetingManagement({ 
  audit, 
  program
}: MeetingManagementProps) {
  const [meetingType, setMeetingType] = useState<MeetingType>('opening');
  
  const {
    attendees,
    discussedAgendas,
    loading,
    meetingStarted,
    existingMeeting,
    meetingSaved,
    agendaNotes,
    discussedAgendasMR,
    meetingCompletionStatus,
    canManageMeeting,
    setLoading,
    setMeetingStarted,
    setExistingMeeting,
    setMeetingSaved,
    setAttendees,
    setDiscussedAgendas,
    setAgendaNotes,
    setDiscussedAgendasMR
  } = useMeetingState(audit, meetingType);

  if (!canManageMeeting) {
    return (
      <Card className="border-slate-200/60 dark:border-slate-800/60">
        <CardContent className="flex flex-col items-center justify-center py-12">
          <Users className="h-12 w-12 text-slate-400 mb-4" />
          <h3 className="text-lg font-medium text-slate-900 dark:text-slate-100 mb-2">
            Meeting Management
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 text-center">
            Only team leaders and auditors can manage opening, closing, and management review meetings.
          </p>
        </CardContent>
      </Card>
    );
  }

  const renderMeetingContent = () => {
    const commonProps = {
      audit,
      program,
      attendees,
      discussedAgendas,
      loading,
      meetingStarted,
      existingMeeting,
      meetingSaved,
      setLoading,
      setMeetingStarted,
      setExistingMeeting,
      setMeetingSaved,
      setAttendees,
      setDiscussedAgendas
    };

    switch (meetingType) {
      case 'opening':
        return <OpeningMeeting {...commonProps} />;
      case 'closing':
        return <ClosingMeeting {...commonProps} />;
      case 'management-review':
        return (
          <ManagementReviewMeeting 
            {...commonProps}
            agendaNotes={agendaNotes}
            discussedAgendasMR={discussedAgendasMR}
            setAgendaNotes={setAgendaNotes}
            setDiscussedAgendasMR={setDiscussedAgendasMR}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Meeting Type Selector */}
      <Card className="border-slate-200/60 dark:border-slate-800/60 shadow-sm">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <MeetingTypeSelector
              meetingType={meetingType}
              setMeetingType={setMeetingType}
              meetingCompletionStatus={meetingCompletionStatus}
              existingMeeting={existingMeeting}
              canManageMeeting={canManageMeeting}
            />
          </div>
        </CardContent>
      </Card>

      {/* Meeting Content */}
      {renderMeetingContent()}
    </div>
  );
}
