"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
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
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useMeetingsStore } from "@/store/meetingsStore";
import { useAuditStore } from "@/store/auditStore";
import ChecklistTab from "./_components/ChecklistTab";

// Try to import Switch, fallback to checkbox if not available
let SwitchComponent: any = undefined;
try {
  // @ts-ignore
  SwitchComponent = require("@/components/ui/switch").Switch;
} catch (e) {
  SwitchComponent = undefined;
}

export default function PlanningMeetingPage() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const { user, accessToken } = useAuthStore();
  const auditIdRaw = params?.auditId;
  const programIdRaw = params?.programId;
  const auditId: string = typeof auditIdRaw === 'string' ? auditIdRaw : Array.isArray(auditIdRaw) ? auditIdRaw[0] : '';
  const programId: string = typeof programIdRaw === 'string' ? programIdRaw : Array.isArray(programIdRaw) ? programIdRaw[0] : '';
  const [agendaInput, setAgendaInput] = useState("");
  const [agendaOrder, setAgendaOrder] = useState(1);
  const [localNotes, setLocalNotes] = useState("");
  const [creatingMeeting, setCreatingMeeting] = useState(false);
  const [localAttendance, setLocalAttendance] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);
  const [closing, setClosing] = useState(false);
  const [isClosed, setIsClosed] = useState(false);
  const [activeTab, setActiveTab] = useState<string>(searchParams.get("tab") || "minutes");
  const [localAgendas, setLocalAgendas] = useState<any[]>([]);
  const [localMeetingId, setLocalMeetingId] = useState<string | null>(null);

  // Zustand meetings store
  const meetingsStore = useMeetingsStore();
  const meetings = meetingsStore.meetings;
  const meetingsLoading = meetingsStore.loading;
  const meetingsError = meetingsStore.error;

  // Zustand audit store
  const {
    currentAudit: audit,
    currentProgram: program,
    setCurrentAudit: setAudit,
    setCurrentProgram: setProgram,
  } = useAuditStore();

  const {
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

  // Determine if a meetingId is present in the query params
  const meetingId = searchParams.get('meetingId');

  // If meetingId is present, load and edit as before
  // If not, use local state only and only create meeting on save/close

  // Remove all useEffect logic that pre-fetches or pre-creates meetings for the audit
  // Only fetch audit and program context
  useEffect(() => {
    if (!programId || !auditId) return;
    if (!program || program.id !== programId) {
      auditProgramService.getAuditProgramById(programId).then(res => setProgram(res.auditProgram));
    }
    if (!audit || audit.id !== auditId) {
      auditProgramService.getAuditById(auditId).then(res => setAudit(res.audit));
    }
  }, [programId, auditId, program, audit, setProgram, setAudit]);

  // If meetingId is present, fetch meeting as before
  useEffect(() => {
    if (meetingId && accessToken) {
      fetchMeeting(meetingId);
    }
  }, [meetingId, fetchMeeting, accessToken]);

  // Sync local state with fetched meeting/attendance if meetingId is present
  useEffect(() => {
    if (meetingId && meeting) setLocalNotes(meeting.notes || "");
  }, [meetingId, meeting]);
  useEffect(() => {
    if (meetingId && attendances.length > 0) {
      const map: Record<string, boolean> = {};
      attendances.forEach(a => { map[a.userId] = a.present; });
      setLocalAttendance(map);
    }
  }, [meetingId, attendances]);
  useEffect(() => {
    if (meetingId) setLocalAgendas(agendas.map((a: any) => ({ ...a })));
  }, [meetingId, agendas]);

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
      // Use current date/time as scheduledAtLocal and browser timeZone as fallback
      const scheduledAtLocal = new Date().toISOString().slice(0, 16); // 'YYYY-MM-DDTHH:mm'
      const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Nairobi';
      await createMeeting(auditId, { scheduledAtLocal, timeZone, notes: localNotes });
      toast.success("Planning meeting created");
    } catch (e: any) {
      toast.error(e.message || "Failed to create meeting");
    } finally {
      setCreatingMeeting(false);
    }
  };

  // Attendance summary
  const presentCount = Object.values(localAttendance).filter(Boolean).length;
  const totalCount = audit?.teamMembers?.length || 0;

  // Add agenda locally
  const handleAddAgendaLocal = () => {
    if (!agendaInput.trim()) return;
    setLocalAgendas(prev => [
      ...prev,
      { id: `local-${Date.now()}`, agendaText: agendaInput, order: prev.length + 1, isLocal: true }
    ]);
    setAgendaInput("");
    setAgendaOrder(agendaOrder + 1);
  };

  // Edit agenda locally
  const handleEditAgendaLocal = (id: string, newText: string) => {
    setLocalAgendas(prev => prev.map(a => a.id === id ? { ...a, agendaText: newText } : a));
  };

  // Delete agenda locally
  const handleDeleteAgendaLocal = (id: string) => {
    setLocalAgendas(prev => prev.filter(a => a.id !== id));
  };

  // Save handler for all meeting data
  const handleSaveAll = async () => {
    setSaving(true);
    try {
      if (!meetingId) {
        // Create meeting on backend with allowed properties only
        const scheduledAtLocal = new Date().toISOString().slice(0, 16);
        const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Nairobi';
        const createdMeeting = await createMeeting(auditId, {
          scheduledAtLocal,
          timeZone,
          notes: localNotes
        });
        // After creation, add agendas and attendance
        await Promise.all(localAgendas.map((a: any, idx: number) =>
          addAgendaItem(createdMeeting.id, { agendaText: a.agendaText, order: idx + 1 })
        ));
        await Promise.all(Object.entries(localAttendance).map(([userId, present]) =>
          addOrUpdateAttendance(createdMeeting.id, { userId, present })
        ));
        toast.success('Meeting created successfully!');
        // Redirect to same page with meetingId in URL
        router.replace(`/audits/${programId}/${auditId}/planning-meeting?meetingId=${createdMeeting.id}`);
        return;
      }
      // If meetingId exists, update as before
      // Save attendance
      await Promise.all(
        audit?.teamMembers?.map((member: any) => {
          const present = !!localAttendance[member.user.id];
          return addOrUpdateAttendance(meeting.id as string, { userId: member.user.id, present });
        }) || []
      );
      // Save notes
      await updateMeeting(meeting.id as string, { notes: localNotes });
      // Save agendas (add new, update existing, delete removed)
      const backendAgendaIds = agendas.map((a: any) => a.id);
      const localAgendaIds = localAgendas.map((a: any) => a.id);
      // Add or update agendas
      await Promise.all(
        localAgendas.map(async (agenda: any, idx: number) => {
          if (agenda.isLocal) {
            await addAgendaItem(meeting.id, { agendaText: agenda.agendaText, order: agenda.order || idx + 1 });
          } else {
            // Optionally update existing agenda if text/order changed
          }
        })
      );
      // Delete agendas removed locally
      await Promise.all(
        backendAgendaIds.filter((id: string) => !localAgendaIds.includes(id)).map(
          (id: string) => deleteAgendaItem(id, meeting.id)
        )
      );
      toast.success('Meeting details saved');
    } catch (e: any) {
      toast.error(e.message || 'Failed to save meeting details');
    } finally {
      setSaving(false);
    }
  };

  const BACKEND_BASE_URL = 'https://dualdauth.onrender.com'; // Production backend URL
  // Close meeting handler (now with backend call and redirect)
  const handleCloseMeeting = async () => {
    setClosing(true);
    try {
      if (!meeting || typeof meeting.id !== 'string') throw new Error('No meeting to close');
      // Call backend to mark meeting as COMPLETED
      await fetch(`${BACKEND_BASE_URL}/api/audits/planning-meetings/${meeting.id}/complete`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      });
      toast.success("Meeting closed");
      setIsClosed(true);
      // Route to auditors dashboard after short delay
      setTimeout(() => router.push('/auditors'), 1000);
    } catch (e: any) {
      toast.error(e.message || "Failed to close meeting");
    } finally {
      setClosing(false);
    }
  };

  // Reopen meeting (for demo/testing)
  const handleReopenMeeting = () => {
    setIsClosed(false);
    toast.info("Meeting reopened for editing");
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

  // Keep activeTab in sync with query string
  useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam && tabParam !== activeTab) {
      setActiveTab(tabParam);
    }
  }, [searchParams, activeTab]);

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
          {/* Modern Attendance Section */}
          <Card>
            <CardHeader>
              <CardTitle>Attendance <span className="ml-2 text-xs text-gray-500">({presentCount}/{totalCount} Present)</span></CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {audit.teamMembers?.map((member: any) => (
                  <div key={member.user.id} className="flex items-center gap-4 p-3 rounded-lg border bg-gray-50">
                    <Avatar>
                      <AvatarFallback>{member.user.firstName[0]}{member.user.lastName[0]}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <div className="font-medium">{member.user.firstName} {member.user.lastName}</div>
                      <div className="text-xs text-gray-500">{member.role.replace('_', ' ')}</div>
                    </div>
                    {/* Attendance toggle: use Switch if available, else fallback to checkbox */}
                    {SwitchComponent ? (
                      <SwitchComponent
                        checked={!!localAttendance[member.user.id]}
                        disabled={!isTeamLeader}
                        onCheckedChange={async (checked: boolean) => {
                          setLocalAttendance(prev => ({ ...prev, [member.user.id]: checked })); // Optimistic UI
                          if (isTeamLeader && meeting && typeof meeting.id === 'string') {
                            try {
                              await addOrUpdateAttendance(meeting.id, { userId: member.user.id, present: checked });
                            } catch (e: any) {
                              toast.error(e.message || 'Failed to update attendance');
                              // Optionally revert local state if needed
                            }
                          }
                        }}
                      />
                    ) : (
                      <input
                        type="checkbox"
                        checked={!!localAttendance[member.user.id]}
                        disabled={!isTeamLeader}
                        onChange={e => setLocalAttendance(prev => ({ ...prev, [member.user.id]: e.target.checked }))}
                        className="h-4 w-4"
                      />
                    )}
                  </div>
                ))}
              </div>
              {isTeamLeader && (
                <div className="flex gap-2 mt-4">
                  <Button size="sm" variant="outline" onClick={() => setLocalAttendance(audit?.teamMembers?.reduce((acc: any, m: any) => ({ ...acc, [m.user.id]: true }), {}) || {})}>Mark All Present</Button>
                  <Button size="sm" variant="outline" onClick={() => setLocalAttendance(audit?.teamMembers?.reduce((acc: any, m: any) => ({ ...acc, [m.user.id]: false }), {}) || {})}>Mark All Absent</Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Modern Agenda Section */}
          <Card>
            <CardHeader>
              <CardTitle>Meeting Agenda</CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="list-decimal pl-6 space-y-1">
                {localAgendas.map((agenda: any, idx: number) => (
                  <li key={agenda.id} className="flex items-center gap-2">
                    <span className="flex-1">{idx + 1}. {agenda.agendaText}</span>
                    {isTeamLeader && (
                      <>
                        <Button size="icon" variant="ghost" onClick={() => handleDeleteAgendaLocal(agenda.id)} disabled={!agenda.id}>
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </>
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
                  <Button onClick={handleAddAgendaLocal} disabled={!agendaInput.trim()}>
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
                maxLength={1000}
              />
              <div className="text-xs text-gray-400 mb-2">{localNotes.length}/1000 characters</div>
              {isTeamLeader && (
                <div className="flex gap-2">
                  <Button onClick={handleSaveAll} disabled={saving}>Save All</Button>
                  <Button onClick={handleCloseMeeting} disabled={closing} variant="outline">Close Meeting</Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        {/* Checklist Tab */}
        <TabsContent value="checklist">
          <ChecklistTab meeting={meeting} audit={meeting?.audit} />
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