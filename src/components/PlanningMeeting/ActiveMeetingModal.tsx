import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { X, Users, FileText, Save, CheckCircle, XCircle, Clock, Plus, Loader2 } from 'lucide-react';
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
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';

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
  const [fullMeeting, setFullMeeting] = useState<PlanningMeeting | null>(null);
  const [loadingFullMeeting, setLoadingFullMeeting] = useState(false);
  // Track which attendance is being saved
  const [savingAttendance, setSavingAttendance] = useState<{ [userId: string]: boolean }>({});

  // Initialize local state when meeting becomes active
  useEffect(() => {
    if (isOpen && meeting.status === 'ACTIVE') {
      setActiveMeetingState(meeting.id);
    }
  }, [isOpen, meeting.id, meeting.status, setActiveMeetingState]);

  // Auto-fetch full meeting details if audit.teamMembers is missing
  useEffect(() => {
    let isMounted = true;
    if (isOpen && meeting.id && (!meeting.audit || !meeting.audit.teamMembers)) {
      setLoadingFullMeeting(true);
      planningMeetingService.getPlanningMeetingFullDetails(meeting.id)
        .then((resp: { message: string; meeting: PlanningMeeting }) => {
          if (isMounted) setFullMeeting(resp.meeting);
        })
        .catch(() => {
          if (isMounted) setFullMeeting(null);
        })
        .finally(() => {
          if (isMounted) setLoadingFullMeeting(false);
        });
    } else {
      setFullMeeting(null);
    }
    return () => { isMounted = false; };
  }, [isOpen, meeting.id, meeting.audit]);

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

  // Use fullMeeting if available, else fallback to meeting
  const effectiveMeeting = fullMeeting || meeting;

  // Optimistic attendance update
  const handleAttendanceToggle = async (userId: string, present: boolean) => {
    // Optimistically update UI
    setSavingAttendance((prev) => ({ ...prev, [userId]: true }));
    let prevMeeting = fullMeeting || meeting;
    let prevAttendances = (prevMeeting.attendances || []).slice();
    const idx = prevAttendances.findIndex((a) => a.userId === userId);
    let updatedAttendances;
    if (idx !== -1) {
      updatedAttendances = [...prevAttendances];
      updatedAttendances[idx] = { ...updatedAttendances[idx], present };
    } else {
      updatedAttendances = [
        ...prevAttendances,
        { id: '', meetingId: prevMeeting.id, userId, present, createdAt: '', updatedAt: '' }
      ];
    }
    // Update local state
    if (fullMeeting) setFullMeeting({ ...fullMeeting, attendances: updatedAttendances });
    // Call API
    try {
      await planningMeetingService.addOrUpdateAttendance(prevMeeting.id, { userId, present });
      // Optionally, you could refetch or subscribe to real-time updates here
    } catch (err: any) {
      // Revert on error
      if (fullMeeting) setFullMeeting({ ...fullMeeting, attendances: prevAttendances });
      toast.error(err.message || 'Failed to update attendance');
    } finally {
      setSavingAttendance((prev) => ({ ...prev, [userId]: false }));
    }
  };

  // Optimistic attendance remarks update
  const handleAttendanceRemarks = async (userId: string, remarks: string) => {
    setSavingAttendance((prev) => ({ ...prev, [userId]: true }));
    let prevMeeting = fullMeeting || meeting;
    let prevAttendances = (prevMeeting.attendances || []).slice();
    const idx = prevAttendances.findIndex((a) => a.userId === userId);
    let updatedAttendances;
    if (idx !== -1) {
      updatedAttendances = [...prevAttendances];
      updatedAttendances[idx] = { ...updatedAttendances[idx], remarks };
    } else {
      updatedAttendances = [
        ...prevAttendances,
        { id: '', meetingId: prevMeeting.id, userId, present: false, remarks, createdAt: '', updatedAt: '' }
      ];
    }
    if (fullMeeting) setFullMeeting({ ...fullMeeting, attendances: updatedAttendances });
    try {
      await planningMeetingService.addOrUpdateAttendance(prevMeeting.id, { userId, present: updatedAttendances[idx]?.present ?? false, remarks });
    } catch (err: any) {
      if (fullMeeting) setFullMeeting({ ...fullMeeting, attendances: prevAttendances });
      toast.error(err.message || 'Failed to update remarks');
    } finally {
      setSavingAttendance((prev) => ({ ...prev, [userId]: false }));
    }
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
      const response = await planningMeetingService.completePlanningMeeting((fullMeeting || meeting).id);
      onMeetingUpdated(response.meeting);
      toast.success('Meeting completed successfully');
      onClose();
      // Clear dashboard cache
      clearDashboardCacheAndNotify();
    } catch (error: any) {
      // Graceful error handling for team leader restriction and permissions
      const msg = error?.message || '';
      if (msg.includes('Only team leaders can complete meetings')) {
        toast.error('Only the Team Leader can complete this meeting.');
      } else if (/permission|not allowed|forbidden/i.test(msg)) {
        toast.error('You do not have permission to complete this meeting.');
      } else if (msg) {
        toast.error(msg);
      } else {
        toast.error('Failed to complete meeting. Please try again.');
      }
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl mt-8 md:mt-16 z-[120] max-h-[90vh] overflow-y-auto">
        {loadingFullMeeting ? (
          <div className="flex flex-col items-center justify-center min-h-[300px]">
            <Loader2 className="h-10 w-10 animate-spin text-blue-500 mb-4" />
            <div className="text-gray-600">Loading meeting details...</div>
          </div>
        ) : (
        <>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Clock className="h-6 w-6 text-blue-600" />
            <div>
              <h2 className="text-xl font-semibold">Active Meeting</h2>
              <p className="text-sm text-gray-600">
                {effectiveMeeting.audit?.auditNo} - {effectiveMeeting.audit?.auditProgram?.title}
              </p>
            </div>
          </DialogTitle>
        </DialogHeader>
        {/* Main Content: Attendance, Agenda, Notes */}
        <div className="flex flex-col gap-6">
          <div className="flex h-[min(60vh,400px)] md:h-[min(60vh,400px)]">
            {/* Left Panel - Attendance */}
            <div className="w-1/2 border-r p-6 overflow-y-auto">
              <div className="flex items-center gap-2 mb-4">
                <Users className="h-5 w-5 text-gray-600" />
                <h3 className="text-lg font-medium">Attendance</h3>
              </div>
              <div className="space-y-3">
                {effectiveMeeting.audit?.teamMembers?.map((member) => {
                  const attendance = (effectiveMeeting.attendances || []).find(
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
                            disabled={!!savingAttendance[member.userId]}
                          />
                          {savingAttendance[member.userId] ? (
                            <Loader2 className="h-4 w-4 animate-spin text-blue-500" />
                          ) : (
                            <span className="text-sm">
                              {isPresent ? (
                                <CheckCircle className="h-4 w-4 text-green-600" />
                              ) : (
                                <XCircle className="h-4 w-4 text-red-600" />
                              )}
                            </span>
                          )}
                        </div>
                      </div>
                      <Textarea
                        placeholder="Add remarks..."
                        value={remarks}
                        onChange={(e) => handleAttendanceRemarks(member.userId, e.target.value)}
                        className="text-sm"
                        rows={2}
                        disabled={!!savingAttendance[member.userId]}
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
          {/* Divider and Attendees Section (always visible, scrollable if long) */}
          <Separator className="my-4" />
          <div className="sticky top-0 z-10 bg-white/80 backdrop-blur-sm py-2">
            <h3 className="text-md font-semibold mb-2">Attendees</h3>
          </div>
          <div className="max-h-60 overflow-y-auto">
            {/* For Planning Meetings, show all audit team members (including Team Leader) */}
            {effectiveMeeting.type === 'PLANNING' && effectiveMeeting.audit?.teamMembers ? (
              <ul className="divide-y divide-gray-100 bg-white rounded-lg shadow-sm">
                {effectiveMeeting.audit.teamMembers.map((member: any, idx: number) => {
                  const attendance = (effectiveMeeting.attendances || []).find((att: any) => att.userId === member.userId);
                  return (
                    <li key={member.id || idx} className="flex items-center justify-between px-4 py-2">
                      <span className="font-medium text-gray-800">{member.user?.firstName} {member.user?.lastName} {member.role === 'TEAM_LEADER' && <span className='ml-2 text-xs text-blue-600'>(Team Leader)</span>}</span>
                      <span className={attendance?.present ? 'text-green-600' : 'text-gray-400'}>
                        {attendance?.present ? 'Present' : 'Absent'}
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <ul className="divide-y divide-gray-100 bg-white rounded-lg shadow-sm">
                {effectiveMeeting.attendances && effectiveMeeting.attendances.length > 0 ? (
                  effectiveMeeting.attendances.map((att, idx) => (
                    <li key={att.id || idx} className="flex items-center justify-between px-4 py-2">
                      <span className="font-medium text-gray-800">{att.user?.firstName} {att.user?.lastName}</span>
                      <span className={att.present ? 'text-green-600' : 'text-gray-400'}>
                        {att.present ? 'Present' : 'Absent'}
                      </span>
                    </li>
                  ))
                ) : (
                  <li className="px-4 py-2 text-gray-500">No attendees yet.</li>
                )}
              </ul>
            )}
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
        </>
        )}
      </DialogContent>
    </Dialog>
  );
}; 