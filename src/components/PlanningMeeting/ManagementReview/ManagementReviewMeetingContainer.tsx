"use client";

import React, { useEffect, useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2, Save } from 'lucide-react';
import { fetchUsers as fetchTenantUsers } from '@/api/tenantService';
import { useAuth } from '@/context/auth-context';
import { useTenantsStore } from '@/store/tenantsStore';
import { useManagementReviewMeeting } from '@/hooks/useManagementReviewMeeting';
import { MeetingHeader } from './MeetingHeader';
import { AttendanceSection } from './AttendanceSection';
import { AgendaSection } from './AgendaSection';
import { ManagementReviewMeetingProps } from '@/types/managementReviewMeeting';
import type { UserRole } from '@/types/common';
import { MANAGEMENT_REVIEW_AGENDAS } from '@/constants/managementReviewAgendas';

export function ManagementReviewMeetingContainer({
  meetingId,
  programId,
  auditId
}: ManagementReviewMeetingProps) {
  // Use AuthContext for user and token (best practice)
  const { user, token } = useAuth();
  const [attendees, setAttendees] = useState<any[]>([]); // Changed type to any[] as ApiUser is removed
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [attendeesLoading, setAttendeesLoading] = useState(true);
  const [agendaNotes, setAgendaNotes] = useState<Record<string, string>>({});
  const [discussedAgendas, setDiscussedAgendas] = useState<Record<string, boolean>>({});
  
  const {
    meeting,
    attendances,
    agendaNotes: meetingAgendaNotes,
    loading,
    error,
    saving,
    updateAttendance,
    updateAgendaNote,
    saveMeeting,
    startMeeting,
    completeMeeting
  } = useManagementReviewMeeting(meetingId);

  // Defensive: get tenant and token from store
  // Use AuthContext for user and token (best practice)
  const { user: contextUser, token: contextToken } = useAuth();
  const tenant = useTenantsStore.getState().currentInstitution;
  // Memoize effectiveTenant to avoid infinite loop
  const effectiveTenant = useMemo(() => {
    if (tenant && tenant.id) return tenant;
    if (contextUser && contextUser.tenantId) {
      return { id: contextUser.tenantId, name: contextUser.tenantName };
    }
    return null;
  }, [tenant, contextUser]);

  // Initialize agendaNotes for dynamic agendas
  useEffect(() => {
    if (meeting && Array.isArray((meeting as any).agendas) && (meeting as any).agendas.length > 0) {
      // Use agenda.id as key
      const initialNotes: Record<string, string> = {};
      const initialDiscussed: Record<string, boolean> = {};
      ((meeting as any).agendas as Array<{ id: string, discussed?: boolean }>).forEach((agenda) => {
        initialNotes[agenda.id] = '';
        initialDiscussed[agenda.id] = !!agenda.discussed;
      });
      setAgendaNotes(initialNotes);
      setDiscussedAgendas(initialDiscussed);
    } else if (meeting && (meeting as any).type === 'MANAGEMENT_REVIEW') {
      // Fallback to static keys for management review
      const initialNotes: Record<string, string> = {};
      const initialDiscussed: Record<string, boolean> = {};
      MANAGEMENT_REVIEW_AGENDAS.forEach((agenda) => {
        initialNotes[agenda.key] = '';
        initialDiscussed[agenda.key] = false;
      });
      setAgendaNotes(initialNotes);
      setDiscussedAgendas(initialDiscussed);
    }
  }, [meeting]);

  const handleAgendaNoteChange = (agendaKey: string, value: string) => {
    setAgendaNotes((prev) => ({ ...prev, [agendaKey]: value }));
  };

  const handleDiscussedChange = (agendaKey: string, discussed: boolean) => {
    setDiscussedAgendas((prev) => ({ ...prev, [agendaKey]: discussed }));
  };

  // Timeout fallback for loading
  const [waited, setWaited] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setWaited(true), 4000);
    return () => clearTimeout(timer);
  }, []);

  // Fetch attendees for the tenant
  const fetchAttendees = async () => {
    setAttendeesLoading(true);
    try {
      if (!effectiveTenant || !effectiveTenant.id || !token) {
        setFetchError('Tenant or token not found');
        setAttendeesLoading(false);
        return;
      }
      // FIX: fetchTenantUsers returns { users: [...] }
      const usersData = await fetchTenantUsers(effectiveTenant.id as string, token as string);
      const users = Array.isArray(usersData.users) ? usersData.users : [];
      setAttendees(users);
      // Initialize attendance for new attendees
      const newAttendances = { ...attendances };
      users.forEach((attendee: any) => {
        if (!(attendee.id in newAttendances)) {
          newAttendances[attendee.id] = false;
        }
      });
    } catch (error) {
      setFetchError('Failed to fetch attendees');
      console.error('Failed to fetch attendees:', error);
    } finally {
      setAttendeesLoading(false);
    }
  };

  // Save/complete logic: update to send discussed status
  const saveWithDiscussed = async () => {
    await saveMeeting();
  };
  const completeWithDiscussed = async () => {
    await completeMeeting();
  };

  // Check if user can manage this meeting
  const canManage = meeting && meeting.status !== 'COMPLETED';

  // Only fetch attendees when tenant and token are available
  useEffect(() => {
    if (effectiveTenant && effectiveTenant.id && contextToken) {
      fetchAttendees();
    }
    // The dependency array is always [effectiveTenant, contextToken] and never changes size/order
  }, [effectiveTenant, contextToken]);

  if (!effectiveTenant || !effectiveTenant.id || !contextToken) {
    if (waited) {
      return (
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <div className="mb-4">
              <svg className="h-12 w-12 mx-auto text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <circle cx="12" cy="12" r="10" strokeWidth="4" stroke="currentColor" fill="none" />
              </svg>
            </div>
            <h2 className="text-lg font-semibold text-gray-900 mb-2">Error Loading Meeting</h2>
            <p className="text-gray-600">Could not load institution or authentication context. Please log in again.</p>
            <pre className="text-xs text-gray-400 mt-2">{JSON.stringify({ effectiveTenant, token }, null, 2)}</pre>
          </div>
        </div>
      );
    }
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="mb-4">
            <svg className="h-12 w-12 mx-auto animate-spin text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <circle cx="12" cy="12" r="10" strokeWidth="4" stroke="currentColor" fill="none" />
            </svg>
          </div>
          <h2 className="text-lg font-semibold text-gray-900 mb-2">Loading Meeting...</h2>
          <p className="text-gray-600">Please wait while we load your institution context.</p>
        </div>
      </div>
    );
  }

  const handleToggleAttendance = (userId: string) => {
    const currentStatus = attendances[userId] || false;
    updateAttendance(userId, !currentStatus);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-blue-500 mx-auto mb-4" />
          <p className="text-gray-600">Loading meeting details...</p>
        </div>
      </div>
    );
  }

  if (error || fetchError) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-500 mb-4">
            <svg className="h-12 w-12 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <h2 className="text-lg font-semibold text-gray-900 mb-2">Error Loading Meeting</h2>
          <p className="text-gray-600">{error || fetchError}</p>
        </div>
      </div>
    );
  }

  if (!meeting) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-lg font-semibold text-gray-900 mb-2">Meeting Not Found</h2>
          <p className="text-gray-600">The requested meeting could not be found.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <MeetingHeader
        meeting={meeting}
        onStartMeeting={startMeeting}
        onCompleteMeeting={completeWithDiscussed}
        canManage={!!canManage}
      />

      {/* Main Content */}
      <div className="flex-1 flex flex-col md:flex-row gap-8 px-8 py-6">
        {/* Attendees Section */}
        <AttendanceSection
          attendees={attendees}
          attendances={attendances}
          loading={attendeesLoading}
          onToggleAttendance={handleToggleAttendance}
          canManage={!!canManage}
        />

        {/* Agenda Section */}
        <AgendaSection
          agendaNotes={agendaNotes}
          onAgendaNoteChange={handleAgendaNoteChange}
          canEdit={!!canManage}
          agendas={Array.isArray((meeting as any).agendas) && (meeting as any).agendas.length > 0 ? (meeting as any).agendas : undefined}
          discussedAgendas={discussedAgendas}
          onDiscussedChange={handleDiscussedChange}
        />
      </div>

      {/* Sticky Save Button */}
      {canManage && (
        <div className="sticky bottom-0 left-0 w-full bg-white border-t shadow-sm flex justify-end px-8 py-4 z-20">
          <Button
            onClick={saveWithDiscussed}
            disabled={saving}
            className="flex items-center gap-2"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {saving ? 'Saving...' : 'Save Meeting'}
          </Button>
        </div>
      )}
    </div>
  );
} 