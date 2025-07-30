"use client";

import React from 'react';
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Clock } from "lucide-react";
import { toast } from "sonner";
import { MeetingHeader } from "../shared/MeetingHeader";
import { AttendeeList } from "../shared/AttendeeList";
import { AgendaList } from "../shared/AgendaList";
import { useAuth } from "@/context/auth-context";
import { createMeeting, startMeeting, completeMeeting, updateMeeting, updateAttendancePresent, updateAgendaDiscussed } from "@/api/meetingService";

// Closing meeting specific agenda
const CLOSING_MEETING_AGENDA = [
  "Introduction and Registration",
  "Thanking the Auditee",
  "Reconfirmation audit Objectives and scope and criteria",
  "Mention of principles of sampling followed in auditing",
  "Presentation of the findings - summary Positives, Observation and nonconformities in detail",
  "Presentation of conclusion and opinion",
  "Discussion on the findings",
  "Corrective action dates",
  "Follow up dates",
  "Reconfirmation of confidentiality"
];

interface ClosingMeetingProps {
  audit: any;
  program: any;
  attendees: any[];
  discussedAgendas: Set<number>;
  loading: boolean;
  meetingStarted: boolean;
  existingMeeting: any;
  meetingSaved: boolean;
  setLoading: (loading: boolean) => void;
  setMeetingStarted: (started: boolean) => void;
  setExistingMeeting: (meeting: any) => void;
  setMeetingSaved: (saved: boolean) => void;
  setAttendees: React.Dispatch<React.SetStateAction<any[]>>;
  setDiscussedAgendas: React.Dispatch<React.SetStateAction<Set<number>>>;
}

export const ClosingMeeting = ({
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
}: ClosingMeetingProps) => {
  const { user, token } = useAuth();

  const handleStartMeeting = async () => {
    if (!token || !audit?.id) return;
    
    setLoading(true);
    try {
      let meeting = existingMeeting;
      
      // If no existing meeting, create one first
      if (!meeting) {
        const meetingData = {
          type: 'CLOSING' as const,
          scheduledAt: new Date().toISOString(),
          venue: 'Conference Room',
          agendas: CLOSING_MEETING_AGENDA,
          attendance: attendees.map(attendee => ({
            userId: attendee.id,
            present: false
          }))
        };
        
        meeting = await createMeeting(audit.id, meetingData, token);
        setExistingMeeting(meeting);
      }
      
      // Start the meeting
      if (meeting && meeting.status !== 'ACTIVE') {
        const updatedMeeting = await startMeeting(meeting.id, token);
        setExistingMeeting(updatedMeeting);
      }
      
      setMeetingStarted(true);
      toast.success('Closing meeting started successfully');
      
    } catch (error) {
      console.error('Failed to start meeting:', error);
      toast.error('Failed to start meeting. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveMeeting = async () => {
    if (!existingMeeting || !token) return;
    
    setLoading(true);
    try {
      await completeMeeting(existingMeeting.id, token);
      setMeetingSaved(true);
      toast.success('Closing meeting completed successfully');
    } catch (error) {
      console.error('Failed to complete meeting:', error);
      toast.error('Failed to complete meeting. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleAttendance = async (attendeeId: string) => {
    if (meetingSaved) return;
    
    const attendee = attendees.find(a => a.id === attendeeId);
    if (!attendee) return;
    
    const newPresentState = !attendee.isPresent;
    
    // Optimistic UI update
    setAttendees((prev: any[]) => prev.map((a: any) => 
      a.id === attendeeId ? { ...a, isPresent: newPresentState } : a
    ));
    
    // Backend update
    if (existingMeeting && token) {
      try {
        const attendanceRecord = existingMeeting.attendances?.find((a: any) => a.userId === attendeeId);
        
        if (attendanceRecord && attendanceRecord.id) {
          await updateAttendancePresent(attendanceRecord.id, newPresentState, token);
        } else {
          const attendanceUpdates: Record<string, { present: boolean; remarks: string }> = {};
          attendanceUpdates[attendeeId] = {
            present: newPresentState,
            remarks: newPresentState ? 'Present' : 'Absent'
          };
          
          await updateMeeting(existingMeeting.id, { attendanceUpdates }, token);
        }
      } catch (error) {
        console.error('Failed to update attendance:', error);
        // Revert UI state on error
        setAttendees((prev: any[]) => prev.map((a: any) => 
          a.id === attendeeId ? { ...a, isPresent: !newPresentState } : a
        ));
        toast.error('Failed to update attendance');
      }
    }
  };

  const handleToggleAgenda = async (agendaIndex: number) => {
    if (meetingSaved) return;
    
    const newDiscussedState = !discussedAgendas.has(agendaIndex);
    
    // Optimistic UI update
    setDiscussedAgendas((prev: Set<number>) => {
      const newSet = new Set(prev);
      if (newDiscussedState) {
        newSet.add(agendaIndex);
      } else {
        newSet.delete(agendaIndex);
      }
      return newSet;
    });
    
    // Backend update
    if (existingMeeting && token) {
      try {
        const agendaText = CLOSING_MEETING_AGENDA[agendaIndex];
        const agendaRecord = existingMeeting.agendas?.find((a: any) => a.agendaText === agendaText);
        
        if (agendaRecord && agendaRecord.id) {
          await updateAgendaDiscussed(agendaRecord.id, newDiscussedState, token);
        }
      } catch (error) {
        console.error('Failed to update agenda:', error);
        // Revert UI state on error
        setDiscussedAgendas((prev: Set<number>) => {
          const newSet = new Set(prev);
          if (!newDiscussedState) {
            newSet.add(agendaIndex);
          } else {
            newSet.delete(agendaIndex);
          }
          return newSet;
        });
        toast.error('Failed to update agenda discussed state');
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Meeting Header */}
      <Card className="border-slate-200/60 dark:border-slate-800/60 shadow-sm overflow-hidden">
        <MeetingHeader
          audit={audit}
          program={program}
          user={user}
          meetingType="closing"
        />
      </Card>

      {/* Meeting Content */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <AttendeeList
          attendees={attendees}
          onToggleAttendance={handleToggleAttendance}
          meetingSaved={meetingSaved}
        />
        
        <AgendaList
          agendaItems={CLOSING_MEETING_AGENDA}
          discussedAgendas={discussedAgendas}
          onToggleAgenda={handleToggleAgenda}
          meetingSaved={meetingSaved}
        />
      </div>

      {/* Action Buttons */}
      {!meetingSaved && existingMeeting && (
        <div className="flex justify-end">
          <Button 
            onClick={handleStartMeeting}
            disabled={loading}
            className={`${
              meetingStarted 
                ? 'bg-blue-600 hover:bg-blue-700' 
                : 'bg-green-600 hover:bg-green-700'
            } text-white`}
          >
            {loading ? (
              <Clock className="h-4 w-4 mr-2 animate-spin" />
            ) : meetingStarted ? (
              <CheckCircle2 className="h-4 w-4 mr-2" />
            ) : (
              <CheckCircle2 className="h-4 w-4 mr-2" />
            )}
            {meetingStarted ? 'Meeting Active' : 'Start Meeting'}
          </Button>
        </div>
      )}

      {/* Save Meeting Button */}
      {meetingStarted && !meetingSaved && (
        <div className="flex justify-end">
          <Button 
            onClick={handleSaveMeeting}
            disabled={loading}
            className="bg-[#00A79D] hover:bg-[#00A79D]/90 text-white px-8"
          >
            {loading ? (
              <>
                <Clock className="h-4 w-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4 mr-2" />
                Complete & Save Meeting
              </>
            )}
          </Button>
        </div>
      )}
      
      {/* Meeting Completed Message */}
      {meetingSaved && (
        <div className="flex justify-center">
          <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
              <span className="text-green-800 dark:text-green-200 font-medium">
                Closing meeting has been completed and saved successfully.
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}; 