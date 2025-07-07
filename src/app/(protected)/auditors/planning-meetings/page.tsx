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

import { toast } from 'sonner';

import { getAuditorPlanningMeetings } from '../fetch';
import { useAuthStore } from '@/store/authStore';
import { clearDashboardCacheAndNotify, subscribeToDashboardRefresh } from '../_components/hooks/useAuditorDashboardData';
import MeetingStatsComponent from '@/components/PlanningMeeting/MeetingStats';
import MeetingFiltersComponent from '@/components/PlanningMeeting/MeetingFilters';
import { formatDateWithTimezone } from '@/utils/timezoneUtils';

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

  // Fetch meetings on component mount
  useEffect(() => {
    if (accessToken) {
      fetchMeetings();
    }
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

  const fetchMeetings = async () => {
    if (!accessToken) return;
    
    setLoading(true);
    try {
      // Fetch planning meetings for the current user
      const meetingsData = await getAuditorPlanningMeetings(accessToken);
      setMeetings(meetingsData);
      
      // Also fetch stats
      const response = await planningMeetingService.getPlanningMeetingStats();
      setStats(response.stats);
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

  const filteredMeetings = getFilteredMeetings();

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
      <MeetingStatsComponent stats={stats} />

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
            <Card key={meeting.id} className="hover:shadow-lg transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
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
              Schedule Planning Meeting
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-6">
            {/* Create meeting form would go here */}
            <div className="text-center py-8">
              <p className="text-gray-600">Meeting creation form will be implemented here</p>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => {
              setIsCreateModalOpen(false);
              toast.success('Meeting creation functionality to be implemented');
            }}>
              Create Meeting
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