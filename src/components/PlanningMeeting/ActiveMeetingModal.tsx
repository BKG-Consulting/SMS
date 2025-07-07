import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { X, Users, FileText, Save, CheckCircle, XCircle, Clock, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { PlanningMeeting, MeetingAttendance, MeetingAgenda } from '@/types/planningMeeting';
import { usePlanningMeetingStore } from '@/store/planningMeetingStore';
import { planningMeetingService } from '@/api/planningMeetingService';
import { useAuthStore } from '@/store/authStore';
import { clearDashboardCacheAndNotify } from '@/app/(protected)/auditors/_components/hooks/useAuditorDashboardData';

import { toast } from 'sonner';

interface ActiveMeetingModalProps {
  meeting: PlanningMeeting;
  isOpen: boolean;
  onClose: () => void;
  onMeetingUpdated: (meeting: PlanningMeeting) => void;
}

export const ActiveMeetingModal: React.FC<ActiveMeetingModalProps> = ({
  meeting,
  isOpen,
  onClose,
  onMeetingUpdated
}) => {
  const {
    activeMeetingState,
    setActiveMeetingState,
    updateLocalAttendance,
    addLocalAgenda,
    removeLocalAgenda,
    updateLocalNotes,
    clearLocalChanges,
    saveLocalChangesSuccess
  } = usePlanningMeetingStore();

  const [isSaving, setIsSaving] = useState(false);
  const [newAgendaText, setNewAgendaText] = useState('');

  // Initialize local state when meeting becomes active
  useEffect(() => {
    if (isOpen && meeting.status === 'ACTIVE') {
      setActiveMeetingState(meeting.id);
    }
  }, [isOpen, meeting.id, meeting.status, setActiveMeetingState]);

  // Get current meeting state with local changes applied
  const currentMeetingState = useMemo(() => {
    if (!activeMeetingState || activeMeetingState.meetingId !== meeting.id) {
      return meeting;
    }

    // Apply local attendance changes
    const updatedAttendances = meeting.attendances?.map(attendance => {
      const localChanges = activeMeetingState.pendingAttendanceChanges[attendance.userId];
      return localChanges ? { ...attendance, ...localChanges } : attendance;
    }) || [];

    // Apply local agenda changes
    const currentAgendas = meeting.agendas || [];
    const localAgendas = activeMeetingState.pendingAgendaChanges;
    const updatedAgendas = [...currentAgendas, ...localAgendas];

    // Apply local notes changes
    const updatedNotes = activeMeetingState.pendingNotesChange !== undefined 
      ? activeMeetingState.pendingNotesChange 
      : meeting.notes;

    return {
      ...meeting,
      attendances: updatedAttendances,
      agendas: updatedAgendas,
      notes: updatedNotes
    };
  }, [meeting, activeMeetingState]);

  // Handle attendance toggle
  const handleAttendanceToggle = (userId: string, present: boolean) => {
    updateLocalAttendance(userId, { present });
  };

  // Handle attendance remarks
  const handleAttendanceRemarks = (userId: string, remarks: string) => {
    updateLocalAttendance(userId, { remarks });
  };

  // Handle add agenda item
  const handleAddAgenda = () => {
    if (!newAgendaText.trim()) return;

    const newAgenda: MeetingAgenda = {
      id: `temp-${Date.now()}`,
      meetingId: meeting.id,
      agendaText: newAgendaText.trim(),
      order: (currentMeetingState.agendas?.length || 0) + 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    addLocalAgenda(newAgenda);
    setNewAgendaText('');
  };

  // Handle remove agenda item
  const handleRemoveAgenda = (agendaId: string) => {
    removeLocalAgenda(agendaId);
  };

  // Handle notes update
  const handleNotesUpdate = (notes: string) => {
    updateLocalNotes(notes);
  };

  // Handle save all changes
  const handleSaveChanges = async () => {
    if (!activeMeetingState?.hasUnsavedChanges) return;

    setIsSaving(true);
    try {
      const batchData = {
        meetingId: meeting.id,
        attendanceUpdates: Object.fromEntries(
          Object.entries(activeMeetingState.pendingAttendanceChanges).map(([userId, changes]) => [
            userId,
            {
              userId,
              present: changes.present ?? false,
              remarks: changes.remarks
            }
          ])
        ),
        agendaUpdates: {
          add: activeMeetingState.pendingAgendaChanges.map(agenda => ({
            agendaText: agenda.agendaText,
            order: agenda.order
          })),
          remove: [] // We'll handle removals differently
        },
        notesUpdate: activeMeetingState.pendingNotesChange
      };

      const response = await planningMeetingService.batchUpdateMeeting(batchData);
      
      // Update the store with the new meeting data
      onMeetingUpdated(response.result.meeting);
      
      // Clear local changes
      saveLocalChangesSuccess();
      
      toast.success('Meeting updated successfully');
    } catch (error: any) {
      toast.error(error.message || 'Failed to update meeting');
    } finally {
      setIsSaving(false);
    }
  };

  // Handle complete meeting
  const handleCompleteMeeting = async () => {
    setIsSaving(true);
    try {
      // First save any pending changes
      if (activeMeetingState?.hasUnsavedChanges) {
        await handleSaveChanges();
      }

      // Then complete the meeting
      const response = await planningMeetingService.completePlanningMeeting(meeting.id);
      onMeetingUpdated(response.meeting);
      
      toast.success('Meeting completed successfully');
      onClose();

      // Clear dashboard cache
      clearDashboardCacheAndNotify();
    } catch (error: any) {
      toast.error(error.message || 'Failed to complete meeting');
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <div className="flex items-center gap-3">
            <Clock className="h-6 w-6 text-blue-600" />
            <div>
              <h2 className="text-xl font-semibold">Active Meeting</h2>
              <p className="text-sm text-gray-600">
                {meeting.audit?.auditNo} - {meeting.audit?.auditProgram?.title}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={meeting.status === 'ACTIVE' ? 'default' : 'secondary'}>
              {meeting.status}
            </Badge>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="flex h-[calc(90vh-120px)]">
          {/* Left Panel - Attendance */}
          <div className="w-1/2 border-r p-6 overflow-y-auto">
            <div className="flex items-center gap-2 mb-4">
              <Users className="h-5 w-5 text-gray-600" />
              <h3 className="text-lg font-medium">Attendance</h3>
            </div>

            <div className="space-y-3">
              {meeting.audit?.teamMembers?.map((member) => {
                const attendance = currentMeetingState.attendances?.find(
                  att => att.userId === member.userId
                );
                const isPresent = attendance?.present || false;
                const remarks = attendance?.remarks || '';

                return (
                  <Card key={member.userId} className="p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <p className="font-medium">
                          {member.user.firstName} {member.user.lastName}
                        </p>
                        <p className="text-sm text-gray-600">{member.user.email}</p>
                        <Badge variant="outline" className="text-xs">
                          {member.role.replace('_', ' ')}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={isPresent}
                          onCheckedChange={(checked) => handleAttendanceToggle(member.userId, checked)}
                        />
                        <span className="text-sm">
                          {isPresent ? (
                            <CheckCircle className="h-4 w-4 text-green-600" />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-600" />
                          )}
                        </span>
                      </div>
                    </div>
                    <Textarea
                      placeholder="Add remarks..."
                      value={remarks}
                      onChange={(e) => handleAttendanceRemarks(member.userId, e.target.value)}
                      className="text-sm"
                      rows={2}
                    />
                  </Card>
                );
              })}
            </div>
          </div>

          {/* Right Panel - Agenda & Notes */}
          <div className="w-1/2 p-6 overflow-y-auto">
            {/* Agenda Section */}
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-4">
                <FileText className="h-5 w-5 text-gray-600" />
                <h3 className="text-lg font-medium">Agenda</h3>
              </div>

              <div className="space-y-3 mb-4">
                {currentMeetingState.agendas?.map((agenda, index) => (
                  <Card key={agenda.id} className="p-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <p className="text-sm font-medium">Item {index + 1}</p>
                        <p className="text-sm text-gray-700">{agenda.agendaText}</p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveAgenda(agenda.id)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>

              <div className="flex gap-2">
                <Input
                  placeholder="Add agenda item..."
                  value={newAgendaText}
                  onChange={(e) => setNewAgendaText(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleAddAgenda()}
                />
                <Button onClick={handleAddAgenda} disabled={!newAgendaText.trim()}>
                  Add
                </Button>
              </div>
            </div>

            <Separator className="my-6" />

            {/* Notes Section */}
            <div>
              <Label htmlFor="meeting-notes" className="text-sm font-medium">
                Meeting Notes
              </Label>
              <Textarea
                id="meeting-notes"
                placeholder="Add meeting notes..."
                value={currentMeetingState.notes || ''}
                onChange={(e) => handleNotesUpdate(e.target.value)}
                className="mt-2"
                rows={6}
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-6 border-t bg-gray-50">
          <div className="text-sm text-gray-600">
            {activeMeetingState?.hasUnsavedChanges && (
              <span className="text-orange-600">• You have unsaved changes</span>
            )}
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={onClose}
              disabled={isSaving}
            >
              Cancel
            </Button>
            {activeMeetingState?.hasUnsavedChanges && (
              <Button
                onClick={handleSaveChanges}
                disabled={isSaving}
                className="flex items-center gap-2"
              >
                <Save className="h-4 w-4" />
                {isSaving ? 'Saving...' : 'Save Changes'}
              </Button>
            )}
            <Button
              onClick={handleCompleteMeeting}
              disabled={isSaving}
              className="flex items-center gap-2"
            >
              <CheckCircle className="h-4 w-4" />
              Complete Meeting
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}; 