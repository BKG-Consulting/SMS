"use client";

import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { AlertCircle, AlertTriangle, ArrowRight, Calendar, Plus, Users } from "lucide-react";
import React from "react";
import { MeetingType } from "../hooks/useMeetingCreation";

type Props = {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  programs: any[];
  programsLoading: boolean;
  programsError: string | null;
  selectedProgram: any | null;
  selectedAudit: any | null;
  audits: any[];
  selectedMeetingType: MeetingType;
  onProgramChange: (id: string) => void;
  onAuditChange: (id: string) => void;
  onMeetingTypeChange: (t: MeetingType) => void;
  auditsLoading: boolean;
  eligibilityOk: boolean;
  creatingMeeting: boolean;
  onCreate: () => void;
  // attendees
  loadingAttendees: boolean;
  meetingAttendees: any[];
  selectedAttendees: string[];
  setSelectedAttendees: (ids: string[]) => void;
  // MR fields
  meetingStartTime: string;
  setMeetingStartTime: (v: string) => void;
  meetingEndTime: string;
  setMeetingEndTime: (v: string) => void;
  meetingVenue: string;
  setMeetingVenue: (v: string) => void;
};

export function CreateMeetingModal(props: Props) {
  const {
    open,
    onOpenChange,
    programs,
    programsLoading,
    programsError,
    selectedProgram,
    selectedAudit,
    audits,
    selectedMeetingType,
    onProgramChange,
    onAuditChange,
    onMeetingTypeChange,
    auditsLoading,
    eligibilityOk,
    creatingMeeting,
    onCreate,
    loadingAttendees,
    meetingAttendees,
    selectedAttendees,
    setSelectedAttendees,
    meetingStartTime,
    setMeetingStartTime,
    meetingEndTime,
    setMeetingEndTime,
    meetingVenue,
    setMeetingVenue,
  } = props;

  const meetingTypeOptions = [
    { value: "PLANNING", label: "Planning Meeting", description: "Initial audit planning and scope definition" },
    { value: "OPENING", label: "Opening Meeting", description: "Kick-off meeting with auditee" },
    { value: "CLOSING", label: "Closing Meeting", description: "Final meeting to present findings" },
    { value: "MANAGEMENT_REVIEW", label: "Management Review", description: "Management review of audit results (MR Only)" },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Plus className="h-5 w-5" />
            Create New Meeting
          </DialogTitle>
          <DialogDescription>
            Select the meeting type, audit program, and audit to create a new meeting
          </DialogDescription>
        </DialogHeader>

        {programsLoading ? (
          <div className="flex items-center justify-center py-8">
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 border-2 border-slate-300 border-t-blue-600 rounded-full animate-spin" />
              <span className="text-slate-600">Loading programs...</span>
            </div>
          </div>
        ) : programsError ? (
          <div className="text-red-500 py-8 text-center">{programsError}</div>
        ) : (
          <div className="space-y-6">
            {/* Meeting Type Selection */}
            <div>
              <Label htmlFor="meetingType">Meeting Type *</Label>
              <Select value={selectedMeetingType} onValueChange={(v) => onMeetingTypeChange(v as MeetingType)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select meeting type" />
                </SelectTrigger>
                <SelectContent>
                  {meetingTypeOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      <div>
                        <div className="font-medium">{option.label}</div>
                        <div className="text-xs text-gray-500">{option.description}</div>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Program */}
            <div>
              <Label htmlFor="auditProgram">Audit Program *</Label>
              <Select value={selectedProgram?.id || ""} onValueChange={onProgramChange}>
                <SelectTrigger>
                  <SelectValue placeholder="Select an audit program" />
                </SelectTrigger>
                <SelectContent>
                  {programs.map((program: any) => (
                    <SelectItem key={program.id} value={program.id}>
                      {program.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Audit */}
            {selectedProgram && (
              <div>
                <Label htmlFor="audit">Audit *</Label>
                <Select value={selectedAudit?.id || ""} onValueChange={onAuditChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select an audit" />
                  </SelectTrigger>
                  <SelectContent>
                    {audits.map((audit: any) => (
                      <SelectItem key={audit.id} value={audit.id}>
                        <div className="flex flex-col">
                          <div className="font-medium">#{audit.auditNo} - {audit.type?.replace(/_/g, ' ') || 'Unknown Type'}</div>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {auditsLoading && (
                  <div className="text-xs text-blue-600 mt-2">Loading audits for selected program...</div>
                )}
              </div>
            )}

            {/* MR Details */}
            {selectedMeetingType === 'MANAGEMENT_REVIEW' && (
              <div className="space-y-4">
                <div>
                  <Label htmlFor="meetingDate">Meeting Date</Label>
                  <input
                    type="date"
                    id="meetingDate"
                    value={selectedAudit?.managementReviewDate || ''}
                    disabled
                    className="w-full border border-gray-300 rounded-lg p-3 mt-1 bg-gray-50 text-gray-600"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="startTime">Start Time *</Label>
                    <input type="time" id="startTime" value={meetingStartTime} onChange={(e) => setMeetingStartTime(e.target.value)} className="w-full border border-gray-300 rounded-lg p-3 mt-1 focus:ring-2 focus:ring-blue-500 focus:border-blue-500" required />
                  </div>
                  <div>
                    <Label htmlFor="endTime">End Time *</Label>
                    <input type="time" id="endTime" value={meetingEndTime} onChange={(e) => setMeetingEndTime(e.target.value)} className="w-full border border-gray-300 rounded-lg p-3 mt-1 focus:ring-2 focus:ring-blue-500 focus:border-blue-500" required />
                  </div>
                </div>
                <div>
                  <Label htmlFor="venue">Meeting Venue *</Label>
                  <input type="text" id="venue" value={meetingVenue} onChange={(e) => setMeetingVenue(e.target.value)} placeholder="e.g., Conference Room A, Board Room" className="w-full border border-gray-300 rounded-lg p-3 mt-1 focus:ring-2 focus:ring-blue-500 focus:border-blue-500" required />
                </div>
              </div>
            )}

            {/* Attendees (non opening/closing) */}
            {selectedAudit && selectedMeetingType && selectedMeetingType !== 'OPENING' && selectedMeetingType !== 'CLOSING' && (
              <div>
                <Label>Meeting Attendees</Label>
                {loadingAttendees ? (
                  <div className="flex items-center justify-center py-4">
                    <div className="flex items-center space-x-2">
                      <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                      <span className="text-sm text-gray-600">Loading attendees...</span>
                    </div>
                  </div>
                ) : meetingAttendees.length > 0 ? (
                  <div className="space-y-2 max-h-48 overflow-y-auto border border-gray-200 rounded-lg p-3">
                    {meetingAttendees.map((attendee: any) => (
                      <label key={attendee.userId} className="flex items-center space-x-3 cursor-pointer hover:bg-gray-50 p-2 rounded">
                        <input
                          type="checkbox"
                          checked={selectedAttendees.includes(attendee.userId)}
                          onChange={(e) => {
                            if (e.target.checked) setSelectedAttendees([...selectedAttendees, attendee.userId]);
                            else setSelectedAttendees(selectedAttendees.filter((id) => id !== attendee.userId));
                          }}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <div className="flex-1">
                          <div className="text-sm font-medium">{attendee.user.firstName} {attendee.user.lastName}</div>
                          <div className="text-xs text-gray-500">{attendee.user.email} • {attendee.role}</div>
                        </div>
                      </label>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-4 text-gray-500">
                    <Users className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                    <p className="text-sm">No attendees found for this meeting type</p>
                  </div>
                )}
              </div>
            )}

            {/* Opening/Closing info */}
            {selectedAudit && (selectedMeetingType === 'OPENING' || selectedMeetingType === 'CLOSING') && (
              <div>
                <Label>{selectedMeetingType === 'OPENING' ? 'Opening' : 'Closing'} Meeting</Label>
                <div className="text-center py-4 text-gray-500">
                  <Users className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                  <p className="text-sm">{selectedMeetingType === 'OPENING' ? 'Opening' : 'Closing'} meetings use predefined agendas</p>
                  <p className="text-xs mt-1">Attendance will be managed in the meeting page</p>
                </div>
                <p className="text-xs text-gray-500 mt-2">Predefined agendas and attendance marking will be available in the {selectedMeetingType.toLowerCase()} meeting page</p>
              </div>
            )}
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={onCreate} disabled={!selectedProgram || !selectedAudit || !eligibilityOk || creatingMeeting}>
            {creatingMeeting ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                Creating...
              </>
            ) : !selectedAudit ? (
              <>
                <Calendar className="h-4 w-4 mr-2" />
                Select a valid audit
              </>
            ) : !eligibilityOk ? (
              <>
                <Calendar className="h-4 w-4 mr-2" />
                Team Leader Only
              </>
            ) : (
              <>
                Create {selectedMeetingType} Meeting
                <ArrowRight className="h-4 w-4 ml-2" />
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

