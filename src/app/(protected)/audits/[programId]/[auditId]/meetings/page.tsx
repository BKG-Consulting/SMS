"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Plus, Calendar, Users, Clock, MapPin, Loader2 } from "lucide-react";
import { useAuditStore } from "@/store/auditStore";
import { useAuthStore } from "@/store/authStore";
import { format } from "date-fns";
import { planningMeetingService } from '@/api/planningMeetingService';
import { openingMeetingService } from '@/api/openingMeetingService';
import { closingMeetingService } from '@/api/closingMeetingService';

interface Meeting {
  id: string;
  type: 'PLANNING' | 'OPENING' | 'CLOSING' | 'MANAGEMENT_REVIEW';
  title: string;
  description?: string;
  scheduledAt: string;
  duration?: number;
  venue?: string;
  status: 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'POSTPONED';
  createdBy: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  attendances: Array<{
    id: string;
    userId: string;
    present: boolean;
    user: {
      id: string;
      firstName: string;
      lastName: string;
      email: string;
    };
  }>;
  agendas: Array<{
    id: string;
    title: string;
    order: number;
    discussed?: boolean;
  }>;
  actions: Array<{
    id: string;
    title: string;
    status: 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'OVERDUE';
  }>;
}

export default function MeetingsListPage() {
  const router = useRouter();
  const params = useParams();
  const { currentAudit, currentProgram } = useAuditStore();
  const { user, accessToken } = useAuthStore();
  
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Extract params
  const auditId = Array.isArray(params.auditId) ? params.auditId[0] : params.auditId;
  const programId = Array.isArray(params.programId) ? params.programId[0] : params.programId;

  // Check if current user is team leader
  const isTeamLeader = currentAudit?.teamMembers?.find(
    (tm: any) => tm.userId === user?.id && tm.role === 'TEAM_LEADER'
  ) !== undefined;

  // Load meetings
  const loadMeetings = async () => {
    if (!auditId || !accessToken) return;
    
    setLoading(true);
    try {
      // Fetch meetings from all services
      const [planningMeetings, openingMeeting, closingMeeting] = await Promise.allSettled([
        planningMeetingService.getPlanningMeetingsByAudit(auditId),
        openingMeetingService.getOpeningMeetingByAudit(auditId, accessToken),
        closingMeetingService.getClosingMeetingByAudit(auditId, accessToken)
      ]);

      const allMeetings: Meeting[] = [];

      // Add planning meetings
      if (planningMeetings.status === 'fulfilled') {
        const planningData = planningMeetings.value.meetings || [];
        allMeetings.push(...planningData.map((meeting: any) => ({
          ...meeting,
          type: meeting.type as 'PLANNING' | 'MANAGEMENT_REVIEW'
        })));
      }

      // Add opening meeting
      if (openingMeeting.status === 'fulfilled' && openingMeeting.value) {
        allMeetings.push({
          ...openingMeeting.value.meeting,
          type: 'OPENING' as const,
          title: 'Opening Meeting',
          status: openingMeeting.value.meeting.status === 'UPCOMING' ? 'SCHEDULED' : 
                  openingMeeting.value.meeting.status === 'ACTIVE' ? 'IN_PROGRESS' : 
                  openingMeeting.value.meeting.status,
          agendas: openingMeeting.value.meeting.agendas?.map((agenda: any) => ({
            id: agenda.id,
            title: agenda.agendaText,
            order: agenda.order,
            discussed: agenda.discussed
          })) || [],
          actions: []
        });
      }

      // Add closing meeting
      if (closingMeeting.status === 'fulfilled' && closingMeeting.value) {
        allMeetings.push({
          ...closingMeeting.value.meeting,
          type: 'CLOSING' as const,
          title: 'Closing Meeting',
          status: closingMeeting.value.meeting.status === 'UPCOMING' ? 'SCHEDULED' : 
                  closingMeeting.value.meeting.status === 'ACTIVE' ? 'IN_PROGRESS' : 
                  closingMeeting.value.meeting.status,
          agendas: closingMeeting.value.meeting.agendas?.map((agenda: any) => ({
            id: agenda.id,
            title: agenda.agendaText,
            order: agenda.order,
            discussed: agenda.discussed
          })) || [],
          actions: []
        });
      }

      setMeetings(allMeetings);
    } catch (error) {
      console.error("Failed to load meetings:", error);
      setError("Failed to load meetings");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (auditId && accessToken) {
      loadMeetings();
    }
  }, [auditId, accessToken]);

  // Redirect if no audit context
  useEffect(() => {
    if (!currentAudit || currentAudit.id !== auditId) {
      router.push(`/audits/${programId}`);
    }
  }, [currentAudit, auditId, programId, router]);

  const getMeetingTypeColor = (type: string) => {
    const colors = {
      PLANNING: 'bg-blue-100 text-blue-800',
      OPENING: 'bg-green-100 text-green-800',
      CLOSING: 'bg-purple-100 text-purple-800',
      MANAGEMENT_REVIEW: 'bg-orange-100 text-orange-800'
    };
    return colors[type as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  const getStatusColor = (status: string) => {
    const colors = {
      SCHEDULED: 'bg-blue-100 text-blue-800',
      IN_PROGRESS: 'bg-green-100 text-green-800',
      COMPLETED: 'bg-gray-100 text-gray-800',
      CANCELLED: 'bg-red-100 text-red-800',
      POSTPONED: 'bg-yellow-100 text-yellow-800'
    };
    return colors[status as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  const getMeetingTypeLabel = (type: string) => {
    const labels = {
      PLANNING: 'Planning Meeting',
      OPENING: 'Opening Meeting',
      CLOSING: 'Closing Meeting',
      MANAGEMENT_REVIEW: 'Management Review'
    };
    return labels[type as keyof typeof labels] || type;
  };

  const handleCreateMeeting = () => {
    router.push(`/audits/${programId}/${auditId}/meetings/create`);
  };

  const handleViewMeeting = (meetingId: string) => {
    router.push(`/audits/${programId}/${auditId}/meetings/${meetingId}`);
  };

  if (!currentAudit || !currentProgram || currentAudit.id !== auditId) {
    return (
      <div className="max-w-xl mx-auto mt-20">
        <Card>
          <CardHeader>
            <CardTitle>Loading Audit Context...</CardTitle>
          </CardHeader>
          <CardContent>
            <p>Retrieving audit details. Please wait or return to the audits list.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.back()}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              Audit Meetings
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {currentProgram.title} - Audit #{currentAudit.auditNo}
            </p>
          </div>
        </div>
        
        {isTeamLeader && (
          <Button
            onClick={handleCreateMeeting}
            className="bg-[#00A79D] hover:bg-[#00A79D]/90 text-white"
          >
            <Plus className="h-4 w-4 mr-2" />
            Create Meeting
          </Button>
        )}
      </div>

      {/* Loading State */}
      {loading && (
        <div className="flex items-center justify-center p-8">
          <Loader2 className="h-8 w-8 animate-spin" />
          <span className="ml-2">Loading meetings...</span>
        </div>
      )}

      {/* Error State */}
      {error && (
        <Card>
          <CardContent className="p-6">
            <p className="text-red-600">{error}</p>
            <Button 
              onClick={loadMeetings} 
              className="mt-4"
              variant="outline"
            >
              Retry
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Meetings Grid */}
      {!loading && !error && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {meetings.map((meeting) => (
            <Card 
              key={meeting.id} 
              className="hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => handleViewMeeting(meeting.id)}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-lg mb-2">{meeting.title}</CardTitle>
                    <div className="flex items-center gap-2 mb-2">
                      <Badge className={getMeetingTypeColor(meeting.type)}>
                        {getMeetingTypeLabel(meeting.type)}
                      </Badge>
                      <Badge className={getStatusColor(meeting.status)}>
                        {meeting.status.replace('_', ' ')}
                      </Badge>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {/* Meeting Info */}
                <div className="space-y-2 text-sm text-gray-600">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    <span>{format(new Date(meeting.scheduledAt), 'MMM dd, yyyy HH:mm')}</span>
                  </div>
                  
                  {meeting.venue && (
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4" />
                      <span>{meeting.venue}</span>
                    </div>
                  )}
                  
                  {meeting.duration && (
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4" />
                      <span>{meeting.duration} minutes</span>
                    </div>
                  )}
                </div>

                {/* Attendance Summary */}
                <div className="flex items-center gap-2 text-sm">
                  <Users className="h-4 w-4 text-gray-500" />
                  <span>
                    {meeting.attendances.filter(att => att.present).length} / {meeting.attendances.length} present
                  </span>
                </div>

                {/* Agenda Summary */}
                {meeting.agendas.length > 0 && (
                  <div className="text-sm text-gray-600">
                    <span>{meeting.agendas.length} agenda items</span>
                    {meeting.agendas.some(agenda => agenda.discussed) && (
                      <span className="ml-2 text-green-600">
                        ({meeting.agendas.filter(agenda => agenda.discussed).length} discussed)
                      </span>
                    )}
                  </div>
                )}

                {/* Actions Summary */}
                {meeting.actions.length > 0 && (
                  <div className="text-sm text-gray-600">
                    <span>{meeting.actions.length} actions</span>
                    {meeting.actions.some(action => action.status === 'COMPLETED') && (
                      <span className="ml-2 text-green-600">
                        ({meeting.actions.filter(action => action.status === 'COMPLETED').length} completed)
                      </span>
                    )}
                  </div>
                )}

                {/* Created By */}
                <div className="text-xs text-gray-500 pt-2 border-t">
                  Created by {meeting.createdBy.firstName} {meeting.createdBy.lastName}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && meetings.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Calendar className="h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No meetings yet</h3>
            <p className="text-gray-600 text-center mb-4">
              {isTeamLeader 
                ? "Create your first meeting to start organizing audit activities."
                : "No meetings have been scheduled for this audit yet."
              }
            </p>
            {isTeamLeader && (
              <Button
                onClick={handleCreateMeeting}
                className="bg-[#00A79D] hover:bg-[#00A79D]/90 text-white"
              >
                <Plus className="h-4 w-4 mr-2" />
                Create First Meeting
              </Button>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
} 