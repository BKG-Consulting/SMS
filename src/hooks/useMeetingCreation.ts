import { useState, useEffect } from 'react';
import { toast } from "sonner";
import { useAuth } from "@/context/auth-context";
import { usePermissionAction } from "@/hooks/usePermissionAction";
import { auditProgramService } from "@/api/auditProgramService";
import { buildApiUrl } from "@/config/api";
import { 
  createOpeningMeetingUserDriven,
  createClosingMeetingUserDriven,
  getDefaultOpeningAgendas,
  getDefaultClosingAgendas,
  formatAttendanceForAPI,
  formatAgendasForAPI,
  type MeetingAttendance,
  type MeetingAgenda
} from "@/api/optimizedMeetingService";
import { openingMeetingService } from "@/api/openingMeetingService";
import { closingMeetingService } from "@/api/closingMeetingService";
import { planningMeetingService } from "@/api/planningMeetingService";

interface Attendee {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  present: boolean;
}

interface AgendaItem {
  agendaText: string;
  order: number;
  discussed: boolean;
  notes?: string;
}

interface MeetingFormData {
  selectedProgramId: string;
  selectedAuditId: string;
  meetingType: string;
  notes: string;
  attendees: Attendee[];
  agendas: AgendaItem[];
  newAgendaText: string;
}

interface ExistingMeeting {
  id: string;
  status: string;
  createdAt: string;
  createdBy: {
    firstName: string;
    lastName: string;
  };
}

interface FullMeetingData {
  id: string;
  auditId: string;
  scheduledAt: string;
  createdById: string;
  notes?: string;
  status: string;
  createdAt: string;
  audit: {
    id: string;
    auditNo: number;
    type: string;
    auditProgram: {
      id: string;
      title: string;
      status: string;
    };
  };
  createdBy: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  agendas: Array<{
    id: string;
    agendaText: string;
    order: number;
    discussed: boolean;
    notes?: string;
  }>;
  attendances: Array<{
    id: string;
    userId: string;
    present: boolean;
    remarks?: string;
    user: {
      id: string;
      firstName: string;
      lastName: string;
      email: string;
    };
  }>;
}



export function useMeetingCreation() {
  const { user, token } = useAuth();
  const { executeWithPermission } = usePermissionAction();
  
  // State
  const [loading, setLoading] = useState(false);
  const [loadingAuditPrograms, setLoadingAuditPrograms] = useState(false);
  const [loadingAttendees, setLoadingAttendees] = useState(false);
  const [loadingAgendas, setLoadingAgendas] = useState(false);
  const [checkingExistingMeeting, setCheckingExistingMeeting] = useState(false);
  const [auditPrograms, setAuditPrograms] = useState<any[]>([]);
  const [existingMeeting, setExistingMeeting] = useState<ExistingMeeting | null>(null);
  const [fullMeetingData, setFullMeetingData] = useState<FullMeetingData | null>(null);
  const [formData, setFormData] = useState<MeetingFormData>({
    selectedProgramId: '',
    selectedAuditId: '',
    meetingType: '',
    notes: '',
    attendees: [],
    agendas: [],
    newAgendaText: ''
  });

  // Load audit programs on mount
  useEffect(() => {
    if (token) {
      fetchAuditPrograms();
    }
  }, [token]);

  // Check for existing meeting when audit and meeting type are selected
  useEffect(() => {
    if (formData.selectedAuditId && formData.meetingType && token) {
      checkExistingMeeting();
    } else {
      setExistingMeeting(null);
      setFullMeetingData(null);
    }
  }, [formData.selectedAuditId, formData.meetingType, token]);

  // Load attendees and agendas when audit/meeting type changes (only if no existing meeting)
  useEffect(() => {
    if (formData.selectedAuditId && formData.meetingType && token && !existingMeeting) {
      loadAttendees();
      loadAgendas();
    }
  }, [formData.selectedAuditId, formData.meetingType, token, existingMeeting]);

  const fetchAuditPrograms = async () => {
    if (!token) return;
    
    setLoadingAuditPrograms(true);
    try {
      const response = await auditProgramService.getAuditPrograms({
        includeAudits: true,
        includeCreator: false
      });
      setAuditPrograms(response.data);
    } catch (error) {
      console.error('Failed to fetch audit programs:', error);
      toast.error('Failed to load audit programs');
    } finally {
      setLoadingAuditPrograms(false);
    }
  };

  const loadAttendees = async () => {
    if (!formData.selectedAuditId || !formData.meetingType || !token) return;

    setLoadingAttendees(true);
    try {
      let eligibleAttendees: Attendee[] = [];

      if (formData.meetingType === 'PLANNING') {
        // For planning meetings, use audit team members
        const selectedProgram = auditPrograms.find(p => p.id === formData.selectedProgramId);
        const selectedAudit = selectedProgram?.audits?.find((a: any) => a.id === formData.selectedAuditId);
        
        if (selectedAudit?.teamMembers) {
          eligibleAttendees = selectedAudit.teamMembers.map((member: any) => ({
            id: member.userId,
            firstName: member.user.firstName,
            lastName: member.user.lastName,
            email: member.user.email,
            present: false
          }));
        }
      } else if (formData.meetingType === 'OPENING') {
        // Use existing opening meeting service to get eligible attendees
        const response = await openingMeetingService.getOpeningMeetingAttendees(formData.selectedAuditId, token);
        eligibleAttendees = response.attendees?.map((attendee: any) => ({
          id: attendee.userId || attendee.user.id,
          firstName: attendee.user.firstName,
          lastName: attendee.user.lastName,
          email: attendee.user.email,
          present: false
        })) || [];
      } else if (formData.meetingType === 'CLOSING') {
        // Use existing closing meeting service to get eligible attendees
        const response = await closingMeetingService.getClosingMeetingAttendees(formData.selectedAuditId, token);
        eligibleAttendees = response.attendees?.map((attendee: any) => ({
          id: attendee.userId || attendee.user.id,
          firstName: attendee.user.firstName,
          lastName: attendee.user.lastName,
          email: attendee.user.email,
          present: false
        })) || [];
      }

      setFormData(prev => ({ ...prev, attendees: eligibleAttendees }));
    } catch (error) {
      console.error('Failed to load attendees:', error);
      toast.error('Failed to load attendees');
      setFormData(prev => ({ ...prev, attendees: [] }));
    } finally {
      setLoadingAttendees(false);
    }
  };

  const loadAgendas = async () => {
    if (!formData.selectedAuditId || !formData.meetingType || !token) return;

    setLoadingAgendas(true);
    try {
      let defaultAgendas: AgendaItem[] = [];

      if (formData.meetingType === 'OPENING') {
        const response = await getDefaultOpeningAgendas(formData.selectedAuditId, token);
        defaultAgendas = response.agendas?.map((agenda: any, index: number) => ({
          agendaText: agenda.agendaText,
          order: agenda.order || index + 1,
          discussed: agenda.discussed || false,
          notes: agenda.notes || null
        })) || [];
      } else if (formData.meetingType === 'CLOSING') {
        const response = await getDefaultClosingAgendas(formData.selectedAuditId, token);
        defaultAgendas = response.agendas?.map((agenda: any, index: number) => ({
          agendaText: agenda.agendaText,
          order: agenda.order || index + 1,
          discussed: agenda.discussed || false,
          notes: agenda.notes || null
        })) || [];
      }
      // For PLANNING meetings, start with empty agendas (user will add manually)

      setFormData(prev => ({ ...prev, agendas: defaultAgendas }));
    } catch (error) {
      console.error('Failed to load agendas:', error);
      toast.error('Failed to load agendas');
      setFormData(prev => ({ ...prev, agendas: [] }));
    } finally {
      setLoadingAgendas(false);
    }
  };

  const checkExistingMeeting = async () => {
    if (!formData.selectedAuditId || !formData.meetingType || !token) return;

    setCheckingExistingMeeting(true);
    try {
      let existingMeetingData = null;
      let fullMeetingDataResult = null;

      if (formData.meetingType === 'OPENING') {
        const result = await openingMeetingService.getOpeningMeetingByAudit(formData.selectedAuditId, token);
        if (result && result.meeting) {
          existingMeetingData = {
            id: result.meeting.id,
            status: result.meeting.status,
            createdAt: result.meeting.createdAt,
            createdBy: result.meeting.createdBy
          };
          fullMeetingDataResult = result.meeting;
        }
      } else if (formData.meetingType === 'CLOSING') {
        const result = await closingMeetingService.getClosingMeetingByAudit(formData.selectedAuditId, token);
        if (result && result.meeting) {
          existingMeetingData = {
            id: result.meeting.id,
            status: result.meeting.status,
            createdAt: result.meeting.createdAt,
            createdBy: result.meeting.createdBy
          };
          fullMeetingDataResult = result.meeting;
        }
      } else if (formData.meetingType === 'PLANNING') {
        const result = await planningMeetingService.getPlanningMeetingForAudit(formData.selectedAuditId);
        if (result && result.meeting) {
          existingMeetingData = {
            id: result.meeting.id,
            status: result.meeting.status,
            createdAt: result.meeting.createdAt,
            createdBy: result.meeting.createdBy || { firstName: 'Unknown', lastName: 'User' }
          };
          // Transform planning meeting data to match FullMeetingData interface
          fullMeetingDataResult = {
            id: result.meeting.id,
            auditId: result.meeting.auditId,
            scheduledAt: result.meeting.scheduledAt,
            createdById: result.meeting.createdById,
            notes: result.meeting.notes || '',
            status: result.meeting.status,
            createdAt: result.meeting.createdAt,
            audit: {
              id: result.meeting.audit?.id || '',
              auditNo: parseInt(result.meeting.audit?.auditNo || '0'),
              type: result.meeting.audit?.type || '',
              auditProgram: {
                id: result.meeting.audit?.auditProgram?.id || '',
                title: result.meeting.audit?.auditProgram?.title || '',
                status: 'ACTIVE' // Default status for planning meetings
              }
            },
            createdBy: result.meeting.createdBy || { id: '', firstName: 'Unknown', lastName: 'User', email: '' },
            agendas: (result.meeting.agendas || []).map(agenda => ({
              id: agenda.id,
              agendaText: agenda.agendaText,
              order: agenda.order,
              discussed: agenda.discussed || false,
              notes: agenda.notes
            })),
            attendances: (result.meeting.attendances || []).map(attendance => ({
              id: attendance.id,
              userId: attendance.userId,
              present: attendance.present,
              remarks: attendance.remarks,
              user: attendance.user || { id: '', firstName: 'Unknown', lastName: 'User', email: '' }
            }))
          };
        }
      }

      setExistingMeeting(existingMeetingData);
      setFullMeetingData(fullMeetingDataResult);

      if (existingMeetingData) {
        const statusText = existingMeetingData.status === 'COMPLETED' ? 'completed' : 'already exists';
        const creatorName = `${existingMeetingData.createdBy.firstName} ${existingMeetingData.createdBy.lastName}`;
        const createdDate = new Date(existingMeetingData.createdAt).toLocaleDateString();
        
        toast.info(
          `A ${formData.meetingType.toLowerCase()} meeting ${statusText} for this audit. Created by ${creatorName} on ${createdDate}.`,
          { duration: 5000 }
        );
      }
    } catch (error) {
      console.error('Failed to check existing meeting:', error);
      // Don't show error toast for this check, just log it
    } finally {
      setCheckingExistingMeeting(false);
    }
  };

  // Form update handlers
  const updateFormData = (updates: Partial<MeetingFormData>) => {
    setFormData(prev => ({ ...prev, ...updates }));
  };

  const handleToggleAttendance = (attendeeId: string) => {
    setFormData(prev => ({
      ...prev,
      attendees: prev.attendees.map(attendee => 
        attendee.id === attendeeId 
          ? { ...attendee, present: !attendee.present }
          : attendee
      )
    }));
  };

  const handleToggleAgendaDiscussed = (index: number) => {
    setFormData(prev => ({
      ...prev,
      agendas: prev.agendas.map((agenda, i) => 
        i === index 
          ? { ...agenda, discussed: !agenda.discussed }
          : agenda
      )
    }));
  };

  const handleAddAgenda = () => {
    if (!formData.newAgendaText.trim()) return;
    
    const newAgenda: AgendaItem = {
      agendaText: formData.newAgendaText.trim(),
      order: formData.agendas.length + 1,
      discussed: false
    };
    
    setFormData(prev => ({
      ...prev,
      agendas: [...prev.agendas, newAgenda],
      newAgendaText: ''
    }));
  };

  const handleRemoveAgenda = (index: number) => {
    setFormData(prev => ({
      ...prev,
      agendas: prev.agendas.filter((_, i) => i !== index)
    }));
  };



  const handleSaveMeeting = async (onSuccess: () => void) => {
    if (!formData.selectedAuditId || !formData.meetingType || formData.attendees.length === 0) {
      toast.error('Please fill in all required fields');
      return;
    }

    const saveMeeting = async () => {
      setLoading(true);
      try {
        const meetingData = {
          scheduledAtLocal: new Date().toISOString(),
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          notes: formData.notes || '',
          attendance: formatAttendanceForAPI(formData.attendees),
          agendas: formatAgendasForAPI(formData.agendas)
        };

        if (!token) {
          throw new Error('No authentication token available');
        }

        let result;
        if (formData.meetingType === 'OPENING') {
          result = await createOpeningMeetingUserDriven(formData.selectedAuditId!, meetingData, token);
        } else if (formData.meetingType === 'CLOSING') {
          result = await createClosingMeetingUserDriven(formData.selectedAuditId!, meetingData, token);
        } else if (formData.meetingType === 'PLANNING') {
          // Use the planning meeting creation endpoint
          const response = await fetch(buildApiUrl(`/api/audits/${formData.selectedAuditId}/planning-meetings`), {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(meetingData),
          });

          if (!response.ok) {
            throw new Error('Failed to create planning meeting');
          }

          result = await response.json();
        } else {
          throw new Error(`Unsupported meeting type: ${formData.meetingType}`);
        }

        toast.success('Meeting created successfully!');
        onSuccess();
      } catch (error: any) {
        console.error('Failed to create meeting:', error);
        toast.error(error.message || 'Failed to create meeting');
      } finally {
        setLoading(false);
      }
    };

    // Determine permission based on meeting type
    let permission: string;
    if (formData.meetingType === 'OPENING') {
      permission = 'Opening Meeting:create';
    } else if (formData.meetingType === 'CLOSING') {
      permission = 'Closing Meeting:create';
    } else if (formData.meetingType === 'PLANNING') {
      permission = 'meeting:create';
    } else {
      toast.error('Invalid meeting type');
      return;
    }

    await executeWithPermission(permission, saveMeeting, {
      successMessage: 'Meeting created successfully!',
      errorMessage: 'Failed to create meeting',
      permissionDeniedMessage: 'You do not have permission to create this type of meeting'
    });
  };

  return {
    // State
    loading,
    loadingAuditPrograms,
    loadingAttendees,
    loadingAgendas,
    checkingExistingMeeting,
    auditPrograms,
    existingMeeting,
    fullMeetingData,
    formData,
    
    // Actions
    updateFormData,
    handleToggleAttendance,
    handleToggleAgendaDiscussed,
    handleAddAgenda,
    handleRemoveAgenda,
    handleSaveMeeting
  };
} 