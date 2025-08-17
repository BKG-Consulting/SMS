"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import { useOpeningMeeting } from "@/hooks/useOpeningMeeting";
import { useAuthStore } from "@/store/authStore";
import { usePermissionAction } from "@/hooks/usePermissionAction";
import { useAuditStore } from "@/store/auditStore";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "sonner";
import { 
  Loader2, 
  Calendar, 
  MapPin, 
  Users, 
  CheckCircle, 
  Circle, 
  Play, 
  Square,
  FileText,
  Clock,
  User,
  ArrowLeft
} from "lucide-react";

// Predefined opening meeting agendas
const OPENING_MEETING_AGENDAS = [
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
  "Conditions under which an audit may be terminated"
];

export default function OpeningMeetingPage() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const { user, accessToken } = useAuthStore();
  const { executeWithPermission } = usePermissionAction();
  
  // Extract audit and program IDs safely
  const auditId = Array.isArray(params?.auditId) ? params.auditId[0] : params?.auditId || '';
  const programId = Array.isArray(params?.programId) ? params.programId[0] : params?.programId || '';
  const meetingId = searchParams.get('meetingId');

  const [localNotes, setLocalNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [creating, setCreating] = useState(false);
  const [eligibleAttendees, setEligibleAttendees] = useState<any[]>([]);
  const [loadingAttendees, setLoadingAttendees] = useState(false);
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

  const {
    currentAudit: audit,
    currentProgram: program,
    setCurrentAudit: setAudit,
    setCurrentProgram: setProgram,
  } = useAuditStore();

  const {
    meeting,
    loading,
    error,
    createOpeningMeeting,
    getOpeningMeetingById,
    getOpeningMeetingByAudit,
    updateAttendance,
    updateAgendaDiscussed,
    completeMeeting,
    clearError,
    getOpeningMeetingAttendees,
    updateMeetingNotes
  } = useOpeningMeeting(accessToken ?? '');

  // Initialize predefined agendas
  useEffect(() => {
    const agendas = OPENING_MEETING_AGENDAS.map((agendaText, index) => ({
      id: `temp-${index}`,
      agendaText,
      order: index + 1,
      discussed: false,
      notes: undefined
    }));
    setLocalAgendas(agendas);
  }, []);

  // Fetch eligible attendees for the meeting
  const fetchEligibleAttendees = useCallback(async () => {
    if (!auditId) return;
    
    setLoadingAttendees(true);
    try {
      console.log('Fetching eligible attendees for audit:', auditId);
      const result = await getOpeningMeetingAttendees(auditId);
      console.log('Attendees result:', result);
      setEligibleAttendees(result.attendees || []);
      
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
    } finally {
      setLoadingAttendees(false);
    }
  }, [auditId, getOpeningMeetingAttendees]);

  // Load audit and program data
  useEffect(() => {
    const loadAuditData = async () => {
      if (!programId || !auditId) return;
      
      try {
        // Load program and audit data if not already loaded
        if (!program || program.id !== programId) {
          // Load program data
        }
        if (!audit || audit.id !== auditId) {
          // Load audit data
        }
      } catch (error) {
        console.error('Error loading audit data:', error);
      }
    };

    loadAuditData();
  }, [programId, auditId, program, audit]);

  // Load meeting data
  useEffect(() => {
    const loadMeetingData = async () => {
      if (!auditId) return;

      try {
        if (meetingId) {
          // Load specific meeting by ID
          await getOpeningMeetingById(meetingId);
        } else {
          // Check if opening meeting exists for this audit
          const result = await getOpeningMeetingByAudit(auditId);
          if (result && result.meeting) {
            // Update URL to include meetingId
            router.replace(`/audits/${programId}/${auditId}/opening-meeting?meetingId=${result.meeting.id}`);
          }
          // If no meeting exists, result will be null and we'll show the create meeting interface
          // This is normal behavior for new audits
        }
      } catch (error: any) {
        console.error('Error loading meeting data:', error);
        // Don't show error toast for normal "no meeting found" scenario
        if (!error.message?.includes('No opening meeting found')) {
          toast.error('Failed to load meeting data');
        }
      }
    };

    loadMeetingData();
  }, [auditId, meetingId, getOpeningMeetingById, getOpeningMeetingByAudit, router, programId]);

  // Sync local state with meeting data and fetch eligible attendees
  useEffect(() => {
    if (meeting) {
      setLocalNotes(meeting.notes || "");
      
      // Fetch eligible attendees if we don't have them yet
      if (eligibleAttendees.length === 0) {
        fetchEligibleAttendees();
      }
    }
  }, [meeting, fetchEligibleAttendees, eligibleAttendees]);

  // Fetch eligible attendees immediately when component loads
  useEffect(() => {
    if (auditId && eligibleAttendees.length === 0) {
      fetchEligibleAttendees();
    }
  }, [auditId, fetchEligibleAttendees, eligibleAttendees.length]);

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

    // Handle attendance update
  const handleUpdateAttendance = async (userId: string, present: boolean) => {
    if (!meeting) return;

    await executeWithPermission('Opening Meeting:update', async () => {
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

  // Handle agenda discussion update
  const handleUpdateAgendaDiscussed = async (agendaId: string, discussed: boolean) => {
    if (!meeting) return;

    await executeWithPermission('Opening Meeting:update', async () => {
      // Set individual loading state
      setUpdatingAgenda(prev => new Set(prev).add(agendaId));

      try {
        await updateAgendaDiscussed(agendaId, { discussed });
        toast.success('Agenda item updated successfully');
      } catch (error: any) {
        toast.error(error.message || 'Failed to update agenda item');
      } finally {
        // Clear individual loading state
        setUpdatingAgenda(prev => {
          const newSet = new Set(prev);
          newSet.delete(agendaId);
          return newSet;
        });
      }
    }, {
      successMessage: 'Agenda item updated successfully',
      errorMessage: 'Failed to update agenda item',
      permissionDeniedMessage: 'You do not have permission to update agenda items'
    });
  };

  // Handle create meeting
  const handleCreateMeeting = async () => {
    if (!auditId) return;

    await executeWithPermission('Opening Meeting:create', async () => {
      setCreating(true);
      try {
        const scheduledAtLocal = new Date().toISOString().slice(0, 16);
        const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Nairobi';

        const result = await createOpeningMeeting(auditId, {
          scheduledAtLocal,
          timeZone,
          notes: localNotes,
          venue: "Main Conference Room" // Default venue
        });

        toast.success('Opening meeting created successfully!');
        
        // Redirect to same page with meetingId in URL
        router.replace(`/audits/${programId}/${auditId}/opening-meeting?meetingId=${result.meeting.id}`);
      } catch (error: any) {
        toast.error(error.message || 'Failed to create opening meeting');
      } finally {
        setCreating(false);
      }
    }, {
      successMessage: 'Opening meeting created successfully!',
      errorMessage: 'Failed to create opening meeting',
      permissionDeniedMessage: 'You do not have permission to create opening meetings'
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

    await executeWithPermission('Opening Meeting:update', async () => {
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


  // Handle complete meeting (creates meeting if doesn't exist)
  const handleCompleteMeeting = async () => {
    if (!auditId) return;

    const permission = meeting ? 'Opening Meeting:update' : 'Opening Meeting:create';
    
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

        const createResult = await createOpeningMeeting(auditId, {
          scheduledAtLocal,
          timeZone,
          notes: localNotes,
          venue: "Main Conference Room"
        });
        
        console.log('Meeting created during completion:', createResult);
        meetingToComplete = createResult.meeting;
      }

      // Save all current data to the meeting
      if (meetingToComplete) {
        console.log('Saving all current data to meeting:', meetingToComplete.id);
        
        // Determine which attendance data to save
        const attendanceDataToSave = meeting ? meeting.attendances : localAttendance;
        
        // Save attendance data
        if (attendanceDataToSave.length > 0) {
          console.log('Saving attendance data:', attendanceDataToSave);
          const attendancePromises = attendanceDataToSave.map(async (attendance) => {
            try {
              await updateAttendance(meetingToComplete.id, {
                userId: attendance.userId,
                present: attendance.present,
                remarks: attendance.remarks
              });
              console.log('Successfully saved attendance for user:', attendance.userId, 'present:', attendance.present);
            } catch (error) {
              console.error('Error saving attendance for user:', attendance.userId, error);
              throw error; // Re-throw to stop the process if attendance fails
            }
          });
          
          // Wait for all attendance updates to complete
          await Promise.all(attendancePromises);
        }

        // Determine which agenda data to save
        const agendaDataToSave = meeting ? meeting.agendas : localAgendas;
        
        // Save agenda data
        if (agendaDataToSave.length > 0) {
          console.log('Saving agenda data:', agendaDataToSave);
          const agendaPromises = agendaDataToSave.map(async (agenda) => {
            // Only save agendas that have valid backend IDs (not temp- IDs)
            if (agenda.id && !agenda.id.startsWith('temp-')) {
              try {
                await updateAgendaDiscussed(agenda.id, {
                  discussed: agenda.discussed,
                  notes: agenda.notes
                });
                console.log('Successfully saved agenda:', agenda.id, 'discussed:', agenda.discussed);
              } catch (error) {
                console.error('Error saving agenda:', agenda.id, error);
                throw error;
              }
            } else {
              console.log('Skipping agenda with temp ID:', agenda.id);
            }
          });
          
          // Wait for all agenda updates to complete
          await Promise.all(agendaPromises);
        }
      }

      // Complete the meeting only if it's not already completed
      if (!meetingToComplete) {
        throw new Error('Failed to create or find meeting');
      }
      
      console.log('Completing meeting:', meetingToComplete.id);
      
      // Check if meeting is already completed
      if (meetingToComplete.status === 'COMPLETED') {
        console.log('Meeting is already completed, skipping completion step');
        toast.success('Meeting data updated successfully');
      } else {
        await completeMeeting(meetingToComplete.id);
        toast.success('Meeting completed successfully');
      }
      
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
      permissionDeniedMessage: meeting ? 'You do not have permission to update this meeting' : 'You do not have permission to create opening meetings'
    });
  };

  // Helper functions
  const isCurrentUser = (userId: string) => userId === user?.id;
  
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ACTIVE':
        return <Badge variant="default">In Progress</Badge>;
      case 'COMPLETED':
        return <Badge variant="outline">Completed</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const formatMeetingDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Calculate attendance stats
  const attendanceStats = useMemo(() => {
    if (meeting && meeting.attendances && Array.isArray(meeting.attendances)) {
      const total = eligibleAttendees.length;
      const present = meeting.attendances.filter(att => att && att.present).length;
      return { present, total };
    } else {
      // Use local attendance data if no meeting exists
      const total = eligibleAttendees.length;
      const present = localAttendance.filter(att => att.present).length;
      return { present, total };
    }
  }, [meeting, eligibleAttendees, localAttendance]);

  // Determine which data to display
  const agendasToDisplay = meeting?.agendas || localAgendas;
  const attendanceToDisplay = meeting?.attendances || eligibleAttendees;

  // Helper function to get attendee details
  const getAttendeeDetails = (attendee: any) => {
    if (meeting?.attendances) {
      // Meeting attendance has user details
      return {
        userId: attendee.userId,
        firstName: attendee.user?.firstName || '',
        lastName: attendee.user?.lastName || '',
        email: attendee.user?.email || '',
        present: attendee.present
      };
    } else {
      // Local attendance - find user details from eligibleAttendees
      const userDetails = eligibleAttendees.find(user => user.userId === attendee.userId);
      return {
        userId: attendee.userId,
        firstName: userDetails?.user?.firstName || userDetails?.firstName || '',
        lastName: userDetails?.user?.lastName || userDetails?.lastName || '',
        email: userDetails?.user?.email || userDetails?.email || '',
        present: attendee.present
      };
    }
  };

  // Helper function to get attendance status
  const getAttendanceStatus = (attendee: any) => {
    if (meeting?.attendances) {
      // For existing meetings, check attendance records
      const attendance = meeting.attendances.find(att => att.userId === attendee.userId);
      return attendance?.present || false;
    } else {
      // For new meetings, check local attendance
      const localAtt = localAttendance.find(att => att.userId === attendee.userId);
      return localAtt?.present || false;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">Loading opening meeting...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <Button onClick={clearError}>Try Again</Button>
        </div>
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
            <h1 className="text-3xl font-bold text-gray-900">Opening Meeting</h1>
            <p className="text-gray-600 mt-1">
              {audit?.auditProgram?.title} - Audit #{audit?.auditNo}
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          {meeting && getStatusBadge(meeting.status)}
          <Button
            onClick={handleCompleteMeeting}
            disabled={loading || completingMeeting}
          >
            {completingMeeting ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                {meeting?.status === 'COMPLETED' ? 'Updating...' : 'Completing...'}
              </>
            ) : (
              <>
                <CheckCircle className="h-4 w-4 mr-2" />
                {meeting?.status === 'COMPLETED' ? 'Update Meeting' : 'Complete Meeting'}
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Meeting Details */}
      <Tabs defaultValue="agenda" className="space-y-6">
        <TabsList>
          <TabsTrigger value="agenda">Agenda</TabsTrigger>
          <TabsTrigger value="attendance">Attendance</TabsTrigger>
          <TabsTrigger value="notes">Notes</TabsTrigger>
        </TabsList>

        {/* Agenda Tab */}
        <TabsContent value="agenda">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Meeting Agenda
                <span className="text-sm font-normal text-gray-500">
                  ({agendasToDisplay.filter(a => a.discussed).length}/{agendasToDisplay.length} Discussed)
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {agendasToDisplay.map((agenda) => (
                  <div key={agenda.id} className="flex items-start gap-4 p-4 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <Switch
                        checked={agenda.discussed}
                        onCheckedChange={(checked) => {
                          if (meeting && !agenda.id.startsWith('temp-')) {
                            handleUpdateAgendaDiscussed(agenda.id, checked);
                          } else {
                            handleLocalAgendaUpdate(agenda.id, checked);
                          }
                        }}
                      />
                      <span className="font-medium">{agenda.agendaText}</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Attendance Tab */}
        <TabsContent value="attendance">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Meeting Attendance
                <span className="text-sm font-normal text-gray-500">
                  ({attendanceStats.present}/{attendanceStats.total} Present)
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loadingAttendees ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin" />
                  <span className="ml-2">Loading attendees...</span>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {attendanceToDisplay.map((attendee) => {
                    const attendeeDetails = getAttendeeDetails(attendee);
                    const isPresent = getAttendanceStatus(attendee);
                    const isCurrentUserMember = isCurrentUser(attendeeDetails.userId);
                   const canToggle = true; // Always allow toggling - permission check will happen on action

                    return (
                      <div key={attendeeDetails.userId} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            <AvatarFallback>
                              {attendeeDetails.firstName?.charAt(0)}{attendeeDetails.lastName?.charAt(0)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium">
                              {attendeeDetails.firstName} {attendeeDetails.lastName}
                            </p>
                            <p className="text-sm text-gray-500">{attendeeDetails.email}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {canToggle ? (
                            <Switch
                              checked={isPresent}
                              onCheckedChange={(checked) => {
                                if (meeting) {
                                  handleUpdateAttendance(attendeeDetails.userId, checked);
                                } else {
                                  handleLocalAttendanceUpdate(attendeeDetails.userId, checked);
                                }
                              }}
                            />
                          ) : (
                            <div className="flex items-center gap-1">
                              {isPresent ? (
                                <CheckCircle className="h-4 w-4 text-green-600" />
                              ) : (
                                <Circle className="h-4 w-4 text-gray-400" />
                              )}
                            </div>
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
        <TabsContent value="notes">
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
                rows={6}
                className="w-full"
              />
              <div className="flex justify-end mt-4">
                <Button onClick={handleSaveNotes} disabled={saving}>
                  {saving ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Save Notes
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
} 