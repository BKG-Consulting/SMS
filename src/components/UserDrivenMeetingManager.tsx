"use client";

import React, { useState, useEffect } from 'react';
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { 
  Calendar, 
  Users, 
  FileText, 
  CheckCircle2, 
  Clock, 
  Plus, 
  Trash2,
  Save,
  Edit3
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/auth-context";
import { usePermissionAction } from "@/hooks/usePermissionAction";
import {
  createOpeningMeetingUserDriven,
  createClosingMeetingUserDriven,
  getDefaultOpeningAgendas,
  getDefaultClosingAgendas,
  formatAttendanceForAPI,
  formatAgendasForAPI,
  type MeetingAttendance,
  type MeetingAgenda
} from "@/api/optimizedMeetingService";

interface UserDrivenMeetingManagerProps {
  audit: any;
  program: any;
  meetingType: 'OPENING' | 'CLOSING';
  eligibleAttendees: any[];
  onMeetingCreated?: (meeting: any) => void;
  onCancel?: () => void;
}

export const UserDrivenMeetingManager: React.FC<UserDrivenMeetingManagerProps> = ({
  audit,
  program,
  meetingType,
  eligibleAttendees,
  onMeetingCreated,
  onCancel
}) => {
  const { user, token } = useAuth();
  const { executeWithPermission } = usePermissionAction();
  
  // Form state
  const [loading, setLoading] = useState(false);
  const [scheduledAt, setScheduledAt] = useState('');
  const [venue, setVenue] = useState('');
  const [notes, setNotes] = useState('');
  
  // Agenda state
  const [agendas, setAgendas] = useState<MeetingAgenda[]>([]);
  const [loadingAgendas, setLoadingAgendas] = useState(false);
  const [newAgendaText, setNewAgendaText] = useState('');
  
  // Attendance state
  const [attendance, setAttendance] = useState<Record<string, boolean>>({});

  // Initialize default agendas and attendance
  useEffect(() => {
    if (audit?.id && token) {
      loadDefaultAgendas();
      initializeAttendance();
    }
  }, [audit?.id, token, meetingType]);

  const loadDefaultAgendas = async () => {
    if (!audit?.id) return;
    
    setLoadingAgendas(true);
    try {
      const response = meetingType === 'OPENING' 
        ? await getDefaultOpeningAgendas(audit.id, token as string)
        : await getDefaultClosingAgendas(audit.id, token as string);
      
      // Convert null notes to undefined to match TypeScript interface
      const processedAgendas = (response.agendas || []).map(agenda => ({
        ...agenda,
        notes: agenda.notes === null ? undefined : agenda.notes
      }));
      setAgendas(processedAgendas);
    } catch (error) {
      console.error('Failed to load default agendas:', error);
      // Set basic defaults if API fails
      setAgendas([
        {
          agendaText: meetingType === 'OPENING' 
            ? "Introduction and audit overview" 
            : "Audit findings summary",
          order: 1,
          discussed: false,
          notes: undefined
        }
      ]);
    } finally {
      setLoadingAgendas(false);
    }
  };

  const initializeAttendance = () => {
    const initialAttendance: Record<string, boolean> = {};
    eligibleAttendees.forEach(attendee => {
      initialAttendance[attendee.id] = false; // Default to absent
    });
    setAttendance(initialAttendance);
  };

  const handleAddAgenda = () => {
    if (!newAgendaText.trim()) return;
    
    const newAgenda: MeetingAgenda = {
      agendaText: newAgendaText.trim(),
      order: agendas.length + 1,
      discussed: false,
      notes: undefined
    };
    
    setAgendas([...agendas, newAgenda]);
    setNewAgendaText('');
  };

  const handleRemoveAgenda = (index: number) => {
    setAgendas(agendas.filter((_, i) => i !== index));
  };

  const handleToggleAgendaDiscussed = (index: number) => {
    const updatedAgendas = [...agendas];
    updatedAgendas[index] = {
      ...updatedAgendas[index],
      discussed: !updatedAgendas[index].discussed
    };
    setAgendas(updatedAgendas);
  };

  const handleToggleAttendance = (attendeeId: string) => {
    setAttendance(prev => ({
      ...prev,
      [attendeeId]: !prev[attendeeId]
    }));
  };

  const handleCreateMeeting = async () => {
    if (!scheduledAt) {
      toast.error('Please select a meeting date and time');
      return;
    }

    if (agendas.length === 0) {
      toast.error('Please add at least one agenda item');
      return;
    }

    const createMeeting = async () => {
      if (!audit?.id) return;
      
      setLoading(true);
      try {
        const meetingData = {
          scheduledAtLocal: scheduledAt,
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          venue: venue || 'Conference Room',
          notes: notes || '',
          attendance: formatAttendanceForAPI(
            eligibleAttendees.map(attendee => ({
              userId: attendee.id,
              present: attendance[attendee.id] || false
            }))
          ),
          agendas: formatAgendasForAPI(agendas)
        };

        if (!token) {
          toast.error('Authentication token is missing. Please log in again.');
          setLoading(false);
          return;
        }

        const result = meetingType === 'OPENING'
          ? await createOpeningMeetingUserDriven(audit.id, meetingData, token as string)
          : await createClosingMeetingUserDriven(audit.id, meetingData, token as string);

        toast.success(`${meetingType} meeting created successfully`);
        onMeetingCreated?.(result.meeting);
        
      } catch (error) {
        console.error('Failed to create meeting:', error);
        toast.error(`Failed to create ${meetingType.toLowerCase()} meeting. Please try again.`);
      } finally {
        setLoading(false);
      }
    };

    executeWithPermission(
      `${meetingType} Meeting:create`,
      createMeeting,
      { permissionDeniedMessage: `You don't have permission to create ${meetingType.toLowerCase()} meetings` }
    );
  };

  const getMeetingTypeIcon = () => {
    return meetingType === 'OPENING' ? <Users className="h-5 w-5" /> : <CheckCircle2 className="h-5 w-5" />;
  };

  const getMeetingTypeDescription = () => {
    return meetingType === 'OPENING' 
      ? 'Opening meeting with auditee to introduce the audit team and discuss the audit process'
      : 'Closing meeting to present findings and discuss next steps';
  };

  return (
    <div className="space-y-6">
      {/* Meeting Header */}
      <Card className="border-slate-200/60 dark:border-slate-800/60 shadow-sm">
        <div className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                {getMeetingTypeIcon()}
                Create {meetingType} Meeting
              </h2>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                {getMeetingTypeDescription()}
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-500 mt-1">
                Audit #{audit?.auditNo} - {program?.title}
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Created by: {user?.firstName} {user?.lastName}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-500">
                {new Date().toLocaleDateString()}
              </p>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Meeting Details */}
        <Card className="p-6">
          <h3 className="text-lg font-medium mb-4 flex items-center gap-2">
            <Calendar className="h-5 w-5 text-blue-600" />
            Meeting Details
          </h3>
          
          <div className="space-y-4">
            <div>
              <Label htmlFor="scheduledAt">Date & Time *</Label>
              <Input
                id="scheduledAt"
                type="datetime-local"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                required
              />
            </div>

            <div>
              <Label htmlFor="venue">Venue</Label>
              <Input
                id="venue"
                placeholder="Conference Room, Meeting Hall, etc."
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                placeholder="Additional notes or special instructions..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
              />
            </div>
          </div>
        </Card>

        {/* Agenda Items */}
        <Card className="p-6">
          <h3 className="text-lg font-medium mb-4 flex items-center gap-2">
            <FileText className="h-5 w-5 text-green-600" />
            Agenda Items
          </h3>
          
          {loadingAgendas ? (
            <div className="flex items-center justify-center py-8">
              <Clock className="h-6 w-6 animate-spin text-gray-400" />
              <span className="ml-2 text-gray-600">Loading default agendas...</span>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Add New Agenda */}
              <div className="flex gap-2">
                <Input
                  placeholder="Add new agenda item..."
                  value={newAgendaText}
                  onChange={(e) => setNewAgendaText(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleAddAgenda()}
                />
                <Button 
                  onClick={handleAddAgenda}
                  disabled={!newAgendaText.trim()}
                  size="sm"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>

              {/* Agenda List */}
              <div className="space-y-3">
                {agendas.map((agenda, index) => (
                  <div key={index} className="flex items-center gap-3 p-3 border rounded-lg">
                                         <Checkbox
                       checked={agenda.discussed}
                       onChange={() => handleToggleAgendaDiscussed(index)}
                     />
                    <div className="flex-1">
                      <p className="font-medium">{agenda.agendaText}</p>
                      <p className="text-sm text-gray-600">Item {index + 1}</p>
                    </div>
                    <Badge variant={agenda.discussed ? "default" : "secondary"}>
                      {agenda.discussed ? "Discussed" : "Not Discussed"}
                    </Badge>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveAgenda(index)}
                      className="text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>

              {agendas.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  <FileText className="h-12 w-12 mx-auto mb-2 text-gray-300" />
                  <p>No agenda items yet. Add some to get started.</p>
                </div>
              )}
            </div>
          )}
        </Card>
      </div>

      {/* Attendance Section */}
      <Card className="p-6">
        <h3 className="text-lg font-medium mb-4 flex items-center gap-2">
          <Users className="h-5 w-5 text-purple-600" />
          Attendance
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {eligibleAttendees.map((attendee) => (
            <div key={attendee.id} className="flex items-center justify-between p-3 border rounded-lg">
              <div>
                <p className="font-medium">{attendee.firstName} {attendee.lastName}</p>
                <p className="text-sm text-gray-600">{attendee.email}</p>
              </div>
              <Button
                variant={attendance[attendee.id] ? "default" : "outline"}
                size="sm"
                onClick={() => handleToggleAttendance(attendee.id)}
              >
                {attendance[attendee.id] ? "Present" : "Absent"}
              </Button>
            </div>
          ))}
        </div>

        {eligibleAttendees.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            <Users className="h-12 w-12 mx-auto mb-2 text-gray-300" />
            <p>No eligible attendees found for this meeting.</p>
          </div>
        )}
      </Card>

      {/* Action Buttons */}
      <div className="flex justify-end gap-4">
        <Button
          variant="outline"
          onClick={onCancel}
          disabled={loading}
        >
          Cancel
        </Button>
        <Button
          onClick={handleCreateMeeting}
          disabled={loading || !scheduledAt || agendas.length === 0}
          className="bg-green-600 hover:bg-green-700 text-white"
        >
          {loading ? (
            <>
              <Clock className="h-4 w-4 mr-2 animate-spin" />
              Creating...
            </>
          ) : (
            <>
              <Save className="h-4 w-4 mr-2" />
              Create Meeting
            </>
          )}
        </Button>
      </div>
    </div>
  );
}; 