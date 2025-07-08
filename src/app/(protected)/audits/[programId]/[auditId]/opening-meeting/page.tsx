"use client";
import React, { useEffect, useState, Fragment } from "react";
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
import { addOrUpdateAttendance, addAgendaItem, getPlanningMeetingsByAudit, createPlanningMeeting } from "@/api/auditService";
import { toast } from "sonner";
import { planningMeetingService } from '@/api/planningMeetingService';
import { usePlanningMeetingStore } from '@/store/planningMeetingStore';

export default function OpeningMeetingPage() {
  const params = useParams();
  const programId = Array.isArray(params.programId) ? params.programId[0] : params.programId;
  const auditId = Array.isArray(params.auditId) ? params.auditId[0] : params.auditId;
  const { accessToken } = useAuthStore();

  // Zustand selectors
  const audit = useAuditStore((s) => s.audit);
  const program = useAuditStore((s) => s.program);
  const setAudit = useAuditStore((s) => s.setAudit);
  const setProgram = useAuditStore((s) => s.setProgram);
  const users = useInstitutionBaseStore((s) => s.users);
  const setUsers = useInstitutionBaseStore((s: any) => s.setUsers);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Local state for pending changes (optional, for editing before save)
  const [pendingAttendance, setPendingAttendance] = useState<Record<string, boolean>>({});
  const [pendingAgenda, setPendingAgenda] = useState<Record<number, boolean>>({});

  // --- Meeting state ---
  const [meetingId, setMeetingId] = useState<string>('');
  const [savingAttendance, setSavingAttendance] = useState(false);
  const [savingAgenda, setSavingAgenda] = useState(false);
  const planningMeetingStore = usePlanningMeetingStore();
  const [initialLoaded, setInitialLoaded] = useState(false);
  const [agendas, setAgendas] = useState<any[]>([]);
  const [attendances, setAttendances] = useState<any[]>([]);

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

  const handleAttendanceChange = (userId: string, present: boolean) => {
    setPendingAttendance((prev) => ({ ...prev, [userId]: present }));
  };

  const handleAgendaToggle = (idx: number, checked: boolean) => {
    setPendingAgenda((prev) => ({ ...prev, [idx]: checked }));
  };

  useEffect(() => {
    let cancelled = false;
    async function fetchData() {
      setLoading(true);
      setError(null);
      try {
        if ((!audit || audit.id !== auditId) && auditId) {
          const res = await auditProgramService.getAuditById(auditId);
          if (!cancelled) setAudit(res.audit);
        }
        if ((!program || program.id !== programId) && programId && accessToken) {
          // Try Zustand first, fallback to API
          const res = await getAuditProgramById(programId, accessToken);
          if (!cancelled) setProgram(res.auditProgram || res.program);
        }
        // Fetch users for tenant if not already in store
        if ((!users || users.length === 0) && audit?.tenantId && accessToken) {
          const fetched = await fetchUsers(audit.tenantId, accessToken);
          if (!cancelled) setUsers(fetched.users || fetched);
        }
      } catch (e: any) {
        if (!cancelled) setError(e?.message || "Failed to load audit, program, or users");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchData();
    return () => { cancelled = true; };
  }, [auditId, programId, accessToken, audit, program, setAudit, setProgram, users, setUsers]);

  // Filter users to only auditors
  const filteredAuditors = (users || []).filter(
    (user: any) =>
      Array.isArray(user.roles) &&
      user.roles.some((role: any) => role.name === "AUDITOR")
  );

  // On mount, try to get opening meeting from store, else fetch and update store
  useEffect(() => {
    if (!auditId || !accessToken) return;
    let cancelled = false;
    async function loadMeeting() {
      // Try to get from store
      const meetings = planningMeetingStore.meetings;
      let opening = meetings.find((m: any) => m.auditId === auditId && m.type === 'OPENING');
      if (opening) {
        setMeetingId(opening.id || '');
        setAgendas(opening.agendas || []);
        setAttendances(opening.attendances || []);
        setInitialLoaded(true);
      } else {
        // Fetch from backend and update store
        try {
          const res = await getPlanningMeetingsByAudit(auditId, accessToken);
          const fetchedMeetings = res.meetings || res || [];
          planningMeetingStore.setMeetings(fetchedMeetings);
          opening = fetchedMeetings.find((m: any) => m.type === 'OPENING');
          if (opening) {
            setMeetingId(opening.id || '');
            setAgendas(opening.agendas || []);
            setAttendances(opening.attendances || []);
          }
          setInitialLoaded(true);
        } catch (e: any) {
          toast.error(e?.message || 'Failed to fetch opening meeting');
        }
      }
    }
    loadMeeting();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auditId, accessToken]);

  // When store updates, update local agendas/attendances if meetingId is set
  useEffect(() => {
    if (!meetingId) return;
    const meeting = planningMeetingStore.getMeetingById(meetingId);
    if (meeting) {
      setAgendas(meeting.agendas || []);
      setAttendances(meeting.attendances || []);
    }
  }, [planningMeetingStore.meetings, meetingId]);

  // --- Save Attendance & Agenda Handler (BATCH) ---
  const handleSaveBatch = async () => {
    if (!meetingId || !accessToken) {
      toast.error('Meeting not ready');
      return;
    }
    setSavingAttendance(true);
    setSavingAgenda(true);
    try {
      // Build attendanceUpdates: { [userId]: { userId, present } }
      const attendanceUpdates = filteredAuditors.reduce((acc: any, user: any) => {
        const safeId = String(user.id ?? '');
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
        meetingId,
        attendanceUpdates,
        agendaUpdates: { add: agendaAdds },
      };
      await planningMeetingService.batchUpdateMeeting(batchPayload);
      toast.success('Attendance and agenda saved successfully');
    } catch (e: any) {
      console.error('[OpeningMeeting] Error batch saving', e);
      toast.error(e?.message || 'Failed to save attendance/agenda');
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
      const now = new Date();
      const scheduledAtLocal = now.toISOString().slice(0, 16);
      const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const auditIdStr = String(auditId ?? '');
      await createPlanningMeeting(auditIdStr, { scheduledAtLocal, timeZone, type: 'OPENING' }, accessToken);
      // Refetch meetings
      const res = await getPlanningMeetingsByAudit(auditIdStr, accessToken);
      planningMeetingStore.setMeetings(res.meetings || res || []);
      toast.success('Opening meeting created');
    } catch (e: any) {
      toast.error(e?.message || 'Failed to create opening meeting');
    } finally {
      setCreating(false);
    }
  };

  // --- UI logic ---
  if (!initialLoaded || loading || !users || users.length === 0) {
    return <div className="flex items-center justify-center h-64">Loading audit, program, and users...</div>;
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
    <div className="min-h-screen bg-gray-50 py-10 px-2 sm:px-8">
      <div className="max-w-4xl mx-auto flex flex-col gap-8">
        {/* Header */}
        <div className="flex flex-col gap-2 items-center text-center mb-2">
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight flex items-center gap-2">
            <span className="inline-block align-middle">📝</span> Opening Meeting
          </h1>
          <div className="text-md text-gray-600 font-medium flex flex-col gap-1">
            {program?.title && <span><b>Program:</b> {program.title}</span>}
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
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-8 flex flex-col gap-4">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-xl font-semibold">Attendance <span className="text-sm text-gray-400">(Auditors Only)</span></h2>
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500">{presentCount}/{totalAuditors} Present</span>
              <div className="w-32 h-2 bg-gray-200 rounded-full overflow-hidden">
                <div className="h-2 bg-green-500 rounded-full" style={{ width: `${attendanceProgress}%` }} />
              </div>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full border rounded-lg text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="p-3 border-b text-left font-semibold">Auditor</th>
                  <th className="p-3 border-b text-left font-semibold">Department</th>
                  <th className="p-3 border-b text-center font-semibold">Present</th>
                </tr>
              </thead>
              <tbody>
                {filteredAuditors.map((user: any) => {
                  const safeId = String(user.id ?? '');
                  return (
                    <tr key={safeId} className="hover:bg-gray-50 transition">
                      <td className="p-3 border-b font-medium text-gray-900 flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold text-lg shadow-sm">
                          {getInitials(user)}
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
          </div>
        </div>

        {/* Agenda Section */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-8 flex flex-col gap-4">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-xl font-semibold">Meeting Agenda</h2>
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500">{agendaDiscussed}/{PREDEFINED_AGENDAS.length} Discussed</span>
              <div className="w-32 h-2 bg-gray-200 rounded-full overflow-hidden">
                <div className="h-2 bg-blue-500 rounded-full" style={{ width: `${agendaProgress}%` }} />
              </div>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr>
                  <th className="p-3 text-left font-semibold">Discussed</th>
                  <th className="p-3 text-left font-semibold">Agenda Item</th>
                </tr>
              </thead>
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
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end sticky bottom-0 bg-gray-50 py-4 z-10">
          <Button
            className="bg-indigo-600 text-white px-8 py-3 font-semibold rounded-xl shadow-lg hover:bg-indigo-700 transition text-lg"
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