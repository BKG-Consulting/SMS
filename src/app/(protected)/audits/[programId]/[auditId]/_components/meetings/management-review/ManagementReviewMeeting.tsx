"use client";

import React, { useState } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Clock, Play, FileText } from "lucide-react";
import { toast } from "sonner";
import { MeetingHeader } from "../shared/MeetingHeader";
import { useAuth } from "@/context/auth-context";
import { planningMeetingService } from "@/api/planningMeetingService";
import { RichTextEditor } from "./RichTextEditor";

// Management Review specific agenda structure
const MANAGEMENT_REVIEW_AGENDAS = [
  { key: 'min_1', label: 'MIN 1: PRELIMINARIES', isRequired: true },
  { key: 'min_2', label: 'MIN 2: READING AND CONFIRMATION OF PREVIOUS MINUTES', isRequired: true },
  { key: 'min_3', label: 'MIN 3: MATTERS ARISING - FOLLOWUP ACTIONS FROM PREVIOUS MANAGEMENT REVIEW MEETING', isRequired: true },
  { key: 'min_6', label: 'MIN 6: CUSTOMER FEEDBACK', isRequired: true },
  { key: 'min_7', label: 'MIN 7: STATUS OF RISK AND CORRECTIVE ACTION', isRequired: true },
  { key: 'min_8', label: 'MIN 8: CHANGES THAT COULD AFFECT THE MANAGEMENT SYSTEM', isRequired: true },
  { key: 'min_9', label: 'MIN 9: RECOMMENDATIONS FOR IMPROVEMENT', isRequired: true },
  { key: 'min_10', label: 'MIN 10: AOB', isRequired: false }
];

interface ManagementReviewMeetingProps {
  audit: any;
  program: any;
  attendees: any[];
  discussedAgendas: Set<number>;
  loading: boolean;
  meetingStarted: boolean;
  existingMeeting: any;
  meetingSaved: boolean;
  agendaNotes: Record<string, string>;
  discussedAgendasMR: Record<string, boolean>;
  setLoading: (loading: boolean) => void;
  setMeetingStarted: (started: boolean) => void;
  setExistingMeeting: (meeting: any) => void;
  setMeetingSaved: (saved: boolean) => void;
  setAttendees: (attendees: any[]) => void;
  setDiscussedAgendas: (agendas: Set<number>) => void;
  setAgendaNotes: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  setDiscussedAgendasMR: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
}

export const ManagementReviewMeeting = ({
  audit,
  program,
  attendees,
  loading,
  meetingStarted,
  existingMeeting,
  meetingSaved,
  agendaNotes,
  discussedAgendasMR,
  setLoading,
  setMeetingStarted,
  setExistingMeeting,
  setMeetingSaved,
  setAgendaNotes,
  setDiscussedAgendasMR
}: ManagementReviewMeetingProps) => {
  const { user, token } = useAuth();
  const [showInvitation, setShowInvitation] = useState(false);

  const handleCreateInvitation = async () => {
    if (!token || !audit?.id) return;
    
    setLoading(true);
    try {
      const meetingData = {
        type: 'MANAGEMENT_REVIEW' as const,
        scheduledAt: new Date().toISOString(),
        venue: 'Conference Room',
        agendas: MANAGEMENT_REVIEW_AGENDAS.map((agenda, index) => ({
          agendaText: agenda.label,
          order: index + 1,
          notes: ''
        })),
        attendance: attendees.map(attendee => ({
          userId: attendee.id,
          present: false
        }))
      };
      
      const meeting = await planningMeetingService.createPlanningMeeting(audit.id, meetingData);
      setExistingMeeting(meeting);
      setShowInvitation(false);
      toast.success('Management review meeting created successfully');
      
    } catch (error) {
      console.error('Failed to create meeting:', error);
      toast.error('Failed to create meeting. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleStartMeeting = async () => {
    if (!existingMeeting || !token) return;
    
    setLoading(true);
    try {
      const updatedMeeting = await planningMeetingService.startPlanningMeeting(existingMeeting.id);
      setExistingMeeting(updatedMeeting);
      setMeetingStarted(true);
      toast.success('Management review meeting started successfully');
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
      // Save agenda notes and discussed status
      const agendaUpdates = {
        add: MANAGEMENT_REVIEW_AGENDAS.map((agenda, index) => ({
          agendaText: agenda.label,
          order: index + 1,
          discussed: discussedAgendasMR[agenda.key] || false,
          notes: agendaNotes[agenda.key] || ''
        }))
      };

      await planningMeetingService.batchUpdateMeeting(existingMeeting.id, { agendas: agendaUpdates.add });
      await planningMeetingService.completePlanningMeeting(existingMeeting.id);
      
      setMeetingSaved(true);
      toast.success('Management review meeting completed successfully');
    } catch (error) {
      console.error('Failed to complete meeting:', error);
      toast.error('Failed to complete meeting. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleAgendaNoteChange = (agendaKey: string, value: string) => {
    setAgendaNotes(prev => ({
      ...prev,
      [agendaKey]: value
    }));
  };

  const handleDiscussedChange = (agendaKey: string, discussed: boolean) => {
    setDiscussedAgendasMR(prev => ({
      ...prev,
      [agendaKey]: discussed
    }));
  };

  return (
    <div className="space-y-6">
      {/* Meeting Header */}
      <Card className="border-slate-200/60 dark:border-slate-800/60 shadow-sm overflow-hidden">
        <MeetingHeader
          audit={audit}
          program={program}
          user={user}
          meetingType="management-review"
        />
      </Card>

      {/* Action Buttons */}
      <div className="flex justify-end gap-2">
        {!meetingSaved && !existingMeeting && (
          <Button 
            onClick={() => setShowInvitation(true)}
            disabled={loading}
            className="bg-[#6C63FF] hover:bg-[#6C63FF]/90 text-white"
          >
            {loading ? (
              <Clock className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Play className="h-4 w-4 mr-2" />
            )}
            Create Meeting
          </Button>
        )}
        
        {!meetingSaved && existingMeeting && !meetingStarted && (
          <Button 
            onClick={handleStartMeeting}
            disabled={loading}
            className="bg-green-600 hover:bg-green-700 text-white"
          >
            {loading ? (
              <Clock className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Play className="h-4 w-4 mr-2" />
            )}
            Start Meeting
          </Button>
        )}
        
        {meetingStarted && !meetingSaved && (
          <Button 
            onClick={handleSaveMeeting}
            disabled={loading}
            className="bg-[#6C63FF] hover:bg-[#6C63FF]/90 text-white px-8"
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
        )}
      </div>

      {/* Management Review Agenda Section */}
      <div className="flex-1 flex flex-col gap-6">
        <div className="flex items-center gap-2 mb-2">
          <FileText className="h-5 w-5" />
          <h2 className="text-lg font-semibold">Agenda & Minutes</h2>
        </div>
        <div className="space-y-4">
          {MANAGEMENT_REVIEW_AGENDAS.map((agenda) => {
            const agendaKey = agenda.key;
            const discussed = discussedAgendasMR[agendaKey] || false;
            return (
              <div key={agendaKey} className="bg-white rounded-xl shadow p-6">
                <div className="flex items-center justify-between mb-3">
                  <div className="font-semibold text-gray-800">
                    {agenda.label}
                  </div>
                  <div className="flex items-center gap-3">
                    {agenda.isRequired && (
                      <Badge variant="destructive" className="text-xs">
                        Required
                      </Badge>
                    )}
                    <Badge 
                      variant={discussed ? "default" : "secondary"}
                      className={discussed ? "bg-green-600 text-white" : ""}
                    >
                      {discussed ? "Discussed" : "Pending"}
                    </Badge>
                  </div>
                </div>
                
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={discussed}
                      onChange={(e) => handleDiscussedChange(agendaKey, e.target.checked)}
                      disabled={meetingSaved}
                      className="rounded border-gray-300"
                    />
                    <label className="text-sm text-gray-600">
                      Mark as discussed
                    </label>
                  </div>
                  
                  <div className="mt-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Notes & Minutes:
                    </label>
                    <RichTextEditor
                      value={agendaNotes[agendaKey] || ''}
                      onChange={(value) => handleAgendaNoteChange(agendaKey, value)}
                      disabled={meetingSaved}
                      placeholder={`Enter notes for ${agenda.label.toLowerCase()}...`}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Meeting Completed Message */}
      {meetingSaved && (
        <div className="flex justify-center">
          <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
              <span className="text-green-800 dark:text-green-200 font-medium">
                Management review meeting has been completed and saved successfully.
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Create Meeting Modal */}
      {showInvitation && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold mb-4">Create Management Review Meeting</h3>
            <p className="text-gray-600 mb-6">
              This will create a new management review meeting for this audit. 
              You can then start the meeting and begin taking notes.
            </p>
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setShowInvitation(false)}
                disabled={loading}
              >
                Cancel
              </Button>
              <Button
                onClick={handleCreateInvitation}
                disabled={loading}
                className="bg-[#6C63FF] hover:bg-[#6C63FF]/90 text-white"
              >
                {loading ? (
                  <Clock className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                )}
                Create Meeting
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}; 