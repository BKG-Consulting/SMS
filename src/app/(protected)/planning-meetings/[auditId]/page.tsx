"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Loader2, Plus, Trash2, Calendar, Edit3 } from "lucide-react";
import { auditProgramService } from "@/api/auditProgramService";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useMeetingsStore } from "@/store/meetingsStore";
import { useAuditStore } from "@/store/auditStore";
import ChecklistTab from "@/app/(protected)/audits/[programId]/[auditId]/planning-meeting/_components/ChecklistTab";
import { AgendaRichTextEditor } from "@/components/ui/agenda-rich-text-editor";
import { planningMeetingService } from "@/api/planningMeetingService";

// Try to import Switch, fallback to checkbox if not available
let SwitchComponent: any = undefined;
try {
  // @ts-ignore
  SwitchComponent = require("@/components/ui/switch").Switch;
} catch {
  // Switch component not available, using checkbox fallback
  SwitchComponent = undefined;
}

export default function PlanningMeetingPage() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const { user, accessToken } = useAuthStore();
  const auditIdRaw = params?.auditId;
  const programIdRaw = params?.programId;
  
  // Extract audit and program IDs safely
  let auditId = '';
  if (typeof auditIdRaw === 'string') {
    auditId = auditIdRaw;
  } else if (Array.isArray(auditIdRaw)) {
    auditId = auditIdRaw[0] || '';
  }
  
  let programId = '';
  if (typeof programIdRaw === 'string') {
    programId = programIdRaw;
  } else if (Array.isArray(programIdRaw)) {
    programId = programIdRaw[0] || '';
  }
  
  // Debug URL parameters
  console.log('🔍 URL Parameters Debug:', {
    auditIdRaw,
    programIdRaw,
    extractedAuditId: auditId,
    extractedProgramId: programId,
    params: params,
    searchParams: Object.fromEntries(searchParams.entries())
  });
  const [localNotes, setLocalNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [closing, setClosing] = useState(false);
  const [isClosed, setIsClosed] = useState(false);
  const [activeTab, setActiveTab] = useState<string>(searchParams.get("tab") || "minutes");
  const [localAttendance, setLocalAttendance] = useState<Record<string, boolean>>({});
  const [localAgendas, setLocalAgendas] = useState<any[]>([]);
  const [editingAgendaId, setEditingAgendaId] = useState<string | null>(null);
  const [newAgendaContent, setNewAgendaContent] = useState("");
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Granular loading states for better UX
  const [savingMeeting, setSavingMeeting] = useState(false);
  const [savingAttendance, setSavingAttendance] = useState<Record<string, boolean>>({});
  const [savingAgenda, setSavingAgenda] = useState<Record<string, boolean>>({});
  const [creatingMeeting, setCreatingMeeting] = useState(false);

  // Add initialLoading state for first data fetch
  const [initialLoading, setInitialLoading] = useState(true);

  // Zustand meetings store (for future use)
  // const meetingsStore = useMeetingsStore();

  // Zustand audit store
  const {
    currentAudit: audit,
    currentProgram: program,
    setCurrentAudit: setAudit,
    setCurrentProgram: setProgram,
  } = useAuditStore();

  // State for meeting data
  const [meeting, setMeeting] = useState<any>(null);
  const [attendances, setAttendances] = useState<any[]>([]);
  const [agendas, setAgendas] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Meeting service functions
  const fetchMeeting = async (meetingId: string) => {
    if (!accessToken) return;
    setLoading(true);
    try {
      const result = await planningMeetingService.getPlanningMeetingById(meetingId);
      setMeeting(result.meeting);
      setAttendances(result.meeting.attendances || []);
      setAgendas(result.meeting.agendas || []);
    } catch (error) {
      console.error('Error fetching meeting:', error);
    } finally {
      setLoading(false);
    }
  };

  const createMeeting = async (auditId: string, data: any) => {
    if (!accessToken) return;
    try {
      const result = await planningMeetingService.createPlanningMeeting(auditId, data);
      return result;
    } catch (error) {
      console.error('Error creating meeting:', error);
      throw error;
    }
  };

  const updateMeeting = async (meetingId: string, data: any) => {
    if (!accessToken) return;
    try {
      const result = await planningMeetingService.updatePlanningMeeting(meetingId, data);
      return result;
    } catch (error) {
      console.error('Error updating meeting:', error);
      throw error;
    }
  };

  const addOrUpdateAttendance = async (meetingId: string, data: any) => {
    if (!accessToken) return;
    try {
      const result = await planningMeetingService.addOrUpdateAttendance(meetingId, data);
      return result;
    } catch (error) {
      console.error('Error updating attendance:', error);
      throw error;
    }
  };

  const addAgendaItem = async (meetingId: string, data: any) => {
    if (!accessToken) return;
    try {
      const result = await planningMeetingService.addAgendaItem(meetingId, data);
      return result;
    } catch (error) {
      console.error('Error adding agenda item:', error);
      throw error;
    }
  };

  const deleteAgendaItem = async (agendaId: string) => {
    if (!accessToken) return;
    try {
      const result = await planningMeetingService.deleteAgendaItem(agendaId);
      return result;
    } catch (error) {
      console.error('Error deleting agenda item:', error);
      throw error;
    }
  };

  // Determine if a meetingId is present in the query params
  const meetingId = searchParams.get('meetingId');

  // If meetingId is present, load and edit as before
  // If not, use local state only and only create meeting on save/close

  // Update the useEffect for initial data fetch
  useEffect(() => {
    let didCancel = false;
    async function fetchInitial() {
      if (!programId || !auditId) return;
      
      console.log('🔍 Planning Meeting Debug:', { programId, auditId, meetingId });
      console.log('🔍 Audit Store Debug:', { 
        currentAuditId: audit?.id, 
        currentProgramId: program?.id,
        storeAuditMatchesUrl: audit?.id === auditId,
        storeProgramMatchesUrl: program?.id === programId
      });
      
      try {
        if (!program || program.id !== programId) {
          console.log('🔍 Fetching program for programId:', programId);
          await auditProgramService.getAuditProgramById(programId).then(res => {
            console.log('🔍 Setting program:', res.auditProgram);
            setProgram(res.auditProgram);
          });
        }
        if (!audit || audit.id !== auditId) {
          console.log('🔍 Fetching audit for auditId:', auditId);
          await auditProgramService.getAuditById(auditId).then(res => {
            console.log('🔍 Setting audit:', res.audit);
            setAudit(res.audit);
          });
        }
        
        // Check for existing meeting regardless of meetingId in URL
        try {
          console.log('🔍 Planning Meeting Debug: Fetching meeting for auditId:', auditId);
          const { meeting: existingMeeting } = await planningMeetingService.getPlanningMeetingForAudit(auditId);
          console.log('🔍 Planning Meeting Debug: API response:', existingMeeting);
          
          if (existingMeeting) {
            console.log('🔍 Planning Meeting Debug: Found meeting:', {
              id: existingMeeting.id,
              auditId: existingMeeting.auditId,
              expectedAuditId: auditId,
              status: existingMeeting.status
            });
            
            // Check if the meeting belongs to the correct audit
            if (existingMeeting.auditId !== auditId) {
              console.error('🚨 Planning Meeting Debug: MISMATCH! Meeting belongs to different audit!');
              console.error('Expected auditId:', auditId);
              console.error('Meeting auditId:', existingMeeting.auditId);
              console.log('🔍 Planning Meeting Debug: Ignoring wrong meeting, treating as no meeting found');
              // Don't show error to user, just treat as no meeting found
              return;
            }
            
            // Only proceed if the meeting belongs to the correct audit
            if (existingMeeting.auditId === auditId) {
              // Update URL to include meetingId for future reference
              if (!meetingId || meetingId !== existingMeeting.id) {
                router.replace(`/audits/${programId}/${auditId}/planning-meeting?meetingId=${existingMeeting.id}`);
              }
            } else {
              console.log('🔍 Planning Meeting Debug: Skipping URL update due to audit mismatch');
            }
          } else {
            console.log('🔍 Planning Meeting Debug: No existing meeting found for auditId:', auditId);
          }
        } catch (error) {
          console.log('No existing planning meeting found for this audit');
        }
      } finally {
        if (!didCancel) setInitialLoading(false);
      }
    }
    fetchInitial();
    return () => { didCancel = true; };
  }, [programId, auditId, program, audit, setProgram, setAudit, router, meetingId]);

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
      attendances.forEach((a: any) => { map[a.userId] = a.present; });
      setLocalAttendance(map);
    }
  }, [meetingId, attendances]);
  useEffect(() => {
    if (meetingId) setLocalAgendas(agendas.map((a: any) => ({ ...a })));
  }, [meetingId, agendas]);

  // Track unsaved changes
  useEffect(() => {
    if (!meetingId) {
      // For new meetings, any content means unsaved changes
      const hasChanges = Boolean(localNotes.trim()) || localAgendas.length > 0 || Object.keys(localAttendance).length > 0;
      setHasUnsavedChanges(hasChanges);
    } else {
      // For existing meetings, compare with original data
      const originalNotes = meeting?.notes || "";
      const originalAttendance = attendances.reduce((acc: any, a: any) => ({ ...acc, [a.userId]: a.present }), {});
      const originalAgendas = agendas.map((a: any) => a.agendaText).join('|');
      const currentAgendas = localAgendas.map((a: any) => a.agendaText).join('|');
      
      const notesChanged = localNotes !== originalNotes;
      const attendanceChanged = JSON.stringify(localAttendance) !== JSON.stringify(originalAttendance);
      const agendasChanged = currentAgendas !== originalAgendas;
      
      setHasUnsavedChanges(Boolean(notesChanged || attendanceChanged || agendasChanged));
    }
  }, [localNotes, localAttendance, localAgendas, meetingId, meeting, attendances, agendas]);

  // Check user's role in the audit
  const userRole = useMemo(() => {
    if (!audit || !user) return null;
    const teamMember = audit.teamMembers?.find((m: any) => m.user.id === user.id);
    return teamMember?.role || null;
  }, [audit, user]);

  const isTeamLeader = userRole === "TEAM_LEADER";
  const isTeamMember = userRole === "TEAM_MEMBER" || isTeamLeader;

  // Helper to check if any operations are in progress
  const isAnyOperationInProgress = useMemo(() => {
    return creatingMeeting || 
           savingMeeting || 
           closing || 
           Object.values(savingAttendance).some(Boolean) ||
           Object.values(savingAgenda).some(Boolean);
  }, [creatingMeeting, savingMeeting, closing, savingAttendance, savingAgenda]);

  // Progress indicator for save operations
  const saveProgress = useMemo(() => {
    if (creatingMeeting) {
      return {
        current: 1,
        total: 3,
        message: 'Creating meeting...'
      };
    }
    if (savingMeeting) {
      return {
        current: 1,
        total: 2,
        message: 'Saving changes...'
      };
    }
    return null;
  }, [creatingMeeting, savingMeeting]);

  // Debug: log user role
  console.log("user.id", user?.id, "userRole", userRole, "isTeamLeader", isTeamLeader);

  // Attendance summary
  const presentCount = Object.values(localAttendance).filter(Boolean).length;
  const totalCount = audit?.teamMembers?.length || 0;

  // Add agenda locally
  const handleAddAgendaLocal = () => {
    if (!newAgendaContent.trim()) return;
    setLocalAgendas(prev => [
      ...prev,
      { 
        id: `local-${Date.now()}`, 
        agendaText: newAgendaContent, 
        order: prev.length + 1, 
        isLocal: true 
      }
    ]);
    setNewAgendaContent("");
  };

  // Edit agenda locally
  const handleEditAgendaLocal = (id: string, newText: string) => {
    setLocalAgendas(prev => prev.map(a => a.id === id ? { ...a, agendaText: newText } : a));
    setEditingAgendaId(null);
  };

  // Delete agenda locally
  const handleDeleteAgendaLocal = (id: string) => {
    setLocalAgendas(prev => prev.filter(a => a.id !== id));
  };

  // Start editing agenda
  const startEditingAgenda = (id: string) => {
    setEditingAgendaId(id);
  };

  // Cancel editing agenda
  const cancelEditingAgenda = () => {
    setEditingAgendaId(null);
  };

  // Save handler for all meeting data
  const handleSaveAll = async () => {
    if (!meetingId) {
      setCreatingMeeting(true);
    } else {
      setSavingMeeting(true);
    }
    
    try {
      if (!meetingId) {
        // Create meeting on backend with all data including attendance and agendas
        const scheduledAtLocal = new Date().toISOString().slice(0, 16);
        const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Nairobi';
        
        // Prepare attendance data for creation
        const attendanceData = audit?.teamMembers?.map((member: any) => ({
          userId: member.user.id,
          present: !!localAttendance[member.user.id],
          remarks: member.user.id === user?.id ? 
            (localAttendance[member.user.id] ? "Self-registered as present" : "Self-registered as absent") : 
            undefined
        })) || [];

        // Prepare agenda data for creation
        const agendaData = localAgendas.map((agenda: any, index: number) => agenda.agendaText);

        const result = await createMeeting(auditId, {
          scheduledAtLocal,
          timeZone,
          notes: localNotes,
          attendance: attendanceData,
          agendas: agendaData
        });
        
        if (result) {
          toast.success('Meeting created successfully!');
          
          // Redirect to same page with meetingId in URL
          router.replace(`/planning-meetings/${auditId}?meetingId=${result.meeting.id}`);
        }
        return;
      }
      
      // If meetingId exists, use batch update
      await batchUpdateMeeting(meetingId);
      toast.success('Meeting details saved successfully!');
      
    } catch (e: any) {
      console.error('Save error:', e);
      toast.error(e.message || 'Failed to save meeting details');
    } finally {
      setCreatingMeeting(false);
      setSavingMeeting(false);
    }
  };

  // Batch update function that handles all meeting updates in one call
  const batchUpdateMeeting = async (meetingId: string) => {
    if (!accessToken) throw new Error('No access token available');
    
    // Prepare attendance updates - backend expects object with userId as key
    const attendanceUpdates: Record<string, any> = {};
    audit?.teamMembers?.forEach((member: any) => {
      attendanceUpdates[member.user.id] = {
        present: !!localAttendance[member.user.id],
        remarks: member.user.id === user?.id ? 
          (localAttendance[member.user.id] ? "Self-registered as present" : "Self-registered as absent") : 
          undefined
      };
    });

    // Prepare agenda updates - backend expects { add: [], remove: [], update: [] }
    const agendaUpdates: any = { add: [], remove: [], update: [] };
    
    // Get existing agenda IDs from backend
    const existingAgendaIds = agendas.map((a: any) => a.id);
    const currentAgendaIds = localAgendas.filter((a: any) => !a.isLocal).map((a: any) => a.id);
    
    // Find agendas to remove (existing but not in current)
    const agendasToRemove = existingAgendaIds.filter(id => !currentAgendaIds.includes(id));
    agendaUpdates.remove = agendasToRemove;
    
    // Find new agendas to add
    const newAgendas = localAgendas.filter((a: any) => a.isLocal);
    agendaUpdates.add = newAgendas.map((agenda: any, index: number) => ({
      agendaText: agenda.agendaText,
      order: agenda.order || index + 1
    }));
    
    // Find existing agendas to update (if any changes)
    const existingAgendas = localAgendas.filter((a: any) => !a.isLocal);
    agendaUpdates.update = existingAgendas.map((agenda: any) => ({
      id: agenda.id,
      discussed: agenda.discussed || false
    }));

    // Prepare notes update
    const notesUpdate = localNotes;

    // Call batch update endpoint
    const response = await fetch(`https://dualdauth.onrender.com/api/planning-meetings/${meetingId}/batch`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        attendanceUpdates,
        agendaUpdates,
        notesUpdate,
        statusUpdate: undefined // Keep current status
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `HTTP ${response.status}: ${response.statusText}`);
    }

    const result = await response.json();
    
    // Refresh meeting data after successful update
    if (meetingId) {
      await fetchMeeting(meetingId);
    }
    
    // Reset unsaved changes flag
    setHasUnsavedChanges(false);
    
    return result;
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

  // Sticky header with audit info (only render if program and audit are loaded)
  const AuditHeader = program && audit ? (
    <div className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-gray-200 mb-6 py-4 px-4 rounded-b-lg shadow-sm">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
        <div>
          <div className="text-lg font-bold text-gray-900">{program.title}</div>
          <div className="text-gray-700 text-sm">Audit #{String(audit.auditNo || '')} - {audit.type.replace(/_/g, ' ')}</div>
          <div className="text-gray-500 text-xs">Team Leader: {audit.teamMembers?.find((m: any) => m.role === "TEAM_LEADER")?.user?.firstName} {audit.teamMembers?.find((m: any) => m.role === "TEAM_LEADER")?.user?.lastName}</div>
        </div>
        <div className="flex gap-4 text-xs text-gray-500">
          <div>Meeting Date: {meeting?.scheduledAt ? new Date(meeting.scheduledAt).toLocaleDateString() : 'TBD'}</div>
          <div>Last updated: {meeting?.updatedAt ? new Date(meeting.updatedAt).toLocaleDateString() : 'N/A'}</div>
        </div>
      </div>
      {/* Role-specific guidance */}
      <div className="mt-3 p-2 rounded-lg text-xs" style={{
        backgroundColor: isTeamLeader ? '#f0f9ff' : '#f8fafc',
        border: `1px solid ${isTeamLeader ? '#0ea5e9' : '#cbd5e1'}`,
        color: isTeamLeader ? '#0c4a6e' : '#475569'
      }}>
        {isTeamLeader ? (
          <div className="flex items-center gap-2">
            <span className="font-medium">Team Leader:</span>
            <span>You can create meetings, manage agenda, record attendance, and take meeting notes.</span>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <span className="font-medium">Team Member:</span>
            <span>You can mark your own attendance and view meeting agenda and notes.</span>
          </div>
        )}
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

  // Use initialLoading for full-page spinner
  if (initialLoading || !program || !audit) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-gray-500" />
        <span className="ml-4 text-lg text-gray-600">Loading...</span>
      </div>
    );
  }

  // Access control: only team members can access this page
  if (program && audit && user && !isTeamMember) {
    return (
      <div className="container mx-auto py-8 max-w-4xl">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-8">
              <h2 className="text-xl font-semibold text-gray-800 mb-2">Access Denied</h2>
              <p className="text-gray-600 mb-4">
                You don't have permission to access this planning meeting. Only audit team members can participate.
              </p>
              <Button onClick={() => router.back()} variant="outline">
                Go Back
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 max-w-4xl">
      {AuditHeader}
      
      {/* Status Indicator */}
      {isAnyOperationInProgress && (
        <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex items-center gap-2 text-sm text-blue-800">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>
              {creatingMeeting && 'Creating meeting with all data...'}
              {savingMeeting && 'Saving meeting changes...'}
              {closing && 'Completing meeting...'}
              {Object.values(savingAttendance).some(Boolean) && 'Updating attendance records...'}
              {Object.values(savingAgenda).some(Boolean) && 'Updating agenda items...'}
            </span>
          </div>
          {saveProgress && (
            <div className="mt-2">
              <div className="flex justify-between text-xs text-blue-600 mb-1">
                <span>{saveProgress.message}</span>
                <span>{saveProgress.current}/{saveProgress.total}</span>
              </div>
              <div className="w-full bg-blue-200 rounded-full h-1.5">
                <div 
                  className="bg-blue-600 h-1.5 rounded-full transition-all duration-300"
                  style={{ width: `${(saveProgress.current / saveProgress.total) * 100}%` }}
                />
              </div>
            </div>
          )}
          <div className="mt-1 text-xs text-blue-600">
            You can continue working on other sections while this operation completes.
          </div>
        </div>
      )}
      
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
          {/* No meeting exists yet - show guidance */}
          {!meetingId && !meeting && (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center py-8">
                  {isTeamLeader ? (
                    <>
                      <Calendar className="h-12 w-12 mx-auto mb-4 text-blue-500" />
                      <h3 className="text-lg font-semibold text-gray-800 mb-2">No Planning Meeting Yet</h3>
                      <p className="text-gray-600 mb-4">
                        Start by adding attendance and agenda items below. Your meeting record will be created automatically when you save.
                      </p>
                      <div className="text-sm text-blue-600 bg-blue-50 border border-blue-200 rounded-lg p-3 max-w-md mx-auto">
                        <strong>Tip:</strong> Add agenda items and mark attendance, then click "Create Meeting & Save" to create the meeting record.
                      </div>
                    </>
                  ) : (
                    <>
                      <Calendar className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                      <h3 className="text-lg font-semibold text-gray-800 mb-2">Planning Meeting</h3>
                      <p className="text-gray-600 mb-4">
                        The team leader will set up the meeting agenda and record attendance.
                      </p>
                      <p className="text-sm text-gray-500">
                        You'll be able to mark your own attendance once the meeting is created.
                      </p>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
          {/* Modern Attendance Section */}
          <Card>
            <CardHeader>
              <CardTitle>
                Attendance 
                <span className="ml-2 text-xs text-gray-500">
                  ({presentCount}/{totalCount} Present)
                </span>
                {!isTeamLeader && (
                  <span className="ml-2 text-xs text-blue-600">
                    • Mark your own attendance below
                  </span>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {audit.teamMembers?.map((member: any) => {
                  const isCurrentUser = member.user.id === user?.id;
                  const canToggleAttendance = isTeamLeader || isCurrentUser; // Team leader can toggle anyone, members can only toggle themselves
                  
                  return (
                    <div key={member.user.id} className={`flex items-center gap-4 p-3 rounded-lg border transition-colors ${
                      isCurrentUser ? 'bg-blue-50 border-blue-200' : 'bg-gray-50'
                    } ${savingAttendance[member.user.id] ? 'border-blue-300 bg-blue-100' : ''}`}>
                      <Avatar>
                        <AvatarFallback>{member.user.firstName[0]}{member.user.lastName[0]}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <div className="font-medium">
                          {member.user.firstName} {member.user.lastName}
                          {isCurrentUser && <span className="ml-2 text-xs text-blue-600">(You)</span>}
                        </div>
                        <div className="text-xs text-gray-500">{member.role.replace('_', ' ')}</div>
                      </div>
                      {/* Attendance toggle: use Switch if available, else fallback to checkbox */}
                      <div className="flex items-center gap-2">
                        {SwitchComponent ? (
                          <SwitchComponent
                            checked={!!localAttendance[member.user.id]}
                            disabled={!canToggleAttendance || savingAttendance[member.user.id]}
                            onCheckedChange={async (checked: boolean) => {
                              setLocalAttendance(prev => ({ ...prev, [member.user.id]: checked })); // Optimistic UI
                              if (canToggleAttendance && meeting && typeof meeting.id === 'string') {
                                setSavingAttendance(prev => ({ ...prev, [member.user.id]: true }));
                                try {
                                  await addOrUpdateAttendance(meeting.id, { 
                                    userId: member.user.id, 
                                    present: checked,
                                    remarks: isCurrentUser ? (checked ? "Self-registered as present" : "Self-registered as absent") : undefined
                                  });
                                  if (isCurrentUser) {
                                    toast.success(`Attendance marked as ${checked ? 'present' : 'absent'}`);
                                  }
                                } catch (e: any) {
                                  toast.error(e.message || 'Failed to update attendance');
                                  // Revert local state on error
                                  setLocalAttendance(prev => ({ ...prev, [member.user.id]: !checked }));
                                } finally {
                                  setSavingAttendance(prev => ({ ...prev, [member.user.id]: false }));
                                }
                              }
                            }}
                          />
                        ) : (
                          <input
                            type="checkbox"
                            checked={!!localAttendance[member.user.id]}
                            disabled={!canToggleAttendance || savingAttendance[member.user.id]}
                            onChange={async (e) => {
                              const checked = e.target.checked;
                              setLocalAttendance(prev => ({ ...prev, [member.user.id]: checked }));
                              if (canToggleAttendance && meeting && typeof meeting.id === 'string') {
                                setSavingAttendance(prev => ({ ...prev, [member.user.id]: true }));
                                try {
                                  await addOrUpdateAttendance(meeting.id, { 
                                    userId: member.user.id, 
                                    present: checked,
                                    remarks: isCurrentUser ? (checked ? "Self-registered as present" : "Self-registered as absent") : undefined
                                  });
                                  if (isCurrentUser) {
                                    toast.success(`Attendance marked as ${checked ? 'present' : 'absent'}`);
                                  }
                                } catch (e: any) {
                                  toast.error(e.message || 'Failed to update attendance');
                                  // Revert local state on error
                                  setLocalAttendance(prev => ({ ...prev, [member.user.id]: !checked }));
                                } finally {
                                  setSavingAttendance(prev => ({ ...prev, [member.user.id]: false }));
                                }
                              }
                            }}
                            className="h-4 w-4"
                          />
                        )}
                        {savingAttendance[member.user.id] && (
                          <Loader2 className="h-3 w-3 animate-spin text-blue-500" />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              {isTeamLeader && (
                <div className="flex gap-2 mt-4">
                  <Button size="sm" variant="outline" onClick={() => setLocalAttendance(audit?.teamMembers?.reduce((acc: any, m: any) => ({ ...acc, [m.user.id]: true }), {}) || {})}>Mark All Present</Button>
                  <Button size="sm" variant="outline" onClick={() => setLocalAttendance(audit?.teamMembers?.reduce((acc: any, m: any) => ({ ...acc, [m.user.id]: false }), {}) || {})}>Mark All Absent</Button>
                </div>
              )}
              {!isTeamLeader && (
                <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-sm text-blue-800">
                    <strong>Note:</strong> You can register your own attendance using the toggle above. 
                    Your attendance will be recorded automatically when you save.
                  </p>
                  {meetingId && (
                    <div className="mt-3">
                      <Button 
                        size="sm" 
                        variant="outline" 
                        onClick={handleSaveAll}
                        disabled={savingMeeting}
                        className="text-xs"
                      >
                        {savingMeeting ? (
                          <>
                            <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                            Saving...
                          </>
                        ) : (
                          'Save My Attendance'
                        )}
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Modern Agenda Section */}
          <Card>
            <CardHeader>
              <CardTitle>
                Meeting Agenda
                {!isTeamLeader && (
                  <span className="ml-2 text-xs text-gray-600">
                    (Managed by Team Leader)
                  </span>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {localAgendas.length > 0 ? (
                <div className="space-y-4">
                  {localAgendas.map((agenda: any, idx: number) => (
                    <div key={agenda.id} className="flex items-start gap-3 p-4 bg-gray-50 border border-gray-200 rounded-lg">
                      <div className="flex-shrink-0 w-8 h-8 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-medium">
                        {idx + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        {editingAgendaId === agenda.id ? (
                          <div className="space-y-3">
                            <AgendaRichTextEditor
                              value={agenda.agendaText}
                              onChange={(content) => handleEditAgendaLocal(agenda.id, content)}
                              placeholder="Edit agenda item..."
                              editable={isTeamLeader}
                              compact={true}
                            />
                            <div className="flex gap-2">
                              <Button 
                                size="sm" 
                                onClick={() => setEditingAgendaId(null)}
                                className="h-7 px-3 text-xs"
                              >
                                Save
                              </Button>
                              <Button 
                                size="sm" 
                                variant="outline" 
                                onClick={cancelEditingAgenda}
                                className="h-7 px-3 text-xs"
                              >
                                Cancel
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <AgendaRichTextEditor
                            value={agenda.agendaText}
                            onChange={() => {}} // Read-only when not editing
                            editable={false}
                            compact={true}
                          />
                        )}
                      </div>
                      {isTeamLeader && editingAgendaId !== agenda.id && (
                        <div className="flex gap-1">
                          <Button 
                            size="icon" 
                            variant="ghost" 
                            onClick={() => startEditingAgenda(agenda.id)}
                            className="h-8 w-8"
                            title="Edit agenda item"
                          >
                            <Edit3 className="h-4 w-4 text-blue-500" />
                          </Button>
                          <Button 
                            size="icon" 
                            variant="ghost" 
                            onClick={() => handleDeleteAgendaLocal(agenda.id)} 
                            disabled={!agenda.id}
                            className="h-8 w-8"
                            title="Delete agenda item"
                          >
                            <Trash2 className="h-4 w-4 text-red-500" />
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <Calendar className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <div className="text-sm mb-2">No agenda items yet</div>
                  {isTeamLeader && (
                    <div className="text-xs">Add agenda items below to structure the meeting</div>
                  )}
                </div>
              )}
              
              {isTeamLeader && (
                <div className="mt-6 pt-4 border-t">
                  <h4 className="text-sm font-medium text-gray-700 mb-3">Add New Agenda Item</h4>
                  <div className="space-y-3">
                    <AgendaRichTextEditor
                      value={newAgendaContent}
                      onChange={setNewAgendaContent}
                      placeholder="Enter a new agenda item..."
                      editable={true}
                      compact={false}
                    />
                    <div className="flex gap-2">
                      <Button 
                        onClick={handleAddAgendaLocal} 
                        disabled={!newAgendaContent.trim()}
                        className="flex items-center gap-2"
                      >
                        <Plus className="h-4 w-4" /> 
                        Add Agenda Item
                      </Button>
                    </div>
                  </div>
                </div>
              )}
              
              {!isTeamLeader && localAgendas.length === 0 && (
                <div className="mt-4 p-3 bg-gray-50 border border-gray-200 rounded-lg">
                  <p className="text-sm text-gray-600">
                    The team leader will add agenda items to structure the meeting discussion.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Notes Section */}
          <Card>
            <CardHeader>
              <CardTitle>
                Meeting Notes
                {!isTeamLeader && (
                  <span className="ml-2 text-xs text-gray-600">
                    (Read-only for team members)
                  </span>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isTeamLeader ? (
                <>
                  <Textarea
                    value={localNotes}
                    onChange={e => setLocalNotes(e.target.value)}
                    placeholder="Add meeting notes, key decisions, action items..."
                    className="mb-2 min-h-[100px]"
                    maxLength={2000}
                  />
                  <div className="text-xs text-gray-400 mb-4">{localNotes.length}/2000 characters</div>
                  <div className="flex gap-2">
                    <Button 
                      onClick={handleSaveAll} 
                      disabled={creatingMeeting || savingMeeting}
                      variant={hasUnsavedChanges ? "default" : "outline"}
                      className={hasUnsavedChanges ? "bg-blue-600 hover:bg-blue-700" : ""}
                    >
                      {creatingMeeting || savingMeeting ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          {creatingMeeting ? 'Creating...' : 'Saving...'}
                        </>
                      ) : (
                        <>
                          {meetingId ? 'Save All Changes' : 'Create Meeting & Save'}
                          {hasUnsavedChanges && <span className="ml-2 text-xs">●</span>}
                        </>
                      )}
                    </Button>
                    {meetingId && (
                      <Button onClick={handleCloseMeeting} disabled={closing} variant="outline">
                        {closing ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Closing...
                          </>
                        ) : (
                          'Complete Meeting'
                        )}
                      </Button>
                    )}
                  </div>
                  {!meetingId && (
                    <div className="mt-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                      <p className="text-sm text-blue-800">
                        <strong>Note:</strong> A meeting record will be created when you save your changes.
                      </p>
                    </div>
                  )}
                </>
              ) : (
                <>
                  {localNotes ? (
                    <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg min-h-[100px]">
                      <p className="text-sm text-gray-700 whitespace-pre-wrap">{localNotes}</p>
                    </div>
                  ) : (
                    <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg min-h-[100px] flex items-center justify-center">
                      <p className="text-sm text-gray-500 italic">
                        No meeting notes added yet. The team leader will update this section.
                      </p>
                    </div>
                  )}
                  <div className="mt-3 p-3 bg-gray-50 border border-gray-200 rounded-lg">
                    <p className="text-sm text-gray-600">
                      <strong>Team Member View:</strong> You can view meeting notes and participate by marking your attendance. 
                      The team leader manages notes and agenda.
                    </p>
                  </div>
                </>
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