"use client";
import React, { useEffect, useState } from "react";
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
  // Attendance state: { [userId]: { present: boolean, remarks: string } }
  const [attendance, setAttendance] = useState<any>({});

  // --- Meeting state ---
  const [meetingId, setMeetingId] = useState<string | null>(null);
  const [savingAttendance, setSavingAttendance] = useState(false);
  const [savingAgenda, setSavingAgenda] = useState(false);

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

  const [agendaStatus, setAgendaStatus] = useState<boolean[]>(PREDEFINED_AGENDAS.map(() => false));

  const handleAttendanceChange = (userId: string, present: boolean) => {
    setAttendance((prev: any) => ({
      ...prev,
      [userId]: { ...prev[userId], present },
    }));
  };
  const handleRemarksChange = (userId: string, remarks: string) => {
    setAttendance((prev: any) => ({
      ...prev,
      [userId]: { ...prev[userId], remarks },
    }));
  };

  const handleAgendaToggle = (idx: number, checked: boolean) => {
    setAgendaStatus((prev) => prev.map((v, i) => (i === idx ? checked : v)));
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
        if ((!users || users.length === 0) && audit && audit.tenantId && accessToken) {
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

  // On mount, fetch or create opening meeting
  useEffect(() => {
    let cancelled = false;
    async function ensureMeeting() {
      if (!auditId || !accessToken) {
        console.log("[OpeningMeeting] Missing auditId or accessToken", { auditId, accessToken });
        return;
      }
      try {
        // Try to find existing opening meeting
        const res = await getPlanningMeetingsByAudit(auditId, accessToken);
        const opening = (res.meetings || res || []).find((m: any) => m.type === "OPENING");
        if (opening) {
          setMeetingId(opening.id);
          console.log("[OpeningMeeting] Found existing opening meeting", opening.id);
        } else {
          // Create opening meeting if not exists (minimal data, can be extended)
          const now = new Date();
          const scheduledAtLocal = now.toISOString().slice(0, 16); // 'YYYY-MM-DDTHH:mm'
          const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "Africa/Nairobi";
          const created = await createPlanningMeeting(auditId, { scheduledAtLocal, timeZone, type: "OPENING" }, accessToken);
          setMeetingId(created.meeting?.id || created.id);
          console.log("[OpeningMeeting] Created new opening meeting", created.meeting?.id || created.id);
        }
      } catch (e: any) {
        console.error("[OpeningMeeting] Failed to fetch or create opening meeting", e);
        toast.error(e?.message || "Failed to fetch or create opening meeting");
      }
    }
    ensureMeeting();
  }, [auditId, accessToken]);

  // --- Save Attendance Handler ---
  const handleSaveAttendance = async () => {
    console.log("[OpeningMeeting] Save Attendance clicked", { meetingId, accessToken, attendance });
    if (!meetingId || !accessToken) {
      console.warn("[OpeningMeeting] Cannot save attendance: missing meetingId or accessToken", { meetingId, accessToken });
      toast.error("Meeting not ready");
      return;
    }
    setSavingAttendance(true);
    try {
      await Promise.all(
        filteredAuditors.map(async (user: any) => {
          const present = !!attendance[user.id]?.present;
          console.log(`[OpeningMeeting] Saving attendance for user ${user.id}: present=${present}`);
          await addOrUpdateAttendance(meetingId, { userId: user.id, present }, accessToken);
        })
      );
      toast.success("Attendance saved successfully");
    } catch (e: any) {
      console.error("[OpeningMeeting] Error saving attendance", e);
      toast.error(e?.message || "Failed to save attendance");
    } finally {
      setSavingAttendance(false);
    }
  };

  // --- Save Agenda Handler ---
  const handleSaveAgenda = async () => {
    console.log("[OpeningMeeting] Save Agenda clicked", { meetingId, accessToken, agendaStatus });
    if (!meetingId || !accessToken) {
      console.warn("[OpeningMeeting] Cannot save agenda: missing meetingId or accessToken", { meetingId, accessToken });
      toast.error("Meeting not ready");
      return;
    }
    setSavingAgenda(true);
    try {
      await Promise.all(
        PREDEFINED_AGENDAS.map(async (agenda, idx) => {
          if (agendaStatus[idx]) {
            console.log(`[OpeningMeeting] Saving agenda item: ${agenda} (order ${idx + 1})`);
            await addAgendaItem(meetingId, { agendaText: agenda, order: idx + 1 }, accessToken);
          }
        })
      );
      toast.success("Agenda saved successfully");
    } catch (e: any) {
      console.error("[OpeningMeeting] Error saving agenda", e);
      toast.error(e?.message || "Failed to save agenda");
    } finally {
      setSavingAgenda(false);
    }
  };

  if (loading || !users || users.length === 0) {
    return <div className="flex items-center justify-center h-64">Loading audit, program, and users...</div>;
  }
  if (error) {
    return <div className="flex items-center justify-center h-64 text-red-500">{error}</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4 sm:px-8">
      <div className="max-w-3xl mx-auto flex flex-col gap-8">
        <div className="flex flex-col gap-2 items-center text-center">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 flex items-center gap-2">
            Opening Meeting
          </h1>
          <span className="text-md text-gray-600 font-medium">
            {program?.title && <><b>Program:</b> {program.title}<br /></>}
            {audit?.type && <><b>Audit Type:</b> {audit.type.replace(/_/g, ' ')}<br /></>}
            Program ID: {programId} <br />
            Audit ID: {auditId}
          </span>
        </div>
        {/* Attendance Section */}
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <h2 className="text-lg font-semibold mb-4">Attendance (Auditors Only)</h2>
          <div className="overflow-x-auto">
            <table className="min-w-full border rounded-lg text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="p-3 border-b text-left font-semibold">Name</th>
                  <th className="p-3 border-b text-left font-semibold">Department</th>
                  <th className="p-3 border-b text-center font-semibold">Present</th>
                </tr>
              </thead>
              <tbody>
                {filteredAuditors.map((user: any) => (
                  <tr key={user.id} className="hover:bg-gray-50">
                    <td className="p-3 border-b font-medium text-gray-900">{user.firstName} {user.lastName}</td>
                    <td className="p-3 border-b text-gray-700">{user.department?.name || "No Department"}</td>
                    <td className="p-3 border-b text-center">
                      <Switch
                        checked={attendance[user.id]?.present || false}
                        onCheckedChange={(checked) => handleAttendanceChange(user.id, !!checked)}
                        className="mx-auto"
                        aria-label={`Mark ${user.firstName} ${user.lastName} as present`}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex justify-end mt-6">
            <Button className="bg-indigo-600 text-white px-6 py-2 font-semibold rounded-lg shadow hover:bg-indigo-700 transition" onClick={handleSaveAttendance} disabled={savingAttendance}>
              {savingAttendance ? "Saving..." : "Save Attendance"}
            </Button>
          </div>
        </div>
        {/* Agenda Section */}
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <h2 className="text-lg font-semibold mb-4">Meeting Agenda / Minutes</h2>
          <table className="min-w-full text-sm">
            <thead>
              <tr>
                <th className="p-3 text-left font-semibold">Discussed</th>
                <th className="p-3 text-left font-semibold">Agenda Item</th>
              </tr>
            </thead>
            <tbody>
              {PREDEFINED_AGENDAS.map((agenda, idx) => (
                <tr key={idx} className="hover:bg-gray-50">
                  <td className="p-3">
                    <Switch
                      checked={agendaStatus[idx]}
                      onCheckedChange={(checked) => handleAgendaToggle(idx, !!checked)}
                      aria-label={`Mark agenda ${idx + 1} as discussed`}
                    />
                  </td>
                  <td className="p-3 text-gray-800">{idx + 1}.) {agenda}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex justify-end mt-6">
            <Button className="bg-indigo-600 text-white px-6 py-2 font-semibold rounded-lg shadow hover:bg-indigo-700 transition" onClick={handleSaveAgenda} disabled={savingAgenda}>
              {savingAgenda ? "Saving..." : "Save Agendas"}
            </Button>
          </div>
        </div>
        <div className="mt-8">
          <div className="font-semibold text-gray-700 mb-2">Agenda (coming soon)</div>
        </div>
      </div>
    </div>
  );
} 