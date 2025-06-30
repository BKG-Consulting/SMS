"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter, useParams } from "next/navigation";
import { useAuditPlanningMeeting } from "@/hooks/useAuditPlanningMeeting";
import { useAuthStore } from "@/store/authStore";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Loader2, Plus, Trash2, CheckCircle } from "lucide-react";
import { auditProgramService } from "@/api/auditProgramService";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

export default function PlanningMeetingPage() {
  const router = useRouter();
  const params = useParams();
  const { user, accessToken } = useAuthStore();
  const auditIdRaw = params?.auditId;
  const programIdRaw = params?.programId;
  const auditId: string = typeof auditIdRaw === 'string' ? auditIdRaw : Array.isArray(auditIdRaw) ? auditIdRaw[0] : '';
  const programId: string = typeof programIdRaw === 'string' ? programIdRaw : Array.isArray(programIdRaw) ? programIdRaw[0] : '';
  const [program, setProgram] = useState<any>(null);
  const [audit, setAudit] = useState<any>(null);
  const [agendaInput, setAgendaInput] = useState("");
  const [agendaOrder, setAgendaOrder] = useState(1);
  const [localNotes, setLocalNotes] = useState("");
  const [creatingMeeting, setCreatingMeeting] = useState(false);
  const [localAttendance, setLocalAttendance] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);
  const [closing, setClosing] = useState(false);
  const [isClosed, setIsClosed] = useState(false);
  const [activeTab, setActiveTab] = useState<string>("minutes");

  const {
    meetings,
    meeting,
    attendances,
    agendas,
    loading,
    error,
    fetchMeetings,
    fetchMeeting,
    createMeeting,
    updateMeeting,
    addOrUpdateAttendance,
    addAgendaItem,
    deleteAgendaItem,
    fetchAttendances,
    fetchAgendas,
  } = useAuditPlanningMeeting(accessToken ?? '');

  // Fetch program and audit context
  useEffect(() => {
    if (!programId || !auditId) return;
    auditProgramService.getAuditProgramById(programId).then(res => setProgram(res.auditProgram));
    auditProgramService.getAuditById(auditId).then(res => setAudit(res.audit));
    if (accessToken) {
      fetchMeetings(auditId);
    }
  }, [programId, auditId, fetchMeetings, accessToken]);

  // Fetch latest meeting if exists
  useEffect(() => {
    if (meetings.length > 0 && typeof meetings[0].id === 'string') {
      fetchMeeting(meetings[0].id);
    }
  }, [meetings, fetchMeeting]);

  // Sync local state with fetched meeting/attendance
  useEffect(() => {
    if (meeting) setLocalNotes(meeting.notes || "");
  }, [meeting]);
  useEffect(() => {
    if (attendances.length > 0) {
      const map: Record<string, boolean> = {};
      attendances.forEach(a => { map[a.userId] = a.present; });
      setLocalAttendance(map);
    }
  }, [attendances]);

  // Only team leader can edit
  const isTeamLeader = useMemo(() => {
    if (!audit || !user) return false;
    const leader = audit.teamMembers?.find((m: any) => m.role === "TEAM_LEADER");
    return leader && leader.user.id === user.id;
  }, [audit, user]);

  // Debug: log user id and team leader from audit
  console.log("user.id", user?.id, "teamLeader", audit?.teamMembers?.find((m: any) => m.role === "TEAM_LEADER"));

  // Create meeting if none exists
  const handleCreateMeeting = async () => {
    setCreatingMeeting(true);
    try {
      await createMeeting(auditId, { notes: localNotes });
      toast.success("Planning meeting created");
    } catch (e: any) {
      toast.error(e.message || "Failed to create meeting");
    } finally {
      setCreatingMeeting(false);
    }
  };

  // Save handler for attendance and notes
  const handleSave = async () => {
    if (!meeting || typeof meeting.id !== 'string') return;
    setSaving(true);
    try {
      // Save attendance
      await Promise.all(
        audit.teamMembers.map((member: any) => {
          const present = !!localAttendance[member.user.id];
          return addOrUpdateAttendance(meeting.id as string, { userId: member.user.id, present });
        })
      );
      // Save notes
      await updateMeeting(meeting.id as string, { notes: localNotes });
      toast.success("Meeting details saved");
    } catch (e: any) {
      toast.error(e.message || "Failed to save meeting details");
    } finally {
      setSaving(false);
    }
  };

  // Close meeting handler (future: can set a closed flag or redirect)
  const handleCloseMeeting = async () => {
    setClosing(true);
    try {
      // For now, just show a toast and switch to closed state
      toast.success("Meeting closed");
      setIsClosed(true);
      // router.push(`/audits/${programId}/${auditId}`); // Optionally redirect
    } finally {
      setClosing(false);
    }
  };

  // Reopen meeting (for demo/testing)
  const handleReopenMeeting = () => {
    setIsClosed(false);
    toast.info("Meeting reopened for editing");
  };

  // Add agenda item
  const handleAddAgenda = async () => {
    if (!agendaInput.trim() || !meeting || typeof meeting.id !== 'string') return;
    try {
      await addAgendaItem(meeting.id, { agendaText: agendaInput, order: agendaOrder });
      setAgendaInput("");
      setAgendaOrder(agendaOrder + 1);
      toast.success("Agenda item added");
    } catch (e: any) {
      toast.error(e.message || "Failed to add agenda");
    }
  };

  // Delete agenda item
  const handleDeleteAgenda = async (agendaId: string) => {
    try {
      await deleteAgendaItem(agendaId, meeting.id);
      toast.success("Agenda item deleted");
    } catch (e: any) {
      toast.error(e.message || "Failed to delete agenda");
    }
  };

  // Sticky header with audit info (only render if program and audit are loaded)
  const AuditHeader = program && audit ? (
    <div className="sticky top-0 z-10 bg-white/80 backdrop-blur border-b border-gray-200 mb-6 py-4 px-4 rounded-b-lg shadow-sm">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
        <div>
          <div className="text-lg font-bold text-gray-900">{program.title}</div>
          <div className="text-gray-700 text-sm">Audit #{String(audit.auditNo || '')} - {audit.type.replace(/_/g, ' ')}</div>
          <div className="text-gray-500 text-xs">Team Leader: {audit.teamMembers?.find((m: any) => m.role === "TEAM_LEADER")?.user?.firstName} {audit.teamMembers?.find((m: any) => m.role === "TEAM_LEADER")?.user?.lastName}</div>
        </div>
        <div className="flex gap-4 text-xs text-gray-500">
          <div>Meeting Date: {meeting?.scheduledAt ? new Date(meeting.scheduledAt).toLocaleDateString() : 'N/A'}</div>
          <div>Last updated: {meeting?.updatedAt ? new Date(meeting.updatedAt).toLocaleDateString() : 'N/A'}</div>
        </div>
      </div>
    </div>
  ) : null;

  if (loading || !program || !audit) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-gray-500" />
        <span className="ml-4 text-lg text-gray-600">Loading...</span>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 max-w-4xl">
      {AuditHeader}
      <Tabs value={activeTab} onValueChange={v => setActiveTab((v ?? "minutes") as string)} className="w-full">
        <TabsList className="grid w-full grid-cols-5 mb-6">
          <TabsTrigger value="minutes">Minutes</TabsTrigger>
          <TabsTrigger value="checklist">Checklist</TabsTrigger>
          <TabsTrigger value="attachments">Attachments</TabsTrigger>
          <TabsTrigger value="team">Team</TabsTrigger>
          <TabsTrigger value="log">Log</TabsTrigger>
        </TabsList>
        {/* Minutes Tab */}
        <TabsContent value="minutes" className="space-y-8">
          {/* Place the existing minutes/meeting UI here (isClosed logic, etc.) */}
          {isClosed ? (
            // Read-only minutes view
            <div className="container mx-auto py-8 max-w-3xl space-y-8">
              <Card>
                <CardHeader>
                  <CardTitle>Audit Planning Meeting Minutes</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="mb-2 text-gray-700 font-medium">Program: {program.title}</div>
                  <div className="mb-2 text-gray-700 font-medium">Audit: #{String(audit.auditNo || '')} - {audit.type.replace(/_/g, ' ')}</div>
                  <div className="mb-2 text-gray-700">Team Leader: {audit.teamMembers?.find((m: any) => m.role === "TEAM_LEADER")?.user?.firstName} {audit.teamMembers?.find((m: any) => m.role === "TEAM_LEADER")?.user?.lastName}</div>
                  <div className="mb-2 text-gray-500 text-sm">Meeting Date: {meeting?.scheduledAt ? new Date(meeting.scheduledAt).toLocaleString() : 'N/A'}</div>
                  <div className="mb-2 text-gray-500 text-sm">Last updated: {meeting?.updatedAt ? new Date(meeting.updatedAt).toLocaleString() : 'N/A'}</div>
                </CardContent>
              </Card>

              {/* Attendance Summary */}
              <Card>
                <CardHeader>
                  <CardTitle>Attendance</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {audit.teamMembers?.map((member: any) => {
                      const present = attendances.find((a: any) => a.userId === member.user.id)?.present;
                      return (
                        <li key={member.user.id} className="flex items-center gap-3">
                          <span className={`h-3 w-3 rounded-full ${present ? 'bg-green-500' : 'bg-red-400'}`}></span>
                          <span>{member.user.firstName} {member.user.lastName} ({member.role.replace('_', ' ')})</span>
                          <span className={`ml-auto text-xs font-semibold ${present ? 'text-green-600' : 'text-red-500'}`}>{present ? 'Present' : 'Absent'}</span>
                        </li>
                      );
                    })}
                  </ul>
                </CardContent>
              </Card>

              {/* Agenda Summary */}
              <Card>
                <CardHeader>
                  <CardTitle>Meeting Agenda</CardTitle>
                </CardHeader>
                <CardContent>
                  <ol className="list-decimal pl-6 space-y-1">
                    {agendas.map((agenda: any) => (
                      <li key={agenda.id}>{agenda.agendaText}</li>
                    ))}
                  </ol>
                </CardContent>
              </Card>

              {/* Final Notes & Summary */}
              <Card>
                <CardHeader>
                  <CardTitle>Final Notes & Summary</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="whitespace-pre-line text-gray-800 bg-gray-50 rounded p-4 border">
                    {meeting?.notes || 'No notes recorded.'}
                  </div>
                  <Button onClick={handleReopenMeeting} className="mt-6">Reopen Meeting</Button>
                </CardContent>
              </Card>
            </div>
          ) : (
            // Editable meeting UI
            <div className="space-y-6">
              {/* Attendance Section */}
              <Card>
                <CardHeader>
                  <CardTitle>Attendance</CardTitle>
                </CardHeader>
                <CardContent>
                  {audit.teamMembers?.map((member: any) => (
                    <div key={member.user.id} className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={!!localAttendance[member.user.id]}
                        disabled={!isTeamLeader}
                        onChange={e => setLocalAttendance(prev => ({ ...prev, [member.user.id]: e.target.checked }))}
                        className="h-4 w-4"
                      />
                      <span>{member.user.firstName} {member.user.lastName} ({member.role.replace('_', ' ')})</span>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Agenda Section */}
              <Card>
                <CardHeader>
                  <CardTitle>Meeting Agenda</CardTitle>
                </CardHeader>
                <CardContent>
                  <ol className="list-decimal pl-6 space-y-1">
                    {agendas.map((agenda: any) => (
                      <li key={agenda.id} className="flex items-center gap-2">
                        <span className="flex-1">{agenda.order}. {agenda.agendaText}</span>
                        {isTeamLeader && (
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => handleDeleteAgenda(agenda.id)}
                            disabled={!agenda.id || !meeting?.id}
                          >
                            <Trash2 className="h-4 w-4 text-red-500" />
                          </Button>
                        )}
                      </li>
                    ))}
                  </ol>
                  {isTeamLeader && (
                    <div className="flex gap-2 items-center mt-2">
                      <Input
                        value={agendaInput}
                        onChange={e => setAgendaInput(e.target.value)}
                        placeholder="Add agenda item..."
                        className="flex-1"
                      />
                      <Button onClick={handleAddAgenda} disabled={!agendaInput.trim()}>
                        <Plus className="h-4 w-4 mr-1" /> Add
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Notes Section */}
              <Card>
                <CardHeader>
                  <CardTitle>Meeting Notes</CardTitle>
                </CardHeader>
                <CardContent>
                  <Textarea
                    value={localNotes}
                    onChange={e => setLocalNotes(e.target.value)}
                    placeholder="Meeting notes or summary"
                    disabled={!isTeamLeader}
                    className="mb-2"
                  />
                  {isTeamLeader && (
                    <div className="flex gap-2">
                      <Button onClick={handleSave} disabled={saving}>Save</Button>
                      <Button onClick={handleCloseMeeting} disabled={closing} variant="outline">Close Meeting</Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>
        {/* Checklist Tab */}
        <TabsContent value="checklist">
          <Card>
            <CardHeader>
              <CardTitle>Audit Checklist</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-gray-500">Checklist management coming soon. Auditors will be able to track criteria, findings, evidence, and status here.</div>
            </CardContent>
          </Card>
        </TabsContent>
        {/* Attachments Tab */}
        <TabsContent value="attachments">
          <Card>
            <CardHeader>
              <CardTitle>Attachments & Evidence</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-gray-500">Upload and manage audit evidence and files here. (Coming soon)</div>
            </CardContent>
          </Card>
        </TabsContent>
        {/* Team Tab */}
        <TabsContent value="team">
          <Card>
            <CardHeader>
              <CardTitle>Audit Team</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-gray-500">Team member list, roles, and quick communication tools will be available here. (Coming soon)</div>
            </CardContent>
          </Card>
        </TabsContent>
        {/* Log Tab */}
        <TabsContent value="log">
          <Card>
            <CardHeader>
              <CardTitle>Activity Log</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-gray-500">A full audit trail and activity feed will be shown here. (Coming soon)</div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
} 