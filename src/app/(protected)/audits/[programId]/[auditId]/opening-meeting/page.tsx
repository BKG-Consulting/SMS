"use client";
import React, { useEffect, useState, Fragment, useMemo } from "react";
import { useParams } from "next/navigation";
import { useAuditStore } from "@/store/auditStore";
import { auditProgramService } from "@/api/auditProgramService";
import { getAuditProgramById } from "@/api/auditService";
import { useAuthStore } from "@/store/authStore";
import { fetchUsers } from "@/api/tenantService";
import { useInstitutionBaseStore } from "@/store/institutionBaseStore";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { addOrUpdateAttendance, addAgendaItem, getPlanningMeetingsByAudit } from "@/api/auditService";
import { toast } from "sonner";
import { planningMeetingService } from '@/api/planningMeetingService';
import { usePlanningMeetingStore } from '@/store/planningMeetingStore';
import { updateAgendaDiscussed, updateAttendance, createMeeting, getMeetingsByType } from '@/api/meetingService';

// --- Custom hook for optimized data fetching ---
function useOpeningMeetingData({ auditId, programId, accessToken, setAudit, setProgram, setUsers, audit, program, users }: {
  auditId: string;
  programId: string;
  accessToken: string;
  setAudit: (audit: any) => void;
  setProgram: (program: any) => void;
  setUsers: (users: any) => void;
  audit: any;
  program: any;
  users: any[];
}) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [initialLoaded, setInitialLoaded] = useState(false);
  const [meetingId, setMeetingId] = useState<string>('');
  const [agendas, setAgendas] = useState<any[]>([]);
  const [attendances, setAttendances] = useState<any[]>([]);
  const planningMeetingStore = usePlanningMeetingStore();

  useEffect(() => {
    let cancelled = false;
    async function fetchAll() {
      setLoading(true);
      setError(null);
      try {
        // Parallel fetches
        const auditPromise = (!audit || audit.id !== auditId) && auditId ? auditProgramService.getAuditById(auditId) : null;
        const programPromise = (!program || program.id !== programId) && programId && accessToken ? getAuditProgramById(programId, accessToken) : null;
        const usersPromise = ((!users || users.length === 0) && program?.tenantId && accessToken) ? fetchUsers(program.tenantId, accessToken) : null;
        const meetingsPromise = (auditId && accessToken) ? getPlanningMeetingsByAudit(auditId, accessToken) : null;
        const [auditRes, programRes, usersRes, meetingsRes] = await Promise.all([
          auditPromise,
          programPromise,
          usersPromise,
          meetingsPromise,
        ]);
        if (!cancelled) {
          if (auditRes) setAudit(auditRes.audit);
          if (programRes) setProgram(programRes.auditProgram || programRes.program);
          if (usersRes) setUsers(usersRes.users || usersRes);
          if (meetingsRes) planningMeetingStore.setMeetings(meetingsRes.meetings || meetingsRes || []);
          // Find opening meeting
          const meetings = meetingsRes ? (meetingsRes.meetings || meetingsRes || []) : planningMeetingStore.meetings;
          const opening = meetings.find((m: any) => m.auditId === auditId && m.type === 'OPENING');
          if (opening) {
            setMeetingId(opening.id || '');
            setAgendas(opening.agendas || []);
            setAttendances(opening.attendances || []);
          }
          setInitialLoaded(true);
        }
      } catch (e: any) {
        if (!cancelled) setError(e?.message || "Failed to load data");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchAll();
    return () => { cancelled = true; };
  }, [auditId, programId, accessToken]);

  // Keep agendas/attendances in sync with store
  useEffect(() => {
    if (!meetingId) return;
    const meeting = planningMeetingStore.getMeetingById(meetingId);
    if (meeting) {
      setAgendas(meeting.agendas || []);
      setAttendances(meeting.attendances || []);
    }
  }, [planningMeetingStore.meetings, meetingId]);

  return { loading, error, initialLoaded, agendas, attendances, meetingId, setAgendas, setAttendances };
}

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

export default function OpeningMeetingPage() {
  const params = useParams();
  const programId = Array.isArray(params.programId) ? params.programId[0] : params.programId;
  const auditId = Array.isArray(params.auditId) ? params.auditId[0] : params.auditId;
  const { accessToken } = useAuthStore();

  // Zustand selectors
  const audit = useAuditStore((s) => s.currentAudit);
  const program = useAuditStore((s) => s.currentProgram);
  const setAudit = useAuditStore((s) => s.setCurrentAudit);
  const setProgram = useAuditStore((s) => s.setCurrentProgram);
  const users = useInstitutionBaseStore((s) => s.users);
  const setUsers = useInstitutionBaseStore((s: any) => s.setUsers);
  const planningMeetingStore = usePlanningMeetingStore();

  // Use optimized hook
  const {
    loading,
    error,
    initialLoaded,
    agendas,
    attendances,
    meetingId,
    setAgendas,
    setAttendances,
  } = useOpeningMeetingData({
    auditId: auditId || '',
    programId: programId || '',
    accessToken: accessToken || '',
    setAudit,
    setProgram,
    setUsers,
    audit,
    program,
    users
  });

  // Add debug logs for data load
  useEffect(() => {
    console.log('[OpeningMeeting] Params:', { auditId, programId });
    console.log('[OpeningMeeting] Users:', users);
    console.log('[OpeningMeeting] Meetings:', planningMeetingStore.meetings);
  }, [auditId, programId, users, planningMeetingStore.meetings]);

  // Filter users to only auditors
  const filteredAuditors = (users || []).filter(
    (user: any) =>
      Array.isArray(user.roles) &&
      user.roles.some((role: any) => role.name === "AUDITOR")
  );

  // Local state for pending changes (optional, for editing before save)
  const [pendingAttendance, setPendingAttendance] = useState<Record<string, boolean>>({});
  const [pendingAgenda, setPendingAgenda] = useState<Record<number, boolean>>({});

  // --- Meeting state ---
  const [savingAttendance, setSavingAttendance] = useState(false);
  const [savingAgenda, setSavingAgenda] = useState(false);

  // Add debug log for found meeting
  useEffect(() => {
    console.log('[OpeningMeeting] Found opening meeting:', planningMeetingStore.getMeetingById(meetingId));
  }, [meetingId, planningMeetingStore.meetings]);

  const PREDEFINED_AGENDAS = [
    "Introduction and registration",
    "Confirmation of Audit Objectives, Scope & Criteria",
    "Confirmation of the Audit plan",
    "Methods and procedures to be used to conduct the audit",
    "Confirmation of the formal Communication channels",
    "Confirmation of language to be used during the audit",
    "Confirmation that during the audit, the auditee shall be kept informed of Progress",
    "Confirmation of Resources required",
    "Confirmation of matters relating to Confidentiality",
    "Confirmation of the relevant work safety, emergency and Safety of the Auditors",
    "Confirmation of the Availability of guides ,including stating their roles and responsibilities",
    "Method of Reporting of the findings including grading of non conformities",
    "Conditions under which an audit may be terminated",
  ];

  // When meeting data changes, initialize pending state from store data
  useEffect(() => {
    // Attendance: map userId to present
    const att: Record<string, boolean> = {};
    attendances.forEach((a: any) => {
      att[a.userId] = !!a.present;
    });
    setPendingAttendance(att);
    // Agenda: map agenda index to discussed (true if present in agendas)
    const agendaMap: Record<number, boolean> = {};
    PREDEFINED_AGENDAS.forEach((agenda, idx) => {
      agendaMap[idx] = !!agendas.find((a: any) => a.agendaText === agenda);
    });
    setPendingAgenda(agendaMap);
  }, [attendances, agendas]);

  // Add debug logs for attendance/agenda state
  useEffect(() => {
    console.log('[OpeningMeeting] Attendance state:', pendingAttendance);
    console.log('[OpeningMeeting] Agenda state:', pendingAgenda);
  }, [pendingAttendance, pendingAgenda]);

  const handleAttendanceChange = async (userId: string, present: boolean) => {
    setPendingAttendance((prev) => ({ ...prev, [userId]: present }));
    // Optimistic update: persist attendance state immediately if attendance record exists in backend
    const attendance = (attendances || []).find((a: any) => a.userId === userId);
    if (attendance && attendance.id && accessToken) {
      try {
        await updateAttendance(meetingId, { userId, present }, accessToken);
      } catch (e) {
        setPendingAttendance((prev) => ({ ...prev, [userId]: !present }));
        toast.error('Failed to update attendance');
      }
    }
  };

  const handleAgendaToggle = async (idx: number, checked: boolean) => {
    setPendingAgenda((prev) => ({ ...prev, [idx]: checked }));
    // Optimistic update: persist discussed state immediately if agenda exists in backend
    const agendaText = PREDEFINED_AGENDAS[idx];
    const agenda = (agendas || []).find((a: any) => a.agendaText === agendaText);
    if (agenda && agenda.id && accessToken) {
      try {
        await updateAgendaDiscussed(agenda.id, checked, accessToken);
      } catch (e) {
        setPendingAgenda((prev) => ({ ...prev, [idx]: !checked }));
        toast.error('Failed to update agenda discussed state');
      }
    }
  };

  // --- Save Attendance & Agenda Handler (BATCH) ---
  const handleSaveBatch = async () => {
    if (!meetingId || !accessToken) {
      toast.error('Meeting not ready');
      return;
    }
    setSavingAttendance(true);
    setSavingAgenda(true);
    try {
      // Only create initial attendance records if they don't exist
      const attendanceUpdates: Record<string, { present: boolean; remarks: string }> = {};
      if (!attendances || attendances.length === 0) {
        filteredAuditors.forEach((user: any) => {
          const safeId = String(user.id ?? '');
          attendanceUpdates[safeId] = {
            present: !!pendingAttendance[safeId],
            remarks: 'Present',
          };
        });
      }

      // Create all predefined agenda records if they don't exist (agendas are hardcoded)
      let agendaAdds: { agendaText: string; order: number }[] = [];
      if (!agendas || agendas.length === 0) {
        // Create all predefined agendas initially
        agendaAdds = PREDEFINED_AGENDAS.map((agenda, idx) => ({
          agendaText: agenda,
          order: idx + 1
        }));
      }

      // If no agenda is marked as discussed, mark all as discussed
      const agendaValues = Object.values(pendingAgenda);
      if (agendaValues.every((v) => !v)) {
        Object.keys(pendingAgenda).forEach((k) => {
          pendingAgenda[Number(k)] = true;
        });
      }

      const batchPayload: any = {
        meetingId,
        agendaUpdates: {},
      };
      
      // Only include attendance updates if we need to create initial records
      if (Object.keys(attendanceUpdates).length > 0) {
        batchPayload.attendanceUpdates = attendanceUpdates;
      }
      
      // Only include agenda adds if we need to create initial records
      if (agendaAdds.length > 0) {
        batchPayload.agendaUpdates.add = agendaAdds;
      }

      console.log('[OpeningMeeting] Saving batch (initial creation only):', batchPayload);
      await planningMeetingService.batchUpdateMeeting(batchPayload);
      toast.success('Meeting data initialized successfully');
      console.log('[OpeningMeeting] Save response: success');
    } catch (e: any) {
      console.error('[OpeningMeeting] Error batch saving', e);
      toast.error(e?.message || 'Failed to initialize meeting data');
    } finally {
      setSavingAttendance(false);
      setSavingAgenda(false);
    }
  };

  // Attendance progress (use attendances from store)
  const totalAuditors = filteredAuditors.length;
  const presentCount = filteredAuditors.filter((user: any) => pendingAttendance[String(user.id ?? '')]).length;
  const attendanceProgress = totalAuditors > 0 ? Math.round((presentCount / totalAuditors) * 100) : 0;

  // Agenda progress (use agendas from store)
  const agendaDiscussed = PREDEFINED_AGENDAS.filter((_, idx) => pendingAgenda[idx]).length;
  const agendaProgress = PREDEFINED_AGENDAS.length > 0 ? Math.round((agendaDiscussed / PREDEFINED_AGENDAS.length) * 100) : 0;

  // Helper for avatar initials
  const getInitials = (user: any) => {
    if (!user) return "?";
    const first = user.firstName?.[0] || "";
    const last = user.lastName?.[0] || "";
    return (first + last).toUpperCase();
  };

  // --- Permissions: is current user team leader? ---
  const currentUserId = useAuthStore.getState().user?.id;
  const isTeamLeader = audit?.teamMembers?.some((tm: any) => tm.userId === currentUserId && tm.role === 'TEAM_LEADER');
  const [creating, setCreating] = useState(false);

  // --- Find opening meeting ---
  const openingMeeting = planningMeetingStore.meetings.find((m: any) => m.auditId === auditId && m.type === 'OPENING');

  // --- Create meeting handler ---
  const handleCreateMeeting = async () => {
    if (!auditId || !accessToken) return;
    setCreating(true);
    try {
      const auditIdStr = String(auditId ?? '');
      const currentUser = useAuthStore.getState().user;
      
      // Use the new unified API
      const meetingData = {
        type: 'OPENING' as const,
        venue: 'Conference Room',
        notes: '',
        attendance: filteredAuditors.map((user: any) => ({
          userId: user.id,
          present: false
        })),
        customAgendas: PREDEFINED_AGENDAS
      };
      
      await createMeeting(auditIdStr, meetingData, accessToken);
      
      // Refetch meetings using the new API
      const meetings = await getMeetingsByType(auditIdStr, 'OPENING', accessToken);
      // Update the store with the new meeting data
      planningMeetingStore.setMeetings(meetings as any);
      toast.success('Opening meeting created');
    } catch (e: any) {
      toast.error(e?.message || 'Failed to create opening meeting');
    } finally {
      setCreating(false);
    }
  };

  // --- UI logic ---
  if (!initialLoaded || loading || !users || users.length === 0) {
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
  if (!openingMeeting) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[300px]">
        <div className="text-lg text-gray-700 mb-4">No Opening Meeting exists yet.</div>
        {isTeamLeader ? (
          <Button onClick={handleCreateMeeting} disabled={creating}>
            {creating ? 'Creating...' : 'Create Opening Meeting'}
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
            <span className="inline-block text-3xl align-middle">📝</span>
            <h1 className="text-3xl font-extrabold tracking-tight">Opening Meeting</h1>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-base font-medium">
            {program?.title && <span><b>Program:</b> {program.title}</span>}
            {audit?.type && <span><b>Audit Type:</b> {audit.type.replace(/_/g, ' ')}</span>}
            {audit?.auditNo && <span><b>Audit No:</b> {audit.auditNo}</span>}
            {audit?.teamMembers && audit.teamMembers.find((tm: any) => tm.role === 'TEAM_LEADER') && (
              <span><b>Team Leader:</b> {(() => {
                const leader = audit.teamMembers.find((tm: any) => tm.role === 'TEAM_LEADER');
                return leader ? `${leader.user.firstName} ${leader.user.lastName}` : "-";
              })()}</span>
            )}
            {/* Add meeting status indicator */}
            {openingMeeting?.status && <span><b>Status:</b> {openingMeeting.status}</span>}
          </div>
        </div>

        {/* Attendance Section */}
        <div className="bg-white rounded-2xl shadow-lg p-8 flex flex-col gap-6 border border-gray-100">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-xl font-bold text-gray-900">Attendance <span className="text-sm text-gray-400 font-normal">(Auditors Only)</span></h2>
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500">{presentCount}/{totalAuditors} Present</span>
              <div className="w-32 h-2 bg-gray-200 rounded-full overflow-hidden">
                <div className="h-2 bg-[#00A79D] rounded-full transition-all duration-300" style={{ width: `${attendanceProgress}%` }} />
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredAuditors.map((user: any) => {
              const safeId = String(user.id ?? '');
              return (
                <div key={safeId} className="flex items-center gap-4 bg-gray-50 rounded-xl p-4 shadow-sm border border-gray-100">
                  <div className="w-12 h-12 rounded-full bg-[#00A79D]/10 flex items-center justify-center text-[#00A79D] font-bold text-xl shadow">
                    {getInitials(user)}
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

        {/* Save Button (always render if openingMeeting exists) */}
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
} 