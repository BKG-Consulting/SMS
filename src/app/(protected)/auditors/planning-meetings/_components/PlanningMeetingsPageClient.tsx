'use client';
import PlanningMeetingsClient from './PlanningMeetingsClient';
import { getAuditorDashboardData } from '../../fetch';
import { useAuthStore } from '@/store/authStore';
import { useMeetingsStore } from '@/store/meetingsStore';
import { Suspense } from 'react';
import { PlanningMeetingsSkeleton } from './skeleton';

export default function PlanningMeetingsPageClient({ searchParams }: { searchParams?: { selected_time_frame?: string } }) {
  const selectedTimeFrame = searchParams?.selected_time_frame || 'This Month';

  const reloadDashboardData = async () => {
    const { accessToken } = useAuthStore.getState();
    const dashboardData = await getAuditorDashboardData(accessToken || '');
    const setMeetings = useMeetingsStore.getState().setMeetings;
    const meetingsData = dashboardData.planningMeetings?.map((meeting: any) => ({
      id: meeting.id,
      scheduledAt: meeting.scheduledAt,
      auditNo: String(meeting.audit.auditNo || ''),
      programTitle: String(meeting.audit.auditProgram.title || ''),
      attendees: meeting.attendances?.length || 0,
      agendaItems: meeting.agendas?.length || 0,
      notes: meeting.notes,
      auditId: meeting.auditId,
      programId: meeting.audit.auditProgramId,
      createdBy: meeting.createdBy,
      status: meeting.status,
    })) || [];
    setMeetings(meetingsData);
  };

  return (
    <Suspense fallback={<PlanningMeetingsSkeleton />}>
      <PlanningMeetingsClient selectedTimeFrame={selectedTimeFrame} reloadDashboardData={reloadDashboardData} />
    </Suspense>
  );
} 