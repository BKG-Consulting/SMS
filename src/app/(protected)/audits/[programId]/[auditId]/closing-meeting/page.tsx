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

  // Zustand selectors
  const audit = useAuditStore((s) => s.currentAudit);
  const program = useAuditStore((s) => s.currentProgram);
  const setAudit = useAuditStore((s) => s.setCurrentAudit);
  const setProgram = useAuditStore((s) => s.setCurrentProgram);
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
            if (auditRes?.audit) useAuditStore.getState().setCurrentAudit(auditRes.audit);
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
    const tenantIdStr: string = program?.tenantId ? String(program.tenantId) : '';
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
  }, [program?.tenantId, accessToken, users, setUsers]);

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
          if (!cancelled && res?.audit) useAuditStore.getState().setCurrentAudit(res.audit);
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

  // Use program from store if available, else fallback to audit.program
  const programFromStore = program || audit?.auditProgram;

  // --- SKELETON COMPONENTS ---
  function HeaderSkeleton() {
    return (
      <div className="bg-gradient-to-r from-[#00A79D] to-[#009688] rounded-2xl shadow-lg p-6 animate-pulse flex flex-col gap-3 mb-2">
        <div className="h-6 w-1/3 bg-white/40 rounded mb-2" />
        <div className="flex gap-4">
          <div className="h-4 w-1/4 bg-white/30 rounded" />
          <div className="h-4 w-1/4 bg-white/30 rounded" />
          <div className="h-4 w-1/4 bg-white/30 rounded" />
          <div className="h-4 w-1/4 bg-white/30 rounded" />
        </div>
      </div>
    );
  }
  function AttendanceSkeleton() {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-6 flex flex-col gap-4 animate-pulse">
        <div className="h-5 w-1/3 bg-gray-200 rounded mb-4" />
        {[...Array(3)].map((_, i) => (
          <div key={i} className="flex items-center gap-4 mb-2">
            <div className="w-9 h-9 rounded-full bg-gray-200" />
            <div className="flex-1 h-4 bg-gray-200 rounded" />
            <div className="w-16 h-4 bg-gray-100 rounded" />
            <div className="w-10 h-5 bg-gray-100 rounded" />
          </div>
        ))}
      </div>
    );
  }
  function AgendaSkeleton() {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-6 flex flex-col gap-4 animate-pulse">
        <div className="h-5 w-1/4 bg-gray-200 rounded mb-4" />
        {[...Array(4)].map((_, i) => (
          <div key={i} className="flex items-center gap-4 mb-2">
            <div className="w-6 h-6 bg-gray-200 rounded" />
            <div className="flex-1 h-4 bg-gray-200 rounded" />
          </div>
        ))}
      </div>
    );
  }
  function SaveButtonSkeleton() {
    return (
      <div className="flex justify-end sticky bottom-0 bg-gray-50 py-4 z-10 animate-pulse">
        <div className="w-48 h-12 bg-gray-200 rounded-xl" />
      </div>
    );
  }

  // --- UI logic ---
  if (loading || !users || users.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 py-10 px-2 sm:px-8">
        <div className="max-w-4xl mx-auto flex flex-col gap-8">
          <HeaderSkeleton />
          <AttendanceSkeleton />
          <AgendaSkeleton />
          <SaveButtonSkeleton />
        </div>
      </div>
    );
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
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-[#e6f7f6] py-10 px-2 sm:px-8">
      <div className="max-w-4xl mx-auto flex flex-col gap-8">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#00A79D] to-[#009688] rounded-2xl shadow-lg p-8 flex flex-col gap-3 mb-2 text-white">
          <div className="flex items-center gap-3 mb-2">
            <span className="inline-block text-3xl align-middle">✅</span>
            <h1 className="text-3xl font-extrabold tracking-tight">Closing Meeting</h1>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-base font-medium">
            {programFromStore?.title && <span><b>Program:</b> {programFromStore.title}</span>}
            {audit?.type && <span><b>Audit Type:</b> {audit.type.replace(/_/g, ' ')}</span>}
            {audit?.auditNo && <span><b>Audit No:</b> {audit.auditNo}</span>}
            {audit?.teamMembers && audit.teamMembers.find((tm: any) => tm.role === 'TEAM_LEADER') && (
              <span><b>Team Leader:</b> {(() => {
                const leader = audit.teamMembers.find((tm: any) => tm.role === 'TEAM_LEADER');
                return leader ? `${leader.user.firstName} ${leader.user.lastName}` : "-";
              })()}</span>
            )}
          </div>
        </div>

        {/* Attendance Section */}
        <div className="bg-white rounded-2xl shadow-lg p-8 flex flex-col gap-6 border border-gray-100">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-xl font-bold text-gray-900">Attendance <span className="text-sm text-gray-400 font-normal">(All Attendees)</span></h2>
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500">{presentCount}/{totalAttendees} Present</span>
              <div className="w-32 h-2 bg-gray-200 rounded-full overflow-hidden">
                <div className="h-2 bg-[#00A79D] rounded-full transition-all duration-300" style={{ width: `${attendanceProgress}%` }} />
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {attendees.map((user: any) => {
              const safeId = String(user.id ?? '');
              return (
                <div key={safeId} className="flex items-center gap-4 bg-gray-50 rounded-xl p-4 shadow-sm border border-gray-100">
                  <div className="w-12 h-12 rounded-full bg-[#00A79D]/10 flex items-center justify-center text-[#00A79D] font-bold text-xl shadow">
                    {user.firstName?.[0]}{user.lastName?.[0]}
                  </div>
                  <div className="flex-1">
                    <div className="font-semibold text-gray-900">{user.firstName} {user.lastName}</div>
                    <div className="text-xs text-gray-500">{user.department?.name || "No Department"}</div>
                  </div>
                  <Switch
                    checked={pendingAttendance[safeId] || false}
                    onCheckedChange={(checked) => handleAttendanceChange(safeId, !!checked)}
                    className="mx-auto"
                    aria-label={`Mark ${user.firstName} ${user.lastName} as present`}
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Agenda Section */}
        <div className="bg-white rounded-2xl shadow-lg p-8 flex flex-col gap-6 border border-gray-100">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-xl font-bold text-gray-900">Meeting Agenda</h2>
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500">{agendaDiscussed}/{PREDEFINED_AGENDAS.length} Discussed</span>
              <div className="w-32 h-2 bg-gray-200 rounded-full overflow-hidden">
                <div className="h-2 bg-[#EF8201] rounded-full transition-all duration-300" style={{ width: `${agendaProgress}%` }} />
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-2">
            {PREDEFINED_AGENDAS.map((agenda, idx) => (
              <div key={idx} className="flex items-center gap-4 bg-gray-50 rounded-xl p-4 shadow-sm border border-gray-100">
                <Switch
                  checked={pendingAgenda[idx] || false}
                  onCheckedChange={(checked) => handleAgendaToggle(idx, !!checked)}
                  aria-label={`Mark agenda ${idx + 1} as discussed`}
                />
                <div className="flex-1 text-gray-800 text-base"><span className="font-semibold text-gray-700 mr-2">{idx + 1}.</span> {agenda}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end sticky bottom-0 bg-gradient-to-r from-white to-[#e6f7f6] py-6 z-10 rounded-b-2xl shadow-lg">
          <Button
            className="bg-[#00A79D] text-white px-10 py-4 font-bold rounded-xl shadow-lg hover:bg-[#009688] transition text-lg"
            onClick={handleSaveBatch}
            disabled={savingAttendance || savingAgenda}
          >
            {(savingAttendance || savingAgenda) ? 'Saving...' : 'Save Attendance & Agenda'}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ClosingMeetingPage;