"use client";

import React, { useState, useCallback, useMemo } from 'react';
import { usePlanningMeeting } from '@/hooks/usePlanningMeeting';
import { useAuthStore } from '@/store/authStore';
import { PlanningMeeting } from '@/types/planningMeeting';
import MeetingCard from '@/components/PlanningMeeting/MeetingCard';
import MeetingFilters from '@/components/PlanningMeeting/MeetingFilters';
import MeetingStats from '@/components/PlanningMeeting/MeetingStats';
import MeetingModal from '@/components/PlanningMeeting/MeetingModal';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Plus, 
  Calendar, 
  Target, 
  Building2, 
  Clock,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { toast } from 'sonner';

interface PlanningMeetingsPageProps {
  preSelectedAudit?: any;
  reloadDashboardData?: () => Promise<void>;
}

export default function PlanningMeetingsPage({ 
  preSelectedAudit, 
  reloadDashboardData 
}: PlanningMeetingsPageProps) {
  const { user: currentUser } = useAuthStore();
  const {
    meetings,
    currentMeeting,
    loading,
    error,
    filters,
    stats,
    filteredMeetings,
    fetchMeetings,
    fetchMeeting,
    createMeeting,
    updateMeeting,
    deleteMeeting,
    startMeeting,
    completeMeeting,
    joinMeeting,
    addOrUpdateAttendance,
    addAgenda,
    deleteAgenda,
    updateFilters,
    clearError,
    setCurrentMeeting,
  } = usePlanningMeeting({
    enableAutoRefresh: true,
    refreshInterval: 30000,
    enableRealTime: true,
  });

  // Modal states
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [meetingToDelete, setMeetingToDelete] = useState<PlanningMeeting | null>(null);

  // Create meeting form state
  const [createForm, setCreateForm] = useState({
    selectedAudit: '',
    scheduledAt: '',
    notes: '',
    type: 'PLANNING' as const,
  });

  // Pre-fill audit if provided
  React.useEffect(() => {
    if (preSelectedAudit) {
      setCreateForm(prev => ({
        ...prev,
        selectedAudit: preSelectedAudit.auditId,
      }));
      setIsCreateModalOpen(true);
    }
  }, [preSelectedAudit]);

  // Get user's audit assignments for create form
  const userAssignments = useMemo(() => {
    return currentUser?.auditAssignments || [];
  }, [currentUser]);

  const handleCreateMeeting = useCallback(async () => {
    if (!createForm.selectedAudit || !createForm.scheduledAt) {
      toast.error('Please select an audit and schedule date');
      return;
    }

    try {
      await createMeeting(createForm.selectedAudit, {
        auditId: createForm.selectedAudit,
        scheduledAtLocal: createForm.scheduledAt,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        notes: createForm.notes,
        type: createForm.type,
      });

      setIsCreateModalOpen(false);
      setCreateForm({
        selectedAudit: '',
        scheduledAt: '',
        notes: '',
        type: 'PLANNING',
      });

      if (reloadDashboardData) {
        await reloadDashboardData();
      }

      toast.success('Planning meeting created successfully!');
    } catch (error: any) {
      toast.error(error.message || 'Failed to create meeting');
    }
  }, [createForm, createMeeting, reloadDashboardData]);

  const handleViewMeeting = useCallback(async (meeting: PlanningMeeting) => {
    try {
      await fetchMeeting(meeting.id);
    } catch (error: any) {
      toast.error('Failed to load meeting details');
    }
  }, [fetchMeeting]);

  const handleDeleteMeeting = useCallback(async () => {
    if (!meetingToDelete) return;

    try {
      await deleteMeeting(meetingToDelete.id);
      setIsDeleteModalOpen(false);
      setMeetingToDelete(null);

      if (reloadDashboardData) {
        await reloadDashboardData();
      }

      toast.success('Meeting deleted successfully!');
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete meeting');
    }
  }, [meetingToDelete, deleteMeeting, reloadDashboardData]);

  const handleUpdateAttendance = useCallback(async (meetingId: string, attendance: any) => {
    try {
      await addOrUpdateAttendance(meetingId, attendance);
    } catch (error: any) {
      toast.error('Failed to update attendance');
    }
  }, [addOrUpdateAttendance]);

  const handleAddAgenda = useCallback(async (meetingId: string, agenda: any) => {
    try {
      await addAgenda(meetingId, agenda);
    } catch (error: any) {
      toast.error('Failed to add agenda item');
    }
  }, [addAgenda]);

  const handleDeleteAgenda = useCallback(async (meetingId: string, agendaId: string) => {
    try {
      await deleteAgenda(agendaId, meetingId);
    } catch (error: any) {
      toast.error('Failed to delete agenda item');
    }
  }, [deleteAgenda]);

  const handleUpdateNotes = useCallback(async (meetingId: string, notes: string) => {
    try {
      await updateMeeting(meetingId, { notes });
    } catch (error: any) {
      toast.error('Failed to update notes');
    }
  }, [updateMeeting]);

  const handleClearFilters = useCallback(() => {
    updateFilters({
      status: 'all',
      type: 'all',
      search: '',
      dateRange: undefined,
    });
  }, [updateFilters]);

  const handleRefresh = useCallback(() => {
    fetchMeetings();
  }, [fetchMeetings]);

  // Get unique programs and audits for selection
  const programs = useMemo(() => {
    const programIds = [...new Set(userAssignments.map((a: any) => a.programId))];
    return programIds.map(programId => {
      const assignment = userAssignments.find((a: any) => a.programId === programId);
      return {
        id: programId,
        title: assignment?.programTitle || programId,
      };
    });
  }, [userAssignments]);

  const auditsForProgram = useMemo(() => {
    const selectedProgram = createForm.selectedAudit ? 
      userAssignments.find((a: any) => a.auditId === createForm.selectedAudit)?.programId : null;
    
    if (!selectedProgram) return [];
    
    return userAssignments
      .filter((a: any) => a.programId === selectedProgram)
      .map((assignment: any) => ({
        id: assignment.auditId,
        auditNo: assignment.auditNo,
        type: assignment.type,
        programTitle: assignment.programTitle,
      }));
  }, [userAssignments, createForm.selectedAudit]);

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Error Loading Meetings</h3>
          <p className="text-gray-500 mb-4">{error}</p>
          <Button onClick={handleRefresh}>
            <Loader2 className="h-4 w-4 mr-2" />
            Retry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Statistics */}
      <MeetingStats stats={stats} />

      {/* Filters */}
      <MeetingFilters
        filters={filters}
        onFiltersChange={updateFilters}
        onClearFilters={handleClearFilters}
        onRefresh={handleRefresh}
        loading={loading}
      />

      {/* Header with Create Button */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Planning Meetings</h1>
          <p className="text-gray-500">
            {filteredMeetings.length} meeting{filteredMeetings.length !== 1 ? 's' : ''} found
          </p>
        </div>
        <Button onClick={() => setIsCreateModalOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Schedule Meeting
        </Button>
      </div>

      {/* Meetings Grid */}
      {loading && meetings.length === 0 ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
          <span className="ml-2">Loading planning meetings...</span>
        </div>
      ) : filteredMeetings.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <Calendar className="h-16 w-16 mx-auto mb-4 text-gray-400" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No meetings found</h3>
            <p className="text-gray-500 mb-4">
              {filters.search || filters.status !== 'all' || filters.type !== 'all'
                ? "Try adjusting your search or filter criteria"
                : "You don't have any planning meetings scheduled yet"
              }
            </p>
            <Button onClick={() => setIsCreateModalOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Schedule Your First Meeting
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredMeetings.map((meeting) => (
            <MeetingCard
              key={meeting.id}
              meeting={meeting}
              currentUserId={currentUser?.id || ''}
              onView={handleViewMeeting}
              onStart={(meeting) => startMeeting(meeting.id)}
              onComplete={(meeting) => completeMeeting(meeting.id)}
              onDelete={(meeting) => {
                setMeetingToDelete(meeting);
                setIsDeleteModalOpen(true);
              }}
            />
          ))}
        </div>
      )}

      {/* Create Meeting Modal */}
      <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Schedule Planning Meeting
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-6">
            {/* Pre-filled Audit Information Display */}
            {preSelectedAudit && (
              <Card className="bg-blue-50 border-blue-200">
                <CardContent className="pt-6">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <Label className="text-xs font-medium text-blue-700">Audit Number</Label>
                      <p className="font-semibold text-blue-900">{preSelectedAudit.auditNo}</p>
                    </div>
                    <div>
                      <Label className="text-xs font-medium text-blue-700">Audit Type</Label>
                      <p className="text-blue-900">{preSelectedAudit.type.replace(/_/g, ' ')}</p>
                    </div>
                    <div className="col-span-2">
                      <Label className="text-xs font-medium text-blue-700">Program</Label>
                      <p className="text-blue-900">{preSelectedAudit.programTitle}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Program and Audit Selection */}
            {!preSelectedAudit && (
              <>
                <div>
                  <Label htmlFor="program" className="flex items-center gap-2">
                    <Building2 className="h-4 w-4" />
                    Select Program
                  </Label>
                  <Select 
                    value={createForm.selectedAudit ? 
                      userAssignments.find((a: any) => a.auditId === createForm.selectedAudit)?.programId : ''} 
                    onValueChange={(programId) => {
                      const audit = userAssignments.find((a: any) => a.programId === programId);
                      setCreateForm(prev => ({ ...prev, selectedAudit: audit?.auditId || '' }));
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a program" />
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
                
                <div>
                  <Label htmlFor="audit" className="flex items-center gap-2">
                    <Target className="h-4 w-4" />
                    Select Audit
                  </Label>
                  <Select 
                    value={createForm.selectedAudit} 
                    onValueChange={(auditId) => setCreateForm(prev => ({ ...prev, selectedAudit: auditId }))}
                    disabled={!createForm.selectedAudit}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Choose an audit" />
                    </SelectTrigger>
                    <SelectContent>
                      {auditsForProgram.map((audit: any) => (
                        <SelectItem key={audit.id} value={audit.id}>
                          {audit.auditNo} - {audit.type.replace(/_/g, ' ')}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}

            {/* Meeting Type */}
            <div>
              <Label htmlFor="type" className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Meeting Type
              </Label>
              <Select 
                value={createForm.type} 
                onValueChange={(type) => setCreateForm(prev => ({ ...prev, type: type as any }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PLANNING">Planning Meeting</SelectItem>
                  <SelectItem value="OPENING">Opening Meeting</SelectItem>
                  <SelectItem value="CLOSING">Closing Meeting</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Meeting Details */}
            <div>
              <Label htmlFor="scheduledAt" className="flex items-center gap-2">
                <Clock className="h-4 w-4" />
                Meeting Date & Time
              </Label>
              <Input
                id="scheduledAt"
                type="datetime-local"
                value={createForm.scheduledAt}
                onChange={(e) => setCreateForm(prev => ({ ...prev, scheduledAt: e.target.value }))}
                min={new Date().toISOString().slice(0, 16)}
              />
            </div>
            
            <div>
              <Label htmlFor="notes" className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Meeting Notes & Agenda
              </Label>
              <Textarea
                id="notes"
                placeholder="Add meeting notes, agenda items, or any important information for the team..."
                value={createForm.notes}
                onChange={(e) => setCreateForm(prev => ({ ...prev, notes: e.target.value }))}
                className="min-h-[120px]"
              />
              <p className="text-xs text-gray-500 mt-1">
                You can add detailed agenda items after creating the meeting.
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateModalOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleCreateMeeting} 
              disabled={loading || !createForm.scheduledAt || !createForm.selectedAudit}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : (
                "Create Meeting"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Meeting Details Modal */}
      <MeetingModal
        meeting={currentMeeting}
        open={!!currentMeeting}
        onOpenChange={(open) => {
          if (!open) setCurrentMeeting(null);
        }}
        onStart={(meeting) => startMeeting(meeting.id)}
        onComplete={(meeting) => completeMeeting(meeting.id)}
        onJoin={(meeting) => joinMeeting(meeting.id)}
        onUpdateAttendance={handleUpdateAttendance}
        onAddAgenda={handleAddAgenda}
        onDeleteAgenda={handleDeleteAgenda}
        onUpdateNotes={handleUpdateNotes}
        loading={loading}
      />

      {/* Delete Confirmation Modal */}
      <Dialog open={isDeleteModalOpen} onOpenChange={setIsDeleteModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Meeting?</DialogTitle>
          </DialogHeader>
          <p className="text-gray-600">
            Are you sure you want to delete the meeting for audit "{meetingToDelete?.audit?.auditNo}"? 
            This action cannot be undone.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteModalOpen(false)} disabled={loading}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteMeeting} disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
} 