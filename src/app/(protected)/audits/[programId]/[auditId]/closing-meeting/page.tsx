"use client";
import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { usePlanningMeetingStore } from '@/store/planningMeetingStore';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import Loader from '@/components/ui/loader';
import { planningMeetingService } from '@/api/planningMeetingService';
import { toast } from 'react-hot-toast';
import { useAuthStore } from '@/store/authStore';
import { getPlanningMeetingsByAudit, createPlanningMeeting } from '@/api/auditService';
import { useAuditStore } from '@/store/auditStore';
import { useInstitutionBaseStore } from '@/store/institutionBaseStore';
import { fetchUsers } from '@/api/tenantService';
import { auditProgramService } from '@/api/auditProgramService';

// Predefined agendas for closing meeting
const PREDEFINED_AGENDAS = [
  'Introduction and Registration',
  'Thanking the Auditee',
  'Reconfirmation audit Objectives and scope and criteria',
  'Mention of principles of sampling followed in auditing',
  'Presentation of the findings - summary Positives, Observation and nonconformities in detail',
  'Presentation of conclusion and opinion',
  'Discussion on the findings',
  'Corrective action dates',
  'Follow up dates',
  'Reconfirmation of confidentiality',
];

const MEETING_TYPE = 'CLOSING';

const ClosingMeetingPage = () => {
  const { programId, auditId } = useParams();

  // Store selectors
  const loading = usePlanningMeetingStore((s) => s.loading);
  const error = usePlanningMeetingStore((s) => s.error);
  const updateMeeting = usePlanningMeetingStore((s) => s.updateMeeting);

  // Local state for pending changes
  const [pendingAttendance, setPendingAttendance] = useState<Record<string, boolean>>({});
  const [pendingAgenda, setPendingAgenda] = useState<Record<number, boolean>>({});
  const [savingAttendance, setSavingAttendance] = useState(false);
  const [savingAgenda, setSavingAgenda] = useState(false);

  const { accessToken } = useAuthStore();
  const planningMeetingStore = usePlanningMeetingStore();

  // Zustand selectors for audit and users
  const audit = useAuditStore((s) => s.audit);
  const users = useInstitutionBaseStore((s) => s.users) || [];
  const setUsers = useInstitutionBaseStore((s: any) => s.setUsers);

  // --- Permissions: is current user team leader? ---
  const currentUserId = useAuthStore.getState().user?.id;
  const isTeamLeader = audit?.teamMembers?.some((tm: any) => tm.userId === currentUserId && tm.role === 'TEAM_LEADER');
  const [creating, setCreating] = useState(false);

  // --- Find closing meeting ---
  const closingMeeting = planningMeetingStore.meetings.find((m: any) => m.auditId === auditId && m.type === 'CLOSING');

  // --- Create meeting handler ---
  const handleCreateMeeting = async () => {
    if (!auditId || !accessToken) return;
    setCreating(true);
    try {
      const now = new Date();
      const scheduledAtLocal = now.toISOString().slice(0, 16);
      const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const auditIdStr = String(auditId ?? '');
      await createPlanningMeeting(auditIdStr, { scheduledAtLocal, timeZone, type: 'CLOSING' }, accessToken);
      // Refetch meetings
      const res = await getPlanningMeetingsByAudit(auditIdStr, accessToken);
      planningMeetingStore.setMeetings(res.meetings || res || []);
      toast.success('Closing meeting created');
    } catch (e: any) {
      toast.error(e?.message || 'Failed to create closing meeting');
    } finally {
      setCreating(false);
    }
  };

  // Initialize pending state from store data
  useEffect(() => {
    if (!closingMeeting) return;
    const att: Record<string, boolean> = {};
    (closingMeeting.attendances || []).forEach((a: any) => {
      att[String(a.userId ?? '')] = !!a.present;
    });
    setPendingAttendance(att);
    const agendaMap: Record<number, boolean> = {};
    PREDEFINED_AGENDAS.forEach((agenda, idx) => {
      agendaMap[idx] = !!(closingMeeting.agendas || []).find((a: any) => a.agendaText === agenda);
    });
    setPendingAgenda(agendaMap);
  }, [closingMeeting]);

  // On mount, fetch meetings if not in store
  useEffect(() => {
    let auditIdStr = '';
    if (Array.isArray(auditId)) {
      auditIdStr = String(auditId[0] ?? '');
    } else {
      auditIdStr = String(auditId ?? '');
    }
    if (!auditIdStr || !(accessToken || '')) return;
    let cancelled = false;
    async function loadMeeting() {
      // Try to get from store
      const meetings = planningMeetingStore.meetings;
      let closing = meetings.find((m: any) => m.auditId === auditIdStr && m.type === MEETING_TYPE);
      if (!closing) {
        // Fetch from backend and update store
        try {
          const res = await getPlanningMeetingsByAudit(auditIdStr as string, accessToken || '');
          const fetchedMeetings = res.meetings || res || [];
          planningMeetingStore.setMeetings(fetchedMeetings);
          // After fetching meetings, fetch audit by ID and set in store
          if (auditIdStr) {
            const auditRes = await auditProgramService.getAuditById(auditIdStr);
            if (auditRes?.audit) useAuditStore.getState().setAudit(auditRes.audit);
          }
        } catch (e: any) {
          toast.error(e?.message || 'Failed to fetch closing meeting');
        }
      }
    }
    loadMeeting();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auditId, accessToken]);

  // Fetch all users for the tenant (not filtered)
  useEffect(() => {
    let cancelled = false;
    const tenantIdStr: string = audit?.tenantId ? String(audit.tenantId) : '';
    const accessTokenStr: string = accessToken ? String(accessToken) : '';
    async function fetchAllTenantUsers() {
      if ((!users || users.length === 0) && tenantIdStr && accessTokenStr) {
        try {
          const fetched = await fetchUsers(tenantIdStr, accessTokenStr);
          if (!cancelled) setUsers(fetched.users || fetched);
        } catch (e: any) {
          toast.error(e?.message || 'Failed to fetch users for tenant');
        }
      }
    }
    fetchAllTenantUsers();
    return () => { cancelled = true; };
  }, [audit?.tenantId, accessToken, users, setUsers]);

  // Auto-create closing meeting if not found
  useEffect(() => {
    let cancelled = false;
    const auditIdStr = Array.isArray(auditId) ? String(auditId[0] ?? '') : String(auditId ?? '');
    async function createClosingMeetingIfNeeded() {
      if (loading) return;
      if (!closingMeeting && auditIdStr && audit) {
        try {
          toast.loading('Creating closing meeting...');
          // Use current user as creator, scheduledAt = now
          const now = new Date();
          const scheduledAtLocal = now.toISOString().slice(0, 16); // 'YYYY-MM-DDTHH:mm'
          const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
          // Call API to create meeting
          await createPlanningMeeting(auditIdStr, {
            scheduledAtLocal,
            timeZone,
            type: MEETING_TYPE,
          }, accessToken || '');
          // After creation, fetch meetings again
          const refetch = await getPlanningMeetingsByAudit(auditIdStr, accessToken || '');
          planningMeetingStore.setMeetings(refetch.meetings || refetch || []);
          toast.dismiss();
          toast.success('Closing meeting created');
        } catch (e: any) {
          toast.dismiss();
          toast.error(e?.message || 'Failed to create closing meeting');
        }
      }
    }
    createClosingMeetingIfNeeded();
    return () => { cancelled = true; };
  }, [closingMeeting, auditId, accessToken, audit, loading]);

  // Fetch audit and program if not loaded (mirror opening meeting page)
  useEffect(() => {
    let cancelled = false;
    const auditIdStr = Array.isArray(auditId) ? String(auditId[0] ?? '') : String(auditId ?? '');
    async function fetchData() {
      try {
        if ((!audit || audit.id !== auditIdStr) && auditIdStr) {
          const res = await auditProgramService.getAuditById(auditIdStr);
          if (!cancelled && res?.audit) useAuditStore.getState().setAudit(res.audit);
        }
        // Optionally fetch program if needed (not strictly required for team leader check)
      } catch (e) {
        // Ignore errors for now
      }
    }
    fetchData();
    return () => { cancelled = true; };
  }, [auditId, audit]);

  const handleAttendanceChange = (userId: string, present: boolean) => {
    setPendingAttendance((prev) => ({ ...prev, [userId]: present }));
  };

  const handleAgendaToggle = (idx: number, checked: boolean) => {
    setPendingAgenda((prev) => ({ ...prev, [idx]: checked }));
  };

  // Save handler (batch update)
  const handleSaveBatch = async () => {
    console.log('[ClosingMeeting] handleSaveBatch called', { closingMeeting });
    console.log('[ClosingMeeting] audit.teamMembers:', audit?.teamMembers);
    if (!closingMeeting || !closingMeeting.id || !audit || !audit.teamMembers) {
      toast.error('Meeting or audit not ready');
      return;
    }
    if (!Array.isArray(audit.teamMembers) || audit.teamMembers.length === 0) {
      toast.error('No team members found for this audit. Cannot save attendance.');
      return;
    }
    setSavingAttendance(true);
    setSavingAgenda(true);
    try {
      // Build attendanceUpdates: { [userId]: { userId, present } }
      const attendanceUpdates = (audit.teamMembers || []).reduce((acc: any, user: any) => {
        const safeId = String(user.userId ?? '');
        acc[safeId] = {
          userId: safeId,
          present: !!pendingAttendance[safeId],
        };
        return acc;
      }, {});
      // Build agendaUpdates: { add: AgendaData[] }
      const agendaAdds: { agendaText: string; order: number }[] = PREDEFINED_AGENDAS.map((agenda, idx) =>
        pendingAgenda[idx] ? { agendaText: agenda, order: idx + 1 } : null
      ).filter((item): item is { agendaText: string; order: number } => item !== null);
      const batchPayload = {
        meetingId: closingMeeting.id,
        attendanceUpdates,
        agendaUpdates: { add: agendaAdds },
        statusUpdate: 'COMPLETED',
      };
      await planningMeetingService.batchUpdateMeeting(batchPayload);
      // Refetch meetings to update store
      if (closingMeeting.auditId && accessToken) {
        const res = await getPlanningMeetingsByAudit(String(closingMeeting.auditId), accessToken);
        planningMeetingStore.setMeetings(res.meetings || res || []);
      }
      toast.success('Attendance and agenda saved successfully');
    } catch (e: any) {
      console.error('[ClosingMeeting] Error batch saving', e);
      toast.error(e?.message || 'Failed to save attendance/agenda');
    } finally {
      setSavingAttendance(false);
      setSavingAgenda(false);
    }
  };

  // Attendance progress (all team members for audit)
  // const attendees = audit?.teamMembers?.map((tm: any) => tm.user) || [];
  // For closing meeting: attendees are all tenant users except those whose only role is 'user'
  const attendees = (users || []).filter((user: any) => {
    // Support both roles and userRoles
    const roles = user.roles || (user.userRoles ? user.userRoles.map((ur: any) => ur.role) : []);
    // Exclude if only role is 'user' (case-insensitive)
    if (!roles || roles.length === 0) return false;
    // If every role is 'user', exclude
    const allUser = roles.every((role: any) => (role.name || '').toLowerCase() === 'user');
    return !allUser;
  });
  const totalAttendees = attendees.length;
  const presentCount = attendees.filter((user: any) => pendingAttendance[String(user.id ?? '')]).length;
  const attendanceProgress = totalAttendees > 0 ? Math.round((presentCount / totalAttendees) * 100) : 0;

  // Agenda progress
  const agendaDiscussed = PREDEFINED_AGENDAS.filter((_, idx) => pendingAgenda[idx]).length;
  const agendaProgress = PREDEFINED_AGENDAS.length > 0 ? Math.round((agendaDiscussed / PREDEFINED_AGENDAS.length) * 100) : 0;

  // --- UI logic ---
  if (loading || !users || users.length === 0) {
    return <div className="flex items-center justify-center h-64">Loading meeting and users...</div>;
  }
  if (error) {
    return <div className="flex items-center justify-center h-64 text-red-500">{error}</div>;
  }
  if (!closingMeeting) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[300px]">
        <div className="text-lg text-gray-700 mb-4">No Closing Meeting exists yet.</div>
        {isTeamLeader ? (
          <Button onClick={handleCreateMeeting} disabled={creating}>
            {creating ? 'Creating...' : 'Create Closing Meeting'}
          </Button>
        ) : (
          <div className="text-gray-500">Waiting for team leader to create the meeting.</div>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6 bg-white rounded-lg shadow-lg mt-8">
      <h1 className="text-2xl font-bold mb-2">Closing Meeting</h1>
      <p className="text-gray-600 mb-6">Manage attendance and agenda for the closing meeting.</p>
      {loading && <Loader />}
      {error && <div className="text-red-500 mb-4">{error}</div>}
      {/* Attendance Section */}
      <section className="mb-8">
        <h2 className="text-lg font-semibold mb-2">Attendance</h2>
        <div className="flex items-center gap-4 mb-2">
          <span className="text-sm text-gray-700">Present: {presentCount}/{totalAttendees}</span>
          <div className="w-48 bg-gray-200 rounded-full h-2">
            <div
              className="bg-green-500 h-2 rounded-full"
              style={{ width: `${attendanceProgress}%` }}
            />
          </div>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th className="p-3 text-left">Name</th>
              <th className="p-3 text-left">Department</th>
              <th className="p-3 text-center">Present</th>
            </tr>
          </thead>
          <tbody>
            {attendees.map((user: any) => {
              const safeId = String(user.id ?? '');
              return (
                <tr key={safeId} className="hover:bg-gray-50 transition">
                  <td className="p-3 border-b font-medium text-gray-900 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold text-lg shadow-sm">
                      {user.firstName?.[0]}{user.lastName?.[0]}
                    </div>
                    <span>{user.firstName} {user.lastName}</span>
                  </td>
                  <td className="p-3 border-b text-gray-700">{user.department?.name || "No Department"}</td>
                  <td className="p-3 border-b text-center">
                    <Switch
                      checked={pendingAttendance[safeId] || false}
                      onCheckedChange={(checked) => handleAttendanceChange(safeId, !!checked)}
                      className="mx-auto"
                      aria-label={`Mark ${user.firstName} ${user.lastName} as present`}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
      {/* Agenda Section */}
      <section className="mb-8">
        <h2 className="text-lg font-semibold mb-2">Agenda</h2>
        <div className="flex items-center gap-4 mb-2">
          <span className="text-sm text-gray-700">Discussed: {agendaDiscussed}/{PREDEFINED_AGENDAS.length}</span>
          <div className="w-48 bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-500 h-2 rounded-full"
              style={{ width: `${agendaProgress}%` }}
            />
          </div>
        </div>
        <table className="w-full text-sm">
          <tbody>
            {PREDEFINED_AGENDAS.map((agenda, idx) => (
              <tr key={idx} className="hover:bg-gray-50 transition">
                <td className="p-3">
                  <Switch
                    checked={pendingAgenda[idx] || false}
                    onCheckedChange={(checked) => handleAgendaToggle(idx, !!checked)}
                    aria-label={`Mark agenda ${idx + 1} as discussed`}
                  />
                </td>
                <td className="p-3 text-gray-800">{idx + 1}.) {agenda}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      {/* Save Button */}
      <div className="flex justify-end">
        <Button onClick={handleSaveBatch} disabled={savingAttendance || savingAgenda}>
          {(savingAttendance || savingAgenda) ? 'Saving...' : 'Save'}
        </Button>
      </div>
    </div>
  );
};

export default ClosingMeetingPage;