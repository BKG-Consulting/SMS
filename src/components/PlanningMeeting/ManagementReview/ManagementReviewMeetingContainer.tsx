"use client";

import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2, Save } from 'lucide-react';
import { userService, User as ApiUser } from '@/api/userService';
import { useAuthStore } from '@/store/authStore';
import { useManagementReviewMeeting } from '@/hooks/useManagementReviewMeeting';
import { MeetingHeader } from './MeetingHeader';
import { AttendanceSection } from './AttendanceSection';
import { AgendaSection } from './AgendaSection';
import { ManagementReviewMeetingProps } from '@/types/managementReviewMeeting';
import type { UserRole } from '@/types/common';

export function ManagementReviewMeetingContainer({
  meetingId,
  programId,
  auditId
}: ManagementReviewMeetingProps) {
  const { user } = useAuthStore();
  const [attendees, setAttendees] = useState<ApiUser[]>([]);
  const [attendeesLoading, setAttendeesLoading] = useState(true);
  
  const {
    meeting,
    attendances,
    agendaNotes,
    loading,
    error,
    saving,
    updateAttendance,
    updateAgendaNote,
    saveMeeting,
    startMeeting,
    completeMeeting
  } = useManagementReviewMeeting(meetingId);

  // Check if user can manage this meeting
  const canManage = user && meeting && (
    user.id === meeting.createdBy || 
    user.roles?.some((role: UserRole) => ['MR', 'SYSTEM_ADMIN'].includes(role.name))
  );

  // Fetch attendees
  useEffect(() => {
    const fetchAttendees = async () => {
      try {
        setAttendeesLoading(true);
        const response = await userService.getUsers();
        const eligible = response.data.users.filter(
          (user) =>
            user.roles &&
            user.roles.some((role) => role.name && role.name.toUpperCase() !== 'USER')
        );
        setAttendees(eligible);
        
        // Initialize attendance for new attendees
        const newAttendances = { ...attendances };
        eligible.forEach(attendee => {
          if (!(attendee.id in newAttendances)) {
            newAttendances[attendee.id] = false;
          }
        });
      } catch (error) {
        console.error('Failed to fetch attendees:', error);
      } finally {
        setAttendeesLoading(false);
      }
    };

    fetchAttendees();
  }, []);

  const handleToggleAttendance = (userId: string) => {
    const currentStatus = attendances[userId] || false;
    updateAttendance(userId, !currentStatus);
  };

  const handleAgendaNoteChange = (agendaKey: string, value: string) => {
    updateAgendaNote(agendaKey, value);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-blue-500 mx-auto mb-4" />
          <p className="text-gray-600">Loading meeting details...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-500 mb-4">
            <svg className="h-12 w-12 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <h2 className="text-lg font-semibold text-gray-900 mb-2">Error Loading Meeting</h2>
          <p className="text-gray-600">{error}</p>
        </div>
      </div>
    );
  }

  if (!meeting) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-lg font-semibold text-gray-900 mb-2">Meeting Not Found</h2>
          <p className="text-gray-600">The requested meeting could not be found.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <MeetingHeader
        meeting={meeting}
        onStartMeeting={startMeeting}
        onCompleteMeeting={completeMeeting}
        canManage={canManage}
      />

      {/* Main Content */}
      <div className="flex-1 flex flex-col md:flex-row gap-8 px-8 py-6">
        {/* Attendees Section */}
        <AttendanceSection
          attendees={attendees}
          attendances={attendances}
          loading={attendeesLoading}
          onToggleAttendance={handleToggleAttendance}
          canManage={canManage}
        />

        {/* Agenda Section */}
        <AgendaSection
          agendaNotes={agendaNotes}
          onAgendaNoteChange={handleAgendaNoteChange}
          canEdit={canManage}
        />
      </div>

      {/* Sticky Save Button */}
      {canManage && (
        <div className="sticky bottom-0 left-0 w-full bg-white border-t shadow-sm flex justify-end px-8 py-4 z-20">
          <Button
            onClick={saveMeeting}
            disabled={saving}
            className="flex items-center gap-2"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {saving ? 'Saving...' : 'Save Meeting'}
          </Button>
        </div>
      )}
    </div>
  );
} 