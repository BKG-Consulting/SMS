'use client';

import React, { useState, useEffect } from 'react';
import { Plus, Calendar, Clock, Users, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { PlanningMeeting } from '@/types/planningMeeting';
import { usePlanningMeetingStore } from '@/store/planningMeetingStore';
import { planningMeetingService } from '@/api/planningMeetingService';

import { ActiveMeetingModal } from '@/components/PlanningMeeting/ActiveMeetingModal';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';

import { toast } from 'sonner';

import { getAuditorPlanningMeetings } from '../fetch';
import { useAuthStore } from '@/store/authStore';
import { clearDashboardCacheAndNotify, subscribeToDashboardRefresh } from '../_components/hooks/useAuditorDashboardData';
import MeetingStatsComponent from '@/components/PlanningMeeting/MeetingStats';
import MeetingFiltersComponent from '@/components/PlanningMeeting/MeetingFilters';
import { formatDateWithTimezone } from '@/utils/timezoneUtils';
import { getAuditorDashboardData } from '../fetch';
import { useRouter } from 'next/navigation';
import ManagementReviewMeetingScheduler from '@/components/PlanningMeeting/ManagementReviewMeetingScheduler';
import { fetchAllUsers } from '@/api/auditService';
import { fetchUsers } from '@/api/tenantService';
import MeetingInviteScheduler from '@/components/PlanningMeeting/MeetingInviteScheduler';
import { openingMeetingAgendas } from '@/constants/openingMeetingAgendas';
import { closingMeetingAgendas } from '@/constants/closingMeetingAgendas';

const meetingTypeBg = {
  PLANNING: 'bg-blue-50',
  OPENING: 'bg-green-50',
  CLOSING: 'bg-yellow-50',
  MANAGEMENT_REVIEW: 'bg-purple-50',
};
function getMeetingTypeBg(type: string) {
  return meetingTypeBg[type as keyof typeof meetingTypeBg] || 'bg-gray-50';
}

export default function PlanningMeetingsPage() {
  const { accessToken } = useAuthStore();
  
  const {
    meetings,
    loading,
    error,
    filters,
    stats,
    setMeetings,
    setLoading,
    setError,
    setFilters,
    setStats,
    updateMeeting,
    removeMeeting,
    getFilteredMeetings
  } = usePlanningMeetingStore();

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [activeMeeting, setActiveMeeting] = useState<PlanningMeeting | null>(null);
  const [isActiveModalOpen, setIsActiveModalOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    selectedAudit: '',
    scheduledAt: '',
    notes: '',
    type: 'PLANNING' as 'PLANNING' | 'OPENING' | 'CLOSING' | 'MANAGEMENT_REVIEW',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [assignmentsLoading, setAssignmentsLoading] = useState(true);

  // --- Management Review Meeting Invitation State ---
  const [inviteeIds, setInviteeIds] = useState<string[]>([]);
  const [venue, setVenue] = useState("");
  const [mrAgendas, setMrAgendas] = useState<string[]>([]);
  const [allUsers, setAllUsers] = useState<{ id: string; label: string }[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);

  const router = useRouter();

  // Filter: Only audits where user is TEAM_LEADER and ACCEPTED
  console.log('Assignments:', assignments);
  assignments.forEach(a => {
    console.log('Assignment:', a.auditId, a.role, a.status);
  });
  const teamLeaderAssignments = assignments.filter(
    (a) => a.role === 'TEAM_LEADER' && a.status === 'ACCEPTED'
  );
  console.log('TeamLeaderAssignments:', teamLeaderAssignments);

  // Auto-select if only one eligible audit
  useEffect(() => {
    if (!createForm.selectedAudit && teamLeaderAssignments.length === 1) {
      setCreateForm((prev) => ({
        ...prev,
        selectedAudit: teamLeaderAssignments[0].auditId,
      }));
    }
  }, [teamLeaderAssignments, createForm.selectedAudit]);

  // Get user's audit assignments for create form
  const programs = [...new Set(assignments.map((a: any) => a.programId))];
  const auditsForProgram = assignments.filter((a: any) => a.programId === (assignments.find((a: any) => a.auditId === createForm.selectedAudit)?.programId || ''));

  // Fetch meetings on component mount
  useEffect(() => {
    if (accessToken) {
      fetchMeetings();
    }
  }, [accessToken]);

  useEffect(() => {
    async function fetchAssignments() {
      setAssignmentsLoading(true);
      try {
        // Try to get from auth store first
        const authAssignments = useAuthStore.getState().user?.auditAssignments;
        if (authAssignments && authAssignments.length > 0) {
          setAssignments(authAssignments);
        } else if (accessToken) {
          // Fallback: fetch from dashboard endpoint
          const dashboardData = await getAuditorDashboardData(accessToken);
          setAssignments(dashboardData.auditAssignments || []);
        } else {
          setAssignments([]);
        }
      } catch (e) {
        setAssignments([]);
      } finally {
        setAssignmentsLoading(false);
      }
    }
    fetchAssignments();
  }, [accessToken]);

  // Subscribe to dashboard refresh events
  useEffect(() => {
    const unsubscribe = subscribeToDashboardRefresh(() => {
      if (accessToken) {
        fetchMeetings();
      }
    });
    
    return unsubscribe;
  }, [accessToken]);

  // Fetch users for invitee picker when modal opens and type is MANAGEMENT_REVIEW, OPENING, or CLOSING
  useEffect(() => {
    if (
      isCreateModalOpen &&
      (createForm.type === 'MANAGEMENT_REVIEW' || createForm.type === 'OPENING' || createForm.type === 'CLOSING') &&
      accessToken &&
      useAuthStore.getState().user?.tenantId
    ) {
      setUsersLoading(true);
      const tenantId = useAuthStore.getState().user?.tenantId;
      fetchUsers(tenantId, accessToken)
        .then(resp => {
          const eligible = resp.users
            .filter((u: any) =>
              u.roles && u.roles.some((role: any) => (role.name || role).toUpperCase() !== 'USER')
            )
            .map((u: any) => ({
              id: u.id,
              label: u.firstName && u.lastName ? `${u.firstName} ${u.lastName}` : u.email,
            }));
          setAllUsers(eligible);
        })
        .finally(() => setUsersLoading(false));
    }
  }, [isCreateModalOpen, createForm.type, accessToken]);

  const fetchMeetings = async () => {
    if (!accessToken) return;
    
    setLoading(true);
    try {
      // Fetch planning meetings for the current user
      const meetingsData = await getAuditorPlanningMeetings(accessToken);
      setMeetings(meetingsData);
      
      // Also fetch stats
      const response = await planningMeetingService.getPlanningMeetingStats();
      // Ensure the stats object has all required properties with fallbacks
      const statsWithFallbacks = {
        ...response.stats,
        today: response.stats.today ?? 0
      };
      setStats(statsWithFallbacks);
    } catch (error: any) {
      setError(error.message);
      toast.error('Failed to fetch planning meetings');
    } finally {
      setLoading(false);
    }
  };

  const handleStartMeeting = async (meeting: PlanningMeeting) => {
    try {
      const response = await planningMeetingService.startPlanningMeeting(meeting.id);
      updateMeeting(response.meeting);
      toast.success('Meeting started successfully');
      clearDashboardCacheAndNotify();
    } catch (error: any) {
      toast.error(error.message || 'Failed to start meeting');
    }
  };

  const handleJoinMeeting = async (meeting: PlanningMeeting) => {
    try {
      const response = await planningMeetingService.joinPlanningMeeting(meeting.id);
      updateMeeting(response.meeting);
      toast.success('Joined meeting successfully');
      clearDashboardCacheAndNotify();
    } catch (error: any) {
      toast.error(error.message || 'Failed to join meeting');
    }
  };

  const handleOpenActiveMeeting = (meeting: PlanningMeeting) => {
    const programId = meeting.audit?.auditProgram?.id;
    const auditId = meeting.audit?.id || meeting.auditId;
    if (programId && auditId && meeting.id) {
      if (meeting.type === 'MANAGEMENT_REVIEW') {
        router.push(`/audits/${programId}/${auditId}/management-review-meeting/${meeting.id}`);
        return;
      } else if (meeting.type === 'OPENING') {
        router.push(`/audits/${programId}/${auditId}/opening-meeting/${meeting.id}`);
        return;
      } else if (meeting.type === 'CLOSING') {
        router.push(`/audits/${programId}/${auditId}/closing-meeting/${meeting.id}`);
        return;
      }
    }
    // Default: open modal for other meeting types
    setActiveMeeting(meeting);
    setIsActiveModalOpen(true);
  };

  const handleMeetingUpdated = (updatedMeeting: PlanningMeeting) => {
    updateMeeting(updatedMeeting);
    clearDashboardCacheAndNotify();
  };

  const handleDeleteMeeting = async (meetingId: string) => {
    try {
      await planningMeetingService.deletePlanningMeeting(meetingId);
      removeMeeting(meetingId);
      toast.success('Meeting deleted successfully');
      clearDashboardCacheAndNotify();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete meeting');
    }
  };

  const handleCreateMeeting = async () => {
    if (!createForm.selectedAudit || !createForm.scheduledAt) {
      toast.error('Please select an audit and schedule date');
      return;
    }
    setIsSubmitting(true);
    try {
      const baseData: any = {
        auditId: createForm.selectedAudit,
        scheduledAtLocal: createForm.scheduledAt,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        notes: createForm.notes,
        type: createForm.type,
      };
      if (createForm.type === 'MANAGEMENT_REVIEW' || createForm.type === 'OPENING' || createForm.type === 'CLOSING') {
        baseData.inviteeIds = inviteeIds;
        baseData.venue = venue;
        baseData.agendas = mrAgendas;
      }
      await planningMeetingService.createPlanningMeeting(createForm.selectedAudit, baseData);
      setIsCreateModalOpen(false);
      setCreateForm({ selectedAudit: '', scheduledAt: '', notes: '', type: 'PLANNING' });
      await fetchMeetings();
      toast.success('Meeting created successfully!');
    } catch (error: any) {
      toast.error(error.message || 'Failed to create meeting');
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredMeetings = getFilteredMeetings();

  // Compute meeting stats from meetings array
  function calculateMeetingStats(meetings: any[]) {
    const now = new Date();
    return {
      total: meetings.length,
      active: meetings.filter(m => m.status === 'ACTIVE').length,
      completed: meetings.filter(m => m.status === 'COMPLETED').length,
      upcoming: meetings.filter(m => new Date(m.scheduledAt) > now).length,
      today: meetings.filter(m => {
        const d = new Date(m.scheduledAt);
        return d.getDate() === now.getDate() && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      }).length,
      cancelled: meetings.filter(m => m.status === 'CANCELLED').length,
    };
  }

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'ACTIVE':
        return 'default';
      case 'COMPLETED':
        return 'secondary';
      case 'CANCELLED':
        return 'destructive';
      default:
        return 'outline';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACTIVE':
        return 'text-green-600';
      case 'COMPLETED':
        return 'text-blue-600';
      case 'CANCELLED':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading planning meetings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Planning Meetings</h1>
          <p className="text-gray-600">Manage and track audit planning meetings</p>
        </div>
        <Button onClick={() => setIsCreateModalOpen(true)} className="flex items-center gap-2">
          <Plus className="h-4 w-4" />
          Schedule Meeting
        </Button>
      </div>

      {/* Stats */}
      <MeetingStatsComponent stats={calculateMeetingStats(meetings)} />

      {/* Filters */}
      <MeetingFiltersComponent 
        filters={filters} 
        onFiltersChange={setFilters}
        onClearFilters={() => setFilters({
          status: 'all',
          type: 'all',
          search: '',
          dateRange: undefined
        })}
        onRefresh={fetchMeetings}
        loading={loading}
      />

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-800">{error}</p>
        </div>
      )}

      {/* Meetings Grid */}
      {filteredMeetings.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Calendar className="h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No meetings found</h3>
            <p className="text-gray-600 text-center mb-4">
              {filters.status !== 'all' || filters.search
                ? 'Try adjusting your filters to see more meetings.'
                : 'Get started by scheduling your first planning meeting.'}
            </p>
            {!filters.search && filters.status === 'all' && (
              <Button onClick={() => setIsCreateModalOpen(true)}>
                Schedule Meeting
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredMeetings.map((meeting) => (
            <Card
              key={meeting.id}
              className={`hover:shadow-lg transition-shadow ${getMeetingTypeBg(meeting.type)}`}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    {/* Type badge */}
                    <span className="inline-block rounded px-2 py-1 text-xs font-medium mb-2 mr-2 bg-white/60 text-gray-700 border border-gray-100">
                      {meeting.type.replace(/_/g, ' ')}
                    </span>
                    <CardTitle className="text-lg mb-1">
                      {meeting.audit?.auditNo}
                    </CardTitle>
                    <p className="text-sm text-gray-600 line-clamp-2">
                      {meeting.audit?.auditProgram?.title}
                    </p>
                  </div>
                  <Badge variant={getStatusBadgeVariant(meeting.status)}>
                    {meeting.status}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                {/* Meeting Details */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Clock className="h-4 w-4" />
                    <span>{formatDateWithTimezone(meeting.scheduledAt)}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Users className="h-4 w-4" />
                    <span>
                      {meeting.attendances?.length || 0} attendees
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <FileText className="h-4 w-4" />
                    <span>
                      {meeting.agendas?.length || 0} agenda items
                    </span>
                  </div>
                </div>

                {/* Meeting Notes Preview */}
                {meeting.notes && (
                  <div className="text-sm text-gray-700 bg-gray-50 p-3 rounded">
                    <p className="line-clamp-2">{meeting.notes}</p>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex gap-2 pt-2">
                  {meeting.status === 'ACTIVE' ? (
                    <Button
                      onClick={() => handleOpenActiveMeeting(meeting)}
                      className="flex-1"
                      size="sm"
                    >
                      Manage Meeting
                    </Button>
                  ) : meeting.status === 'COMPLETED' ? (
                    <Button
                      variant="outline"
                      onClick={() => handleOpenActiveMeeting(meeting)}
                      className="flex-1"
                      size="sm"
                    >
                      View Details
                    </Button>
                  ) : (
                    <>
                      <Button
                        onClick={() => handleStartMeeting(meeting)}
                        className="flex-1"
                        size="sm"
                      >
                        Start Meeting
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => handleJoinMeeting(meeting)}
                        size="sm"
                      >
                        Join
                      </Button>
                    </>
                  )}
                  {meeting.status !== 'COMPLETED' && (
                    <Button
                      variant="outline"
                      onClick={() => handleDeleteMeeting(meeting.id)}
                      size="sm"
                      className="text-red-600 hover:text-red-700"
                    >
                      Delete
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create Meeting Modal */}
      <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Schedule Meeting
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-6">
            {assignmentsLoading ? (
              <div className="text-center py-8 text-gray-500">Loading audit assignments...</div>
            ) : (
            <>
            {/* Audit Selection */}
            <div>
              <Label htmlFor="audit" className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Select Audit
              </Label>
              <Select 
                value={createForm.selectedAudit} 
                onValueChange={(auditId) => setCreateForm(prev => ({ ...prev, selectedAudit: auditId }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choose an audit" />
                </SelectTrigger>
                <SelectContent>
                  {teamLeaderAssignments.length === 0 ? (
                    <div className="px-4 py-2 text-gray-500 text-sm">
                      You are not a Team Leader for any audit.
                    </div>
                  ) : (
                    teamLeaderAssignments.map((assignment: any) => (
                      <SelectItem key={assignment.auditId} value={assignment.auditId}>
                        Audit #{assignment.audit?.auditNo} - {assignment.audit?.auditProgram?.title}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            {/* Audit Info Card (modern look, prefilled) */}
            {createForm.selectedAudit && (() => {
              const selected = teamLeaderAssignments.find(a => a.auditId === createForm.selectedAudit);
              const audit = selected?.audit;
              if (!audit) return null;
              return (
                <div className="rounded-xl border bg-gradient-to-br from-gray-50 to-white shadow-sm p-5 my-4">
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2 text-lg font-semibold text-gray-800">
                      <span className="inline-block bg-blue-100 text-blue-700 rounded px-2 py-1 text-xs font-bold mr-2">{audit.auditProgram?.title}</span>
                    </div>
                    <span className="inline-block bg-gray-100 text-gray-700 rounded px-2 py-1 text-xs font-medium">{audit.type?.replace(/_/g, ' ')}</span>
                  </div>
                  <div className="flex flex-row items-center gap-4 mt-2">
                    <div className="text-xs text-gray-500 font-medium">Audit Dates:</div>
                    <div className="text-sm text-gray-700">
                      {audit.auditDateFrom ? new Date(audit.auditDateFrom).toLocaleDateString() : '--'}
                      {audit.auditDateTo ? ` to ${new Date(audit.auditDateTo).toLocaleDateString()}` : ''}
                    </div>
                  </div>
                </div>
              );
            })()}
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
                  <SelectItem value="MANAGEMENT_REVIEW">Management Review</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {/* Meeting Date/Time */}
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
            {/* Management Review Meeting Scheduler or Opening/Closing Meeting Scheduler */}
            {createForm.type === 'MANAGEMENT_REVIEW' ? (
              <ManagementReviewMeetingScheduler
                allUsers={allUsers}
                usersLoading={usersLoading}
                inviteeIds={inviteeIds}
                setInviteeIds={setInviteeIds}
                venue={venue}
                setVenue={setVenue}
                agendas={mrAgendas}
                setAgendas={setMrAgendas}
              />
            ) : createForm.type === 'OPENING' ? (
              <MeetingInviteScheduler
                allUsers={allUsers}
                usersLoading={usersLoading}
                inviteeIds={inviteeIds}
                setInviteeIds={setInviteeIds}
                venue={venue}
                setVenue={setVenue}
                agendas={mrAgendas}
                setAgendas={setMrAgendas}
                defaultAgendas={openingMeetingAgendas}
                label="Invitees"
              />
            ) : createForm.type === 'CLOSING' ? (
              <MeetingInviteScheduler
                allUsers={allUsers}
                usersLoading={usersLoading}
                inviteeIds={inviteeIds}
                setInviteeIds={setInviteeIds}
                venue={venue}
                setVenue={setVenue}
                agendas={mrAgendas}
                setAgendas={setMrAgendas}
                defaultAgendas={closingMeetingAgendas}
                label="Invitees"
              />
            ) : (
              // Notes/Agenda for other meeting types
              <div>
                <Label htmlFor="notes" className="flex items-center gap-2">
                  <FileText className="h-4 w-4" />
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
            )}
            </>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateMeeting} disabled={
              isSubmitting ||
              !createForm.scheduledAt ||
              !createForm.selectedAudit ||
              assignmentsLoading ||
              teamLeaderAssignments.length === 0
            }>
              {isSubmitting ? 'Creating...' : 'Create Meeting'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Active Meeting Modal */}
      {activeMeeting && (
        <ActiveMeetingModal
          meeting={activeMeeting}
          isOpen={isActiveModalOpen}
          onClose={() => {
            setIsActiveModalOpen(false);
            setActiveMeeting(null);
          }}
          onMeetingUpdated={handleMeetingUpdated}
        />
      )}
    </div>
  );
} 