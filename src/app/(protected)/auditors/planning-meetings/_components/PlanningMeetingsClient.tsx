"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Calendar, 
  Plus, 
  Clock, 
  Users, 
  ClipboardList, 
  Eye, 
  Trash2, 
  Loader2,
  UserCheck,
  UserX,
  Plus as PlusIcon,
  Search,
  Filter,
  Target,
  Building2
} from "lucide-react";
import { toast } from "sonner";
import { useAuditPlanningMeeting } from "@/hooks/useAuditPlanningMeeting";
import { useAuthStore } from "@/store/authStore";
import { useMeetingsStore } from '@/store/meetingsStore';
import { utcToEatDisplay } from '@/utils/timezoneUtils';
import { useSearchParams } from 'next/navigation';
import { fetchAllUsers } from '@/api/auditService';


interface PlanningMeeting {
  id: string;
  scheduledAt: string;
  auditNo: string;
  programTitle: string;
  attendees: number;
  agendaItems: number;
  notes?: string;
  auditId: string;
  programId: string;
  type?: 'PLANNING' | 'OPENING' | 'CLOSING'; // Added type field
}

interface AuditAssignment {
  id: string;
  auditNo: string;
  type: string;
  programTitle: string;
  status: string;
  role: 'TEAM_LEADER' | 'TEAM_MEMBER';
  startDate: string;
  endDate: string;
  progress: number;
  auditId: string;
  programId: string;
}

interface PlanningMeetingsClientProps {
  selectedTimeFrame: string;
  auditAssignments?: AuditAssignment[];
  preSelectedAudit?: AuditAssignment; // For pre-filling when coming from dashboard
  reloadDashboardData?: () => Promise<void>; // Call this after create/delete to ensure fresh data
}

export default function PlanningMeetingsClient({ 
  selectedTimeFrame, 
  auditAssignments: initialAssignments = [],
  preSelectedAudit,
  reloadDashboardData
}: PlanningMeetingsClientProps) {
  const { user: currentUser, accessToken } = useAuthStore();
  const { meetings, loading: meetingsLoading, error: meetingsError } = useMeetingsStore();
  
  const {
    meeting: detailedMeeting,
    attendances,
    agendas,
    loading: hookLoading,
    createMeeting,
    updateMeeting,
    addOrUpdateAttendance,
    addAgendaItem,
    deleteAgendaItem,
    fetchMeeting,
    fetchMeetings,
    deleteMeeting,
  } = useAuditPlanningMeeting(accessToken || '');

  const [selectedMeeting, setSelectedMeeting] = useState<PlanningMeeting | null>(null);
  const [isMeetingModalOpen, setIsMeetingModalOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedProgram, setSelectedProgram] = useState("");
  const [selectedAudit, setSelectedAudit] = useState("");
  const [newAgendaItem, setNewAgendaItem] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | "upcoming" | "completed">("all");
  const [filterType, setFilterType] = useState<'all' | 'PLANNING' | 'OPENING' | 'CLOSING' | 'MANAGEMENT_REVIEW'>('all');
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [meetingToDelete, setMeetingToDelete] = useState<PlanningMeeting | null>(null);
  
  // Meeting form state
  const [meetingForm, setMeetingForm] = useState({
    scheduledAt: "",
    notes: "",
    type: 'PLANNING' as 'PLANNING' | 'OPENING' | 'CLOSING' | 'MANAGEMENT_REVIEW',
  });

  // --- Management Review Meeting Invitation State ---
  const [inviteeIds, setInviteeIds] = useState<string[]>([]);
  const [venue, setVenue] = useState("");
  const [mrAgendas, setMrAgendas] = useState<string[]>([""]);
  const [allUsers, setAllUsers] = useState<{ id: string; label: string }[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);

  // --- Management Review Default Agendas ---
  const DEFAULT_MR_AGENDAS = [
    "Results of audit",
    "Customer feedback",
    "Process performance and product conformity",
    "Status of preventive and corrective action",
    "Follow up actions from previous management review meetings",
    "Changes that could affect the quality management system",
    "Recommendations for improvement",
    "Any other business"
  ];

  // Fetch users for invitee picker when modal opens and type is MANAGEMENT_REVIEW
  useEffect(() => {
    if (isCreateModalOpen && meetingForm.type === 'MANAGEMENT_REVIEW' && accessToken) {
      setUsersLoading(true);
      fetchAllUsers(accessToken)
        .then(users => setAllUsers(users))
        .finally(() => setUsersLoading(false));
    }
  }, [isCreateModalOpen, meetingForm.type, accessToken]);

  // Prefill agendas when switching to Management Review
  useEffect(() => {
    if (meetingForm.type === 'MANAGEMENT_REVIEW') {
      // Only prefill if all agendas are empty or only whitespace
      if (mrAgendas.length === 0 || mrAgendas.every(a => !a.trim())) {
        setMrAgendas([...DEFAULT_MR_AGENDAS]);
      }
    }
  }, [meetingForm.type]);

  // --- Agenda List Handlers for Management Review ---
  const handleMrAgendaChange = (idx: number, value: string) => {
    setMrAgendas(prev => prev.map((a, i) => (i === idx ? value : a)));
  };
  const handleAddMrAgenda = () => {
    setMrAgendas(prev => [...prev, ""]);
  };
  const handleRemoveMrAgenda = (idx: number) => {
    setMrAgendas(prev => prev.filter((_, i) => i !== idx));
  };

  // Check if current user is team leader for the selected meeting
  const isTeamLeader = detailedMeeting && (detailedMeeting.createdBy?.id === currentUser?.id || detailedMeeting.audit?.teamLeaderId === currentUser?.id);

  // Get unique programs and audits for selection
  const userAssignments = initialAssignments.length > 0 ? initialAssignments : (currentUser?.auditAssignments || []);
  const programs = [...new Set(userAssignments.map((a: any) => String(a.programId)))];
  const auditsForProgram = userAssignments.filter((a: any) => a.programId === selectedProgram);

  // Pre-fill audit if provided
  useEffect(() => {
    if (preSelectedAudit) {
      setSelectedProgram(preSelectedAudit.programId);
      setSelectedAudit(preSelectedAudit.auditId);
      setIsCreateModalOpen(true);
    }
  }, [preSelectedAudit]);

  // Auto-open create modal if ?autoOpenCreate=1 is present
  const searchParams = useSearchParams();
  useEffect(() => {
    if (searchParams?.get('autoOpenCreate') === '1') {
      setIsCreateModalOpen(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCreateMeeting = async () => {
    if (!selectedAudit) {
      toast.error("Please select an audit");
      return;
    }
    
    setIsLoading(true);
    try {
      await createMeeting(selectedAudit, {
        scheduledAtLocal: meetingForm.scheduledAt,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        notes: meetingForm.notes
      });
      toast.success("Planning meeting created successfully!");
      setIsCreateModalOpen(false);
      setMeetingForm({ scheduledAt: "", notes: "", type: 'PLANNING' });
      setSelectedProgram("");
      setSelectedAudit("");
      if (reloadDashboardData) await reloadDashboardData();
    } catch (error: any) {
      toast.error(error.message || "Failed to create meeting");
    } finally {
      setIsLoading(false);
    }
  };

  const handleViewMeeting = async (meeting: PlanningMeeting) => {
    setSelectedMeeting(meeting);
    setIsMeetingModalOpen(true);
    try {
      await fetchMeeting(meeting.id);
    } catch (error: any) {
      toast.error("Failed to load meeting details");
    }
  };

  const handleSelfRegisterAttendance = async (present: boolean) => {
    if (!detailedMeeting || !currentUser?.id) return;
    
    try {
      await addOrUpdateAttendance(detailedMeeting.id, {
        userId: currentUser.id,
        present,
        remarks: present ? "Self-registered present" : "Self-registered absent"
      });
      toast.success(`Attendance marked as ${present ? 'present' : 'absent'}`);
    } catch (error: any) {
      toast.error("Failed to update attendance");
    }
  };

  const handleAddAgenda = async () => {
    if (!detailedMeeting || !newAgendaItem.trim()) return;
    
    try {
      await addAgendaItem(detailedMeeting.id, {
        agendaText: newAgendaItem.trim(),
        order: agendas.length + 1
      });
      setNewAgendaItem("");
      toast.success("Agenda item added");
    } catch (error: any) {
      toast.error("Failed to add agenda item");
    }
  };

  const handleDeleteAgenda = async (agendaId: string) => {
    if (!detailedMeeting) return;
    
    try {
      await deleteAgendaItem(agendaId, detailedMeeting.id);
      toast.success("Agenda item deleted");
    } catch (error: any) {
      toast.error("Failed to delete agenda item");
    }
  };

  const getAttendanceStatus = (attendance: any) => {
    if (attendance.present) {
      return { status: "Present", icon: <UserCheck className="h-4 w-4 text-green-600" />, color: "text-green-600" };
    } else {
      return { status: "Absent", icon: <UserX className="h-4 w-4 text-red-600" />, color: "text-red-600" };
    }
  };

  const handleDeleteClick = (meeting: PlanningMeeting) => {
    setMeetingToDelete(meeting);
    setIsDeleteModalOpen(true);
  };

  const confirmDeleteMeeting = async () => {
    if (!meetingToDelete) return;
    setIsLoading(true);
    try {
      await deleteMeeting(meetingToDelete.id);
      toast.success("Meeting deleted successfully!");
      setIsDeleteModalOpen(false);
      setMeetingToDelete(null);
      if (reloadDashboardData) await reloadDashboardData();
    } catch (error: any) {
      toast.error(error.message || "Failed to delete meeting");
    } finally {
      setIsLoading(false);
    }
  };

  // Filter meetings based on search, status, and type
  const filteredMeetings = meetings.filter(meeting => {
    const matchesSearch = String(meeting.auditNo || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                         meeting.programTitle.toLowerCase().includes(searchTerm.toLowerCase());
    const meetingDate = new Date(meeting.scheduledAt);
    const now = new Date();
    let matchesStatus = true;
    if (filterStatus === "upcoming") {
      matchesStatus = meetingDate > now;
    } else if (filterStatus === "completed") {
      matchesStatus = meetingDate <= now;
    }
    let matchesType = filterType === 'all' || (meeting.type && meeting.type === filterType);
    return matchesSearch && matchesStatus && matchesType;
  });

  // Get selected audit details for display
  const selectedAuditDetails = userAssignments.find((a: any) => a.auditId === selectedAudit);

  // Modular meeting type meta for easy extension
  const MEETING_TYPE_META: Record<string, { label: string; badgeClass: string }> = {
    PLANNING: { label: 'Planning', badgeClass: 'bg-blue-100 text-blue-700 border-blue-200' },
    OPENING: { label: 'Opening', badgeClass: 'bg-green-100 text-green-700 border-green-200' },
    CLOSING: { label: 'Closing', badgeClass: 'bg-purple-100 text-purple-700 border-purple-200' },
    MANAGEMENT_REVIEW: { label: 'Management Review', badgeClass: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
  };

  if (meetingsLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">Loading planning meetings...</span>
      </div>
    );
  }

  return (
    <>
      {/* Search and Filter Bar */}
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search meetings by audit number or program..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Select value={filterStatus} onValueChange={(value: any) => setFilterStatus(value)}>
                <SelectTrigger className="w-40">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Meetings</SelectItem>
                  <SelectItem value="upcoming">Upcoming</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                </SelectContent>
              </Select>
              {/* Meeting Type Filter */}
              <Select value={filterType} onValueChange={(value: any) => setFilterType(value)}>
                <SelectTrigger className="w-40">
                  <Calendar className="h-4 w-4 mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="PLANNING">Planning</SelectItem>
                  <SelectItem value="OPENING">Opening</SelectItem>
                  <SelectItem value="CLOSING">Closing</SelectItem>
                  <SelectItem value="MANAGEMENT_REVIEW">Management Review</SelectItem>
                </SelectContent>
              </Select>
              <Button onClick={() => setIsCreateModalOpen(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Schedule Meeting
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Meetings Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredMeetings.length === 0 ? (
          <div className="col-span-full text-center py-12">
            <Calendar className="h-16 w-16 mx-auto mb-4 text-gray-400" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No meetings found</h3>
            <p className="text-gray-500 mb-4">
              {searchTerm || filterStatus !== "all" 
                ? "Try adjusting your search or filter criteria"
                : "You don't have any planning meetings scheduled yet"
              }
            </p>
            <Button onClick={() => setIsCreateModalOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Schedule Your First Meeting
            </Button>
          </div>
        ) : (
          filteredMeetings.map((meeting) => {
            const meetingDateDisplay = utcToEatDisplay(meeting.scheduledAt, 'yyyy-MM-dd HH:mm');
            const isCreator = meeting.createdBy?.id === currentUser?.id;
            const meetingDate = new Date(meeting.scheduledAt);
            const isUpcoming = meetingDate > new Date();
            const isToday = meetingDate.toDateString() === new Date().toDateString();
            // Meeting type badge
            const typeMeta = meeting.type ? MEETING_TYPE_META[meeting.type] : undefined;
            const typeBadge = typeMeta ? (
              <span className={`ml-2 px-2 py-0.5 rounded text-xs font-semibold border ${typeMeta.badgeClass}`}>{typeMeta.label}</span>
            ) : null;
            return (
              <Card key={meeting.id} className="hover:shadow-lg transition-all duration-200">
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-lg flex items-center">{meeting.auditNo} {typeBadge}</CardTitle>
                      <CardDescription>{meeting.programTitle}</CardDescription>
                    </div>
                    {isCreator && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-red-500 hover:bg-red-50"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteClick(meeting);
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-sm">
                      <Clock className="h-4 w-4 text-gray-400" />
                      <span className="text-gray-600">
                        {meetingDateDisplay}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <Users className="h-4 w-4 text-gray-400" />
                      <span className="text-gray-600">{meeting.attendees} attendees</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <ClipboardList className="h-4 w-4 text-gray-400" />
                      <span className="text-gray-600">{meeting.agendaItems} agenda items</span>
                    </div>
                    <div className="pt-2">
                      <Button
                        onClick={() => handleViewMeeting(meeting)}
                        className="w-full"
                        variant={isToday ? "default" : "outline"}
                      >
                        <Eye className="mr-2 h-4 w-4" />
                        {isToday ? "Join Meeting" : "View Details"}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* Enhanced Create Meeting Modal */}
      <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Schedule Planning Meeting
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-6">
            {/* Pre-filled Audit Information Display */}
            {selectedAuditDetails && (
              <Card className="bg-blue-50 border-blue-200">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Target className="h-5 w-5 text-blue-600" />
                    Selected Audit
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <Label className="text-xs font-medium text-blue-700">Audit Number</Label>
                      <p className="font-semibold text-blue-900">{selectedAuditDetails.auditNo}</p>
                    </div>
                    <div>
                      <Label className="text-xs font-medium text-blue-700">Audit Type</Label>
                      <p className="text-blue-900">{selectedAuditDetails.type.replace(/_/g, ' ')}</p>
                    </div>
                    <div className="col-span-2">
                      <Label className="text-xs font-medium text-blue-700">Program</Label>
                      <p className="text-blue-900">{selectedAuditDetails.programTitle}</p>
                    </div>
                    <div>
                      <Label className="text-xs font-medium text-blue-700">Your Role</Label>
                      <Badge variant="outline" className="text-blue-700 border-blue-300">
                        {selectedAuditDetails.role.replace(/_/g, ' ')}
                      </Badge>
                    </div>
                    <div>
                      <Label className="text-xs font-medium text-blue-700">Status</Label>
                      <Badge className="text-blue-700 bg-blue-100">
                        {selectedAuditDetails.status}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Program and Audit Selection (if not pre-filled) */}
            {!selectedAuditDetails && (
              <>
                <div>
                  <Label htmlFor="program" className="flex items-center gap-2">
                    <Building2 className="h-4 w-4" />
                    Select Program
                  </Label>
                  <Select value={selectedProgram} onValueChange={setSelectedProgram}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a program" />
                    </SelectTrigger>
                    <SelectContent>
                      {programs.map((programId) => {
                        const program = userAssignments.find((a: any) => a.programId === programId);
                        return (
                          <SelectItem key={String(programId)} value={String(programId)}>
                            {program?.programTitle || programId}
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="audit" className="flex items-center gap-2">
                    <Target className="h-4 w-4" />
                    Select Audit
                  </Label>
                  <Select 
                    value={selectedAudit} 
                    onValueChange={setSelectedAudit}
                    disabled={!selectedProgram}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Choose an audit" />
                    </SelectTrigger>
                    <SelectContent>
                      {auditsForProgram.map((assignment: any) => (
                        <SelectItem key={assignment.auditId} value={assignment.auditId}>
                          {assignment.auditNo} - {assignment.type.replace(/_/g, ' ')}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}

            {/* Meeting Details */}
            <div>
              <Label htmlFor="scheduledAt" className="flex items-center gap-2">
                <Clock className="h-4 w-4" />
                Meeting Date & Time
              </Label>
              <Input
                id="scheduledAt"
                type="datetime-local"
                value={meetingForm.scheduledAt ? meetingForm.scheduledAt.slice(0, 16) : ""}
                onChange={(e) => setMeetingForm(prev => ({ ...prev, scheduledAt: e.target.value }))}
                min={new Date().toISOString().slice(0, 16)} // Prevent past dates
              />
            </div>
            
            {/* Meeting Type */}
            <div>
              <Label htmlFor="type" className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Meeting Type
              </Label>
              <Select 
                value={meetingForm.type} 
                onValueChange={(type) => setMeetingForm(prev => ({ ...prev, type: type as any }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PLANNING">Planning Meeting</SelectItem>
                  <SelectItem value="OPENING">Opening Meeting</SelectItem>
                  <SelectItem value="CLOSING">Closing Meeting</SelectItem>
                  <SelectItem value="MANAGEMENT_REVIEW">Management Review</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Management Review Meeting Invitation Fields */}
            {meetingForm.type === 'MANAGEMENT_REVIEW' && (
              <div className="rounded-xl border border-[#00A79D]/20 bg-[#00A79D]/5 p-6 mb-4">
                <h3 className="text-lg font-semibold text-[#00A79D] mb-4">Management Review Meeting Details</h3>
                {/* Invitees Picker */}
                <div className="mb-4">
                  <Label className="text-[#00A79D] font-medium mb-1">Invite Attendees <span className="text-red-500">*</span></Label>
                  {usersLoading ? (
                    <div className="text-gray-500">Loading users...</div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {allUsers.map(user => (
                        <label key={user.id} className={`flex items-center gap-2 px-3 py-1 rounded-full border cursor-pointer transition-colors ${inviteeIds.includes(user.id) ? 'bg-[#00A79D]/10 border-[#00A79D] text-[#00A79D]' : 'bg-white border-gray-300 text-gray-700'}`}>
                          <input
                            type="checkbox"
                            checked={inviteeIds.includes(user.id)}
                            onChange={e => {
                              if (e.target.checked) setInviteeIds(ids => [...ids, user.id]);
                              else setInviteeIds(ids => ids.filter(id => id !== user.id));
                            }}
                            className="accent-[#00A79D]"
                          />
                          {user.label}
                        </label>
                      ))}
                    </div>
                  )}
                  {inviteeIds.length === 0 && <div className="text-xs text-red-500 mt-1">Please select at least one attendee.</div>}
                </div>
                {/* Venue Input */}
                <div className="mb-4">
                  <Label className="text-[#00A79D] font-medium mb-1">Venue <span className="text-red-500">*</span></Label>
                  <Input
                    value={venue}
                    onChange={e => setVenue(e.target.value)}
                    placeholder="Enter meeting venue..."
                    className="border-[#00A79D]/40 focus:border-[#00A79D]"
                  />
                  {!venue && <div className="text-xs text-red-500 mt-1">Venue is required.</div>}
                </div>
                {/* Agenda List Editor */}
                <div>
                  <Label className="text-[#00A79D] font-medium mb-1">Agendas <span className="text-red-500">*</span></Label>
                  <div className="space-y-2">
                    {mrAgendas.map((agenda, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <Input
                          value={agenda}
                          onChange={e => handleMrAgendaChange(idx, e.target.value)}
                          placeholder={`Agenda item #${idx + 1}`}
                          className="flex-1 border-[#00A79D]/40 focus:border-[#00A79D]"
                        />
                        {mrAgendas.length > 1 && (
                          <Button type="button" variant="ghost" onClick={() => handleRemoveMrAgenda(idx)} className="text-red-500">Remove</Button>
                        )}
                      </div>
                    ))}
                  </div>
                  <Button type="button" variant="outline" onClick={handleAddMrAgenda} className="mt-2 text-[#00A79D] border-[#00A79D]">+ Add Agenda</Button>
                  {mrAgendas.filter(a => a.trim()).length === 0 && <div className="text-xs text-red-500 mt-1">Please add at least one agenda item.</div>}
                </div>
              </div>
            )}

            <div>
              <Label htmlFor="notes" className="flex items-center gap-2">
                <ClipboardList className="h-4 w-4" />
                Meeting Notes & Agenda
              </Label>
              <Textarea
                id="notes"
                placeholder="Add meeting notes, agenda items, or any important information for the team..."
                value={meetingForm.notes}
                onChange={(e) => setMeetingForm(prev => ({ ...prev, notes: e.target.value }))}
                className="min-h-[120px]"
              />
              <p className="text-xs text-gray-500 mt-1">
                You can add detailed agenda items after creating the meeting.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateModalOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleCreateMeeting} 
              disabled={isLoading || !meetingForm.scheduledAt || (!selectedAudit && !selectedAuditDetails)}
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : (
                "Create Meeting"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Meeting Modal */}
      <Dialog open={isMeetingModalOpen} onOpenChange={setIsMeetingModalOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Planning Meeting - {selectedMeeting?.auditNo}
            </DialogTitle>
          </DialogHeader>
          
          {hookLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : detailedMeeting ? (
            <div className="space-y-6">
              {/* Meeting Info */}
              <Card>
                <CardHeader>
                  <CardTitle>Meeting Information</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-sm font-medium">Scheduled Date</Label>
                      <p className="text-sm text-gray-600">
                        {new Date(detailedMeeting.scheduledAt).toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium">Created By</Label>
                      <p className="text-sm text-gray-600">
                        {detailedMeeting.createdBy?.firstName} {detailedMeeting.createdBy?.lastName}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Self-Registration Attendance */}
              {isTeamLeader && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <UserCheck className="h-5 w-5" />
                      Register Your Attendance
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {attendances.find((a: any) => a.userId === currentUser?.id) ? (
                      <div className="flex items-center gap-3 p-3 border rounded-lg">
                        {getAttendanceStatus(attendances.find((a: any) => a.userId === currentUser?.id)).icon}
                        <span className={`font-medium ${getAttendanceStatus(attendances.find((a: any) => a.userId === currentUser?.id)).color}`}>
                          You are marked as {getAttendanceStatus(attendances.find((a: any) => a.userId === currentUser?.id)).status}
                        </span>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleSelfRegisterAttendance(!attendances.find((a: any) => a.userId === currentUser?.id)?.present)}
                        >
                          Change to {attendances.find((a: any) => a.userId === currentUser?.id)?.present ? 'Absent' : 'Present'}
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <p className="text-sm text-gray-600">Please register your attendance:</p>
                        <div className="flex gap-2">
                          <Button
                            onClick={() => handleSelfRegisterAttendance(true)}
                            className="flex items-center gap-2"
                          >
                            <UserCheck className="h-4 w-4" />
                            I'm Present
                          </Button>
                          <Button
                            variant="outline"
                            onClick={() => handleSelfRegisterAttendance(false)}
                            className="flex items-center gap-2"
                          >
                            <UserX className="h-4 w-4" />
                            I'm Absent
                          </Button>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Attendance Summary */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    Attendance Summary
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {attendances.map((attendance: any) => {
                      const status = getAttendanceStatus(attendance);
                      return (
                        <div key={attendance.id} className="flex items-center justify-between p-3 border rounded-lg">
                          <div className="flex items-center gap-3">
                            {status.icon}
                            <span className="font-medium">
                              {attendance.user?.firstName} {attendance.user?.lastName}
                            </span>
                            <Badge variant="outline" className={status.color}>
                              {status.status}
                            </Badge>
                          </div>
                          <span className="text-xs text-gray-500">
                            {attendance.remarks}
                          </span>
                        </div>
                      );
                    })}
                    {attendances.length === 0 && (
                      <div className="text-center py-4 text-gray-500">
                        <Users className="h-8 w-8 mx-auto mb-2 opacity-50" />
                        <p>No attendance recorded yet</p>
                        <p className="text-sm">Team members can register their attendance above</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Enhanced Agenda */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ClipboardList className="h-5 w-5" />
                    Meeting Agenda
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {agendas.map((agenda: any) => (
                      <div key={agenda.id} className="flex items-center gap-3 p-3 border rounded-lg">
                        <div className="flex-shrink-0 w-8 h-8 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-medium">
                          {agenda.order}
                        </div>
                        <div className="flex-1">
                          <p className="font-medium">{agenda.agendaText}</p>
                        </div>
                        {isTeamLeader && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDeleteAgenda(agenda.id)}
                            className="text-red-500 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    ))}
                    
                    {isTeamLeader && (
                      <div className="flex gap-2 mt-4 p-3 border rounded-lg bg-gray-50">
                        <Input
                          placeholder="Add new agenda item..."
                          value={newAgendaItem}
                          onChange={(e) => setNewAgendaItem(e.target.value)}
                          onKeyPress={(e) => {
                            if (e.key === 'Enter' && newAgendaItem.trim()) {
                              handleAddAgenda();
                            }
                          }}
                          className="flex-1"
                        />
                        <Button 
                          onClick={handleAddAgenda}
                          disabled={!newAgendaItem.trim()}
                          size="sm"
                        >
                          <PlusIcon className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                    
                    {agendas.length === 0 && (
                      <div className="text-center py-4 text-gray-500">
                        <ClipboardList className="h-8 w-8 mx-auto mb-2 opacity-50" />
                        <p>No agenda items yet</p>
                        {isTeamLeader && (
                          <p className="text-sm">Add agenda items using the form above</p>
                        )}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Notes */}
              <Card>
                <CardHeader>
                  <CardTitle>Meeting Notes</CardTitle>
                </CardHeader>
                <CardContent>
                  {isTeamLeader ? (
                    <Textarea
                      value={detailedMeeting.notes || ""}
                      onChange={(e) => {
                        // Update meeting notes
                        updateMeeting(detailedMeeting.id, { notes: e.target.value });
                      }}
                      placeholder="Add meeting notes..."
                      className="min-h-[100px]"
                    />
                  ) : (
                    <div className="p-3 bg-gray-50 rounded border min-h-[100px]">
                      {detailedMeeting.notes || "No notes recorded yet."}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <p>Meeting details not found</p>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Add Delete Confirmation Modal */}
      <Dialog open={isDeleteModalOpen} onOpenChange={setIsDeleteModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Meeting?</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete the meeting for audit "{meetingToDelete?.auditNo}"? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteModalOpen(false)} disabled={isLoading}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmDeleteMeeting} disabled={isLoading}>
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
} 