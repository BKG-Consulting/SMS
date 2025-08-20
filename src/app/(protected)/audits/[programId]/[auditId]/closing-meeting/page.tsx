"use client";
import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'react-hot-toast';
import { useAuthStore } from '@/store/authStore';
import { useClosingMeeting } from '@/hooks/useClosingMeeting';
import { auditProgramService } from '@/api/auditProgramService';
import { usePermissionAction } from '@/hooks/usePermissionAction';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { 
  Calendar, 
  Clock, 
  Users, 
  FileText, 
  Play, 
  CheckCircle, 
  Archive,
  Loader2,
  User,
  MapPin,
  ArrowLeft
} from 'lucide-react';

// Predefined closing meeting agendas
const CLOSING_MEETING_AGENDAS = [
  "Introduction and Registration",
  "Thanking the Auditee",
  "Reconfirmation audit Objectives and scope and criteria",
  "Mention of principles of sampling followed in auditing",
  "Presentation of the findings - summary Positives, Observation and nonconformities in detail",
  "Presentation of conclusion and opinion",
  "Discussion on the findings",
  "Corrective action dates",
  "Follow up dates",
  "Reconfirmation of confidentiality"
];

export default function ClosingMeetingPage() {
  const { programId, auditId } = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const meetingId = searchParams.get('meetingId');

  const [localNotes, setLocalNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [creating, setCreating] = useState(false);
  const [eligibleAttendees, setEligibleAttendees] = useState<any[]>([]);
  const [loadingAttendees, setLoadingAttendees] = useState(false);
  const [attendeesFetched, setAttendeesFetched] = useState(false);
  const [updatingAttendance, setUpdatingAttendance] = useState<Set<string>>(new Set());
  const [updatingAgenda, setUpdatingAgenda] = useState<Set<string>>(new Set());
  const [completingMeeting, setCompletingMeeting] = useState(false);
  
  // Local state for agendas and attendance before meeting creation
  const [localAgendas, setLocalAgendas] = useState<Array<{
    id: string;
    agendaText: string;
    order: number;
    discussed: boolean;
    notes?: string;
  }>>([]);
  const [localAttendance, setLocalAttendance] = useState<Array<{
    userId: string;
    present: boolean;
    remarks?: string;
  }>>([]);

  const { accessToken, user } = useAuthStore();
  const { executeWithPermission } = usePermissionAction();
  const {
    meeting,
    loading,
    error,
    createClosingMeeting,
    getClosingMeetingById,
    getClosingMeetingByAudit,
    updateAttendance,
    updateAgendaDiscussed,
    completeMeeting,
    clearError,
    getClosingMeetingAttendees,
    updateMeetingNotes
  } = useClosingMeeting(accessToken ?? '');

  // Initialize predefined agendas
  useEffect(() => {
    const agendas = CLOSING_MEETING_AGENDAS.map((agendaText, index) => ({
      id: `temp-${index}`,
      agendaText,
      order: index + 1,
      discussed: false,
      notes: undefined
    }));
    setLocalAgendas(agendas);
  }, []);

  // Load audit and program data
  useEffect(() => {
    const loadAuditData = async () => {
      if (!programId || !auditId) return;
      
      try {
        const result = await auditProgramService.getAuditProgramById(programId as string);
        if (result.auditProgram) {
          // Validate that the audit exists in this program
          const audits = await auditProgramService.getAuditsByProgram(programId as string);
          const audit = audits.audits.find((a: any) => a.id === auditId);
          if (!audit) {
            toast.error('Audit not found');
            router.push('/audit-management');
            return;
          }
        }
      } catch (error) {
        console.error('Error loading audit data:', error);
        toast.error('Failed to load audit data');
      }
    };

    loadAuditData();
  }, [programId, auditId, accessToken, router]);

  // Load meeting data
  useEffect(() => {
    const loadMeetingData = async () => {
      if (!auditId) return;

      try {
        if (meetingId) {
          // Load specific meeting
          console.log('Loading meeting by ID:', meetingId);
          const result = await getClosingMeetingById(meetingId);
          console.log('Meeting loaded:', result);
        } else {
          // Check if closing meeting exists for this audit
          console.log('Checking for existing closing meeting for audit:', auditId);
          const result = await getClosingMeetingByAudit(auditId as string);
          console.log('Meeting check result:', result);
          if (result && result.meeting) {
            // Update URL to include meetingId
            router.replace(`/audits/${programId}/${auditId}/closing-meeting?meetingId=${result.meeting.id}`);
          }
          // If no meeting exists, result will be null and we'll show the create meeting interface
          // This is normal behavior for new audits
        }
      } catch (error: any) {
        console.error('Error loading meeting data:', error);
        // Don't show error toast for normal "no meeting found" scenario
        if (!error.message?.includes('No closing meeting found')) {
          toast.error('Failed to load meeting data');
        }
      }
    };

    loadMeetingData();
  }, [auditId, meetingId, getClosingMeetingById, getClosingMeetingByAudit, router, programId]);

  // Fetch eligible attendees for the meeting
  const fetchEligibleAttendees = useCallback(async () => {
    if (!auditId) return;
    
    setLoadingAttendees(true);
    try {
      console.log('Fetching eligible attendees for audit:', auditId);
      const result = await getClosingMeetingAttendees(auditId as string);
      console.log('Attendees result:', result);
      setEligibleAttendees(result.attendees || []);
      setAttendeesFetched(true);
      
      // Initialize local attendance for new attendees
      if (result.attendees && result.attendees.length > 0) {
        const initialAttendance = result.attendees.map((attendee: any) => ({
          userId: attendee.userId,
          present: false,
          remarks: undefined
        }));
        setLocalAttendance(initialAttendance);
      }
    } catch (error) {
      console.error('Error fetching eligible attendees:', error);
      toast.error('Failed to fetch eligible attendees');
      setAttendeesFetched(true); // Mark as fetched even on error to prevent infinite retries
    } finally {
      setLoadingAttendees(false);
    }
  }, [auditId]);

  // Sync local state with meeting data and fetch eligible attendees
  useEffect(() => {
    console.log('Meeting data changed:', meeting);
    if (meeting) {
      setLocalNotes(meeting.notes || "");
      console.log('Meeting agendas:', meeting.agendas);
      console.log('Meeting attendances:', meeting.attendances);
    }
  }, [meeting]);

  // Fetch eligible attendees once when component mounts or auditId changes
  useEffect(() => {
    if (auditId && !loading && !attendeesFetched && !loadingAttendees) {
      fetchEligibleAttendees();
    }
  }, [auditId, loading]); // Removed problematic dependencies

  // Handle local attendance update (before meeting creation)
  const handleLocalAttendanceUpdate = (userId: string, present: boolean) => {
    setLocalAttendance(prev => {
      const existing = prev.find(att => att.userId === userId);
      if (existing) {
        return prev.map(att => 
          att.userId === userId 
            ? { ...att, present, remarks: present ? "Marked as present" : "Marked as absent" }
            : att
        );
      } else {
        return [...prev, { userId, present, remarks: present ? "Marked as present" : "Marked as absent" }];
      }
    });
  };

  // Handle local agenda discussion update (before meeting creation)
  const handleLocalAgendaUpdate = (agendaId: string, discussed: boolean) => {
    setLocalAgendas(prev => 
      prev.map(agenda => 
        agenda.id === agendaId 
          ? { ...agenda, discussed, notes: discussed ? "Marked as discussed" : "Marked as not discussed" }
          : agenda
      )
    );
  };

  // Handle attendance update (for existing meetings)
  const handleUpdateAttendance = async (userId: string, present: boolean) => {
    if (!meeting) return;

    await executeWithPermission('Closing Meeting:update', async () => {
      // Set individual loading state
      setUpdatingAttendance(prev => new Set(prev).add(userId));

      try {
        await updateAttendance(meeting.id, {
          userId,
          present,
          remarks: userId === user?.id ?
            (present ? "Self-registered as present" : "Self-registered as absent") :
            undefined
        });

        toast.success('Attendance updated successfully');
      } catch (error: any) {
        toast.error(error.message || 'Failed to update attendance');
      } finally {
        // Clear individual loading state
        setUpdatingAttendance(prev => {
          const newSet = new Set(prev);
          newSet.delete(userId);
          return newSet;
        });
      }
    }, {
      successMessage: 'Attendance updated successfully',
      errorMessage: 'Failed to update attendance',
      permissionDeniedMessage: 'You do not have permission to update attendance'
    });
  };

  // Handle agenda discussion update (for existing meetings)
  const handleUpdateAgendaDiscussed = async (agendaId: string, discussed: boolean) => {
    if (!meeting) return;

    await executeWithPermission('Closing Meeting:update', async () => {
      // Set individual loading state
      setUpdatingAgenda(prev => new Set(prev).add(agendaId));

      try {
        await updateAgendaDiscussed(agendaId, {
          discussed,
          notes: discussed ? "Marked as discussed" : "Marked as not discussed"
        });

        toast.success('Agenda status updated successfully');
      } catch (error: any) {
        toast.error(error.message || 'Failed to update agenda status');
      } finally {
        // Clear individual loading state
        setUpdatingAgenda(prev => {
          const newSet = new Set(prev);
          newSet.delete(agendaId);
          return newSet;
        });
      }
    }, {
      successMessage: 'Agenda status updated successfully',
      errorMessage: 'Failed to update agenda status',
      permissionDeniedMessage: 'You do not have permission to update agenda items'
    });
  };

  // Handle create meeting
  const handleCreateMeeting = async () => {
    if (!auditId) return;

    setCreating(true);
    try {
      console.log('Creating closing meeting for audit:', auditId);
      const scheduledAtLocal = new Date().toISOString().slice(0, 16);
      const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Nairobi';

      const result = await createClosingMeeting(auditId as string, {
        scheduledAtLocal,
        timeZone,
        notes: localNotes,
        venue: "Main Conference Room" // Default venue
      });

      console.log('Meeting created successfully:', result);
      console.log('Meeting agendas:', result.meeting?.agendas);
      console.log('Meeting attendances:', result.meeting?.attendances);

      toast.success('Closing meeting created successfully!');
      
      // Update URL to include meetingId
      router.replace(`/audits/${programId}/${auditId}/closing-meeting?meetingId=${result.meeting.id}`);
    } catch (error: any) {
      console.error('Error creating meeting:', error);
      toast.error(error.message || 'Failed to create closing meeting');
    } finally {
      setCreating(false);
    }
  };

  // Handle complete meeting (creates meeting if doesn't exist)
  const handleCompleteMeeting = async () => {
    if (!auditId) return;

    const permission = meeting ? 'Closing Meeting:update' : 'Closing Meeting:create';
    
    await executeWithPermission(permission, async () => {
      setCompletingMeeting(true);
    try {
      let meetingToComplete = meeting;

      console.log('Starting meeting completion process...');
      console.log('Current meeting:', meeting);
      console.log('Local attendance:', localAttendance);
      console.log('Local agendas:', localAgendas);

      // If no meeting exists, create it first
      if (!meeting) {
        console.log('No existing meeting, creating new one for audit:', auditId);
        const scheduledAtLocal = new Date().toISOString().slice(0, 16);
        const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Nairobi';

        const createResult = await createClosingMeeting(auditId as string, {
          scheduledAtLocal,
          timeZone,
          notes: localNotes,
          venue: "Main Conference Room"
        });
        
        console.log('Meeting created during completion:', createResult);
        meetingToComplete = createResult.meeting;
      }

      // Save all local data immediately after meeting creation
      if (meetingToComplete) {
        console.log('Saving all local data to meeting:', meetingToComplete.id);
        
        // Save attendance data
        if (localAttendance.length > 0) {
          console.log('Saving attendance data:', localAttendance);
          const attendancePromises = localAttendance.map(async (attendance) => {
            try {
              await updateAttendance(meetingToComplete.id, {
                userId: attendance.userId,
                present: attendance.present,
                remarks: attendance.remarks
              });
              console.log('Successfully saved attendance for user:', attendance.userId);
            } catch (error) {
              console.error('Error saving attendance for user:', attendance.userId, error);
              throw error; // Re-throw to stop the process if attendance fails
            }
          });
          
          // Wait for all attendance updates to complete
          await Promise.all(attendancePromises);
        }

        // Save agenda data
        if (localAgendas.length > 0) {
          console.log('Saving agenda data:', localAgendas);
          const agendaPromises = localAgendas.map(async (agenda) => {
            if (agenda.id.startsWith('temp-')) {
              // Find the corresponding backend agenda
              const backendAgenda = meetingToComplete.agendas?.find(
                backendAgenda => backendAgenda.agendaText === agenda.agendaText
              );
              
              if (!backendAgenda) {
                // Try to find by order
                const localIndex = localAgendas.findIndex(a => a.id === agenda.id);
                const backendAgendaByOrder = meetingToComplete.agendas?.[localIndex];
                
                if (backendAgendaByOrder) {
                  try {
                    await updateAgendaDiscussed(backendAgendaByOrder.id, {
                      discussed: agenda.discussed,
                      notes: agenda.notes
                    });
                    console.log('Successfully saved agenda by order:', backendAgendaByOrder.id);
                  } catch (error) {
                    console.error('Error saving agenda by order:', backendAgendaByOrder.id, error);
                    throw error;
                  }
                } else {
                  console.warn('Could not find matching backend agenda for:', agenda.agendaText);
                }
              } else {
                try {
                  await updateAgendaDiscussed(backendAgenda.id, {
                    discussed: agenda.discussed,
                    notes: agenda.notes
                  });
                  console.log('Successfully saved agenda:', backendAgenda.id);
                } catch (error) {
                  console.error('Error saving agenda:', backendAgenda.id, error);
                  throw error;
                }
              }
            }
          });
          
          // Wait for all agenda updates to complete
          await Promise.all(agendaPromises);
        }
      }

      // Complete the meeting
      if (!meetingToComplete) {
        throw new Error('Failed to create or find meeting');
      }
      
      console.log('Completing meeting:', meetingToComplete.id);
      await completeMeeting(meetingToComplete.id);
      toast.success('Meeting completed successfully');
      
      // Navigate back to audit details page
      router.push(`/audit-management/audits/${auditId}`);
    } catch (error: any) {
      console.error('Error completing meeting:', error);
      toast.error(error.message || 'Failed to complete meeting');
    } finally {
      setCompletingMeeting(false);
    }
    }, {
      successMessage: meeting ? 'Meeting updated successfully' : 'Meeting created and completed successfully',
      errorMessage: 'Failed to complete meeting',
      permissionDeniedMessage: meeting ? 'You do not have permission to update this meeting' : 'You do not have permission to create closing meetings'
    });
  };

  // Handle save notes
  const handleSaveNotes = async () => {
    if (!meeting) {
      // If no meeting exists, just update local state
      setLocalNotes(localNotes);
      toast.success('Notes saved locally');
      return;
    }

    await executeWithPermission('Closing Meeting:update', async () => {
      setSaving(true);
      try {
        await updateMeetingNotes(meeting.id, localNotes);
        toast.success('Notes saved successfully');
      } catch (error: any) {
        toast.error(error.message || 'Failed to save notes');
      } finally {
        setSaving(false);
      }
    }, {
      successMessage: 'Notes saved successfully',
      errorMessage: 'Failed to save notes',
      permissionDeniedMessage: 'You do not have permission to update meeting notes'
    });
  };

  // Helper functions
  const isCurrentUser = (userId: string) => userId === user?.id;

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive"> = {
      'ACTIVE': 'default',
      'COMPLETED': 'destructive'
    };

    return (
      <Badge variant={variants[status] || 'default'}>
        {status === 'ACTIVE' ? 'In Progress' : status}
      </Badge>
    );
  };

  const formatMeetingDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Calculate attendance stats
  const attendanceStats = useMemo(() => {
    if (meeting) {
      // For existing meetings
      if (!meeting.attendances || !Array.isArray(meeting.attendances)) {
      return { present: 0, total: 0 };
    }
    
    const total = eligibleAttendees.length;
    const present = meeting.attendances.filter(att => att && att.present).length;
    
    return { present, total };
    } else {
      // For new meetings (using local state)
      const total = eligibleAttendees.length;
      const present = localAttendance.filter(att => att.present).length;
      
      return { present, total };
    }
  }, [meeting, eligibleAttendees, localAttendance]);

  // Get agendas to display
  const agendasToDisplay = meeting ? meeting.agendas : localAgendas;

  // Get attendance to display
  const attendanceToDisplay = meeting ? meeting.attendances : localAttendance;

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="flex items-center space-x-2">
            <Loader2 className="h-6 w-6 animate-spin" />
            <span>Loading closing meeting...</span>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-red-600">Error</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-red-600">{error}</p>
            <Button onClick={clearError} className="mt-4">
              Try Again
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            onClick={() => router.push(`/audit-management/audits/${auditId}`)}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Audit
          </Button>
          <div>
            <h1 className="text-2xl font-bold">Closing Meeting</h1>
            <p className="text-gray-600">Manage closing meeting for audit</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
                      {meeting?.status && getStatusBadge(meeting.status)}
          <Button onClick={handleCompleteMeeting} disabled={loading || completingMeeting || meeting?.status === 'COMPLETED'}>
            {completingMeeting ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Completing...
              </>
            ) : meeting?.status === 'COMPLETED' ? (
              <>
                <CheckCircle className="h-4 w-4 mr-2" />
                Meeting Completed
              </>
            ) : (
              <>
                <CheckCircle className="h-4 w-4 mr-2" />
                Complete Meeting
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Meeting Interface - Show even when no meeting exists */}
      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="agendas">Agendas</TabsTrigger>
          <TabsTrigger value="attendance">Attendance</TabsTrigger>
          <TabsTrigger value="notes">Notes</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Meeting Information
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-gray-500" />
                  <div>
                    <p className="text-sm font-medium">Scheduled</p>
                    <p className="text-sm text-gray-600">
                      {meeting ? formatMeetingDate(meeting.scheduledAt) : 'Not scheduled yet'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-gray-500" />
                  <div>
                    <p className="text-sm font-medium">Venue</p>
                    <p className="text-sm text-gray-600">{meeting?.venue || 'Not specified'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-gray-500" />
                  <div>
                    <p className="text-sm font-medium">Created By</p>
                    <p className="text-sm text-gray-600">
                      {meeting?.createdBy ? `${meeting.createdBy.firstName} ${meeting.createdBy.lastName}` : 'Not created yet'}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Quick Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-blue-600" />
                  <div>
                    <p className="text-sm font-medium">Attendance</p>
                    <p className="text-2xl font-bold">
                      {`${attendanceStats.present}/${attendanceStats.total}`}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-green-600" />
                  <div>
                    <p className="text-sm font-medium">Agendas Discussed</p>
                                          <p className="text-2xl font-bold">
                      {agendasToDisplay ? `${agendasToDisplay.filter(agenda => agenda.discussed).length}/${agendasToDisplay.length}` : '0/0'}
                      </p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-purple-600" />
                  <div>
                    <p className="text-sm font-medium">Status</p>
                    <p className="text-2xl font-bold">{meeting?.status || 'Not Started'}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Agendas Tab */}
        <TabsContent value="agendas" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Meeting Agendas
              </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="space-y-4">
                {agendasToDisplay?.map((agenda) => (
                    <div key={agenda.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex-1">
                        <div className="font-medium">{agenda.agendaText}</div>
                        {agenda.notes && (
                          <div className="text-sm text-gray-600 mt-1">{agenda.notes}</div>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {updatingAgenda.has(agenda.id) ? (
                          <div className="flex items-center gap-2">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span className="text-sm text-gray-500">Updating...</span>
                          </div>
                        ) : (
                          <>
                                                          <Switch
                                checked={agenda.discussed}
                                disabled={meeting?.status === 'COMPLETED'}
                                onCheckedChange={(checked) => {
                                  if (meeting?.status !== 'COMPLETED') {
                                if (meeting) {
                                    handleUpdateAgendaDiscussed(agenda.id, checked);
                                } else {
                                  handleLocalAgendaUpdate(agenda.id, checked);
                                }
                                  }
                                }}
                              />
                            <span className="text-sm text-gray-600">
                              {agenda.discussed ? 'Discussed' : 'Not Discussed'}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Attendance Tab */}
        <TabsContent value="attendance" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Meeting Attendance
                <span className="text-sm text-gray-500">
                  ({`${attendanceStats.present}/${attendanceStats.total}`} Present)
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loadingAttendees ? (
                <div className="flex items-center justify-center py-8">
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 border-2 border-slate-300 border-t-blue-600 rounded-full animate-spin" />
                    <span className="text-slate-600">Loading attendees...</span>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {eligibleAttendees.map((attendee) => {
                    const isCurrentUserMember = isCurrentUser(attendee.userId);
                    const canToggle = (!meeting || meeting?.status !== 'COMPLETED') && (isCurrentUserMember || true);
                    
                    // Find existing attendance record
                    let isPresent = false;
                    if (meeting) {
                      const existingAttendance = meeting.attendances?.find(att => att.userId === attendee.userId);
                      isPresent = existingAttendance?.present || false;
                    } else {
                      const localAtt = localAttendance.find(att => att.userId === attendee.userId);
                      isPresent = localAtt?.present || false;
                    }
                    
                    return (
                      <div key={attendee.userId} className={`flex items-center gap-4 p-4 rounded-lg border transition-colors ${
                        isCurrentUserMember ? 'bg-blue-50 border-blue-200' : 'bg-gray-50'
                      }`}>
                        <Avatar>
                          <AvatarFallback>
                            {attendee.user.firstName[0]}{attendee.user.lastName[0]}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                          <div className="font-medium">
                            {attendee.user.firstName} {attendee.user.lastName}
                            {isCurrentUserMember && <span className="ml-2 text-xs text-blue-600">(You)</span>}
                          </div>
                          <div className="text-xs text-gray-500">{attendee.user.email}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          {updatingAttendance.has(attendee.userId) ? (
                            <div className="flex items-center gap-2">
                              <Loader2 className="h-4 w-4 animate-spin" />
                              <span className="text-sm text-gray-500">Updating...</span>
                            </div>
                          ) : (
                            <>
                              <Switch
                                checked={isPresent}
                                disabled={!canToggle}
                                onCheckedChange={(checked) => {
                                  if (canToggle) {
                                    if (meeting) {
                                      handleUpdateAttendance(attendee.userId, checked);
                                    } else {
                                      handleLocalAttendanceUpdate(attendee.userId, checked);
                                    }
                                  }
                                }}
                              />
                              <span className="text-sm text-gray-600">
                                {isPresent ? 'Present' : 'Absent'}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Notes Tab */}
        <TabsContent value="notes" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Meeting Notes
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Textarea
                value={localNotes}
                onChange={(e) => setLocalNotes(e.target.value)}
                placeholder="Add meeting notes..."
                rows={8}
                disabled={meeting?.status === 'COMPLETED'}
              />
              {meeting?.status !== 'COMPLETED' && (
                <div className="mt-4">
                  <Button onClick={handleSaveNotes} disabled={saving}>
                    {saving ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      'Save Notes'
                    )}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}