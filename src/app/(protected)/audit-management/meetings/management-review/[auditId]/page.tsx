'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { RichTextEditor } from '@/components/ui/RichTextEditor';
import { useAuthStore } from '@/store/authStore';
import { usePermissionCheck } from '@/hooks/usePermissionCheck';
import { 
  ArrowLeft, 
  Save, 
  Loader2, 
  Users, 
  FileText,
  Calendar,
  Clock,
  MapPin,
  AlertCircle,
  CheckCircle,
  Send
} from 'lucide-react';
import { toast } from 'sonner';
import { auditProgramService } from '@/api/auditProgramService';
import { managementReviewService, ManagementReviewInvitationStatus, ManagementReviewMinute, ManagementReviewMeeting, Attendance } from '@/api/managementReviewService';
import { Audit } from '@/types/audit';
import ManagementReviewInvitationModal from '@/components/meetings/ManagementReviewInvitationModal';

interface TeamMember {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
}

// Predefined management review minutes
const MANAGEMENT_REVIEW_AGENDAS = [
  { key: 'min_1', label: 'MIN 1: PRELIMINARIES', isRequired: true },
  { key: 'min_2', label: 'MIN 2: READING AND CONFIRMATION OF PREVIOUS MINUTES', isRequired: true },
  { key: 'min_3', label: 'MIN 3: MATTERS ARISING - FOLLOWUP ACTIONS FROM PREVIOUS MANAGEMENT REVIEW MEETING', isRequired: true },
  { key: 'min_6', label: 'MIN 6: CUSTOMER FEEDBACK', isRequired: true },
  { key: 'min_7', label: 'MIN 7: STATUS OF RISK AND CORRECTIVE ACTION', isRequired: true },
  { key: 'min_8', label: 'MIN 8: CHANGES THAT COULD AFFECT THE MANAGEMENT SYSTEM', isRequired: true },
  { key: 'min_9', label: 'MIN 9: RECOMMENDATIONS FOR IMPROVEMENT', isRequired: true },
  { key: 'min_10', label: 'MIN 10: AOB', isRequired: false }
];

export default function ManagementReviewMeetingPage() {
  const router = useRouter();
  const params = useParams();
  const { user, accessToken } = useAuthStore();
  const { hasPermission } = usePermissionCheck();
  const auditId = params?.auditId as string;

  // Permission states
  const [canViewManagementReview, setCanViewManagementReview] = useState<boolean | null>(null);
  const [canCreateManagementReview, setCanCreateManagementReview] = useState<boolean | null>(null);
  const [canUpdateManagementReview, setCanUpdateManagementReview] = useState<boolean | null>(null);

  // State
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showInvitationModal, setShowInvitationModal] = useState(false);
  const [audit, setAudit] = useState<Audit | null>(null);
  const [existingMeeting, setExistingMeeting] = useState<ManagementReviewMeeting | null>(null);
  const [invitationStatus, setInvitationStatus] = useState<ManagementReviewInvitationStatus | null>(null);
  const [eligibleAttendees, setEligibleAttendees] = useState<TeamMember[]>([]);
  const [selectedAttendees, setSelectedAttendees] = useState<Record<string, boolean>>({});
  const [agendaNotes, setAgendaNotes] = useState<Record<string, string>>(() =>
    Object.fromEntries(MANAGEMENT_REVIEW_AGENDAS.map(a => [a.key, '']))
  );
  const [discussedAgendas, setDiscussedAgendas] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(MANAGEMENT_REVIEW_AGENDAS.map(a => [a.key, false]))
  );
  const [notes, setNotes] = useState('');

  // Check permissions on mount
  useEffect(() => {
    checkPermissions();
  }, []);

  // Check permissions
  const checkPermissions = async () => {
    try {
      const [viewPermission, createPermission, updatePermission] = await Promise.all([
        hasPermission('managementReview:read'),
        hasPermission('managementReview:create'),
        hasPermission('managementReview:update')
      ]);
      
      setCanViewManagementReview(viewPermission);
      setCanCreateManagementReview(createPermission);
      setCanUpdateManagementReview(updatePermission);
    } catch (error) {
      console.error('Error checking permissions:', error);
      setCanViewManagementReview(false);
      setCanCreateManagementReview(false);
      setCanUpdateManagementReview(false);
    }
  };

  // Load initial data
  useEffect(() => {
    if (!auditId || !accessToken) return;
    
    const loadData = async () => {
      try {
        setLoading(true);
        
        // Load audit details
        const auditResponse = await auditProgramService.getAuditById(auditId, accessToken);
        setAudit(auditResponse.audit);
        
        // Check invitation status
        await fetchInvitationStatus();
        
        // Check for existing meeting
        const meetingResponse = await managementReviewService.getManagementReviewMeetingForAudit(auditId);
        console.log('🔍 Meeting response:', meetingResponse);
        if (meetingResponse.meeting) {
          console.log('🔍 Existing meeting found:', meetingResponse.meeting);
          setExistingMeeting(meetingResponse.meeting);
          setNotes(meetingResponse.meeting.notes || '');
          
          // Set attendance from existing meeting
          const attendanceMap: Record<string, boolean> = {};
          meetingResponse.meeting.attendances?.forEach(att => {
            console.log('🔍 Processing attendance:', att.userId, 'present:', att.present);
            attendanceMap[att.userId] = att.present;
          });
          console.log('🔍 Final attendance map:', attendanceMap);
          setSelectedAttendees(attendanceMap);
          
          // Set agenda notes and discussed status from existing meeting
          if (meetingResponse.meeting.minutes && meetingResponse.meeting.minutes.length > 0) {
            const notesMap: Record<string, string> = {};
            const discussedMap: Record<string, boolean> = {};
            
            meetingResponse.meeting.minutes.forEach((minute: any, index: number) => {
              const agendaKey = MANAGEMENT_REVIEW_AGENDAS[index]?.key;
              console.log('🔍 Processing minute:', minute.title, 'discussed:', minute.discussed, 'agendaKey:', agendaKey);
              if (agendaKey) {
                notesMap[agendaKey] = minute.notes || '';
                discussedMap[agendaKey] = minute.discussed || false;
              }
            });
            
            console.log('🔍 Final notes map:', notesMap);
            console.log('🔍 Final discussed map:', discussedMap);
            setAgendaNotes(notesMap);
            setDiscussedAgendas(discussedMap);
          }
        }
        
        // Load eligible attendees
        const attendeesResponse = await managementReviewService.getUsersWithPermission();
        console.log('📋 Loaded eligible attendees:', attendeesResponse);
        setEligibleAttendees(attendeesResponse.users || []);
        
        // Initialize selectedAttendees for new attendees if no existing meeting
        if (!meetingResponse.meeting && attendeesResponse.users && attendeesResponse.users.length > 0) {
          const initialAttendance: Record<string, boolean> = {};
          attendeesResponse.users.forEach(user => {
            initialAttendance[user.id] = false; // Default to absent
          });
          setSelectedAttendees(initialAttendance);
        }
        
    } catch (error) {
        console.error('Failed to load management review data:', error);
        toast.error('Failed to load management review data');
    } finally {
      setLoading(false);
    }
  };

    loadData();
  }, [auditId, accessToken]);

  // Handle invitation sent from modal
  const handleInvitationSent = () => {
    fetchInvitationStatus();
  };

  // Fetch invitation status
  const fetchInvitationStatus = async () => {
    try {
      const response = await managementReviewService.checkInvitationStatus(auditId);
      setInvitationStatus(response.data);
    } catch (error) {
      console.error('Error fetching invitation status:', error);
    }
  };

  // Create or update meeting
  const handleSaveMeeting = async () => {
    if (!auditId || !accessToken) return;

    if (existingMeeting && canUpdateManagementReview !== true) {
      toast.error('You don\'t have permission to update Management Review meetings');
      return;
    }

    if (!existingMeeting && canCreateManagementReview !== true) {
      toast.error('You don\'t have permission to create Management Review meetings');
      return;
    }

    try {
      setSaving(true);
      
      const attendances: Record<string, boolean> = {};
      Object.keys(selectedAttendees).forEach(userId => {
        attendances[userId] = selectedAttendees[userId];
      });

      // Prepare minutes data
      const minutes = MANAGEMENT_REVIEW_AGENDAS.map((agenda, index) => ({
        title: agenda.label,
        order: index + 1,
        notes: agendaNotes[agenda.key] || '',
        discussed: discussedAgendas[agenda.key] || false
      }));

      console.log('🔍 Saving meeting with data:', {
        attendances,
        minutes: minutes.map(m => ({ title: m.title, discussed: m.discussed })),
        agendaNotes,
        discussedAgendas
      });

      if (existingMeeting) {
        // Update existing meeting
        await managementReviewService.updateManagementReviewMeeting(existingMeeting.id, {
          notes,
          attendances,
          minutes
        });
        toast.success('Management Review meeting updated successfully');
      } else {
        // Create new meeting
        await managementReviewService.createManagementReviewMeeting({
          auditId,
          notes,
          attendances,
          minutes
        });
        toast.success('Management Review meeting created successfully');
        
        // Route back to meetings page after creation
        router.push('/meetings');
        return;
      }
      
      // Reload meeting data for updates
      const meetingResponse = await managementReviewService.getManagementReviewMeetingForAudit(auditId);
      if (meetingResponse.meeting) {
        setExistingMeeting(meetingResponse.meeting);
      }
      
    } catch (error) {
      console.error('Failed to save meeting:', error);
      toast.error('Failed to save meeting');
    } finally {
      setSaving(false);
    }
  };

  // Update agenda notes
  const handleAgendaNoteChange = (agendaKey: string, notes: string) => {
    setAgendaNotes(prev => ({
      ...prev,
      [agendaKey]: notes
    }));
  };

  // Update discussed status
  const handleDiscussedChange = (agendaKey: string, discussed: boolean) => {
    setDiscussedAgendas(prev => ({
      ...prev,
      [agendaKey]: discussed
    }));
  };

  // Toggle attendance
  const handleAttendanceToggle = (userId: string) => {
    setSelectedAttendees(prev => ({
      ...prev,
      [userId]: !prev[userId]
    }));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">Loading Management Review...</span>
      </div>
    );
  }

  if (canViewManagementReview === false) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold mb-2">Access Denied</h2>
          <p className="text-gray-600">You don't have permission to view Management Review meetings.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              onClick={() => router.back()}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
            <div>
            <h1 className="text-2xl font-bold">Management Review Meeting</h1>
            {audit && (
              <p className="text-gray-600">
                Audit #{audit.auditNo} - {audit.auditProgram?.title}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {invitationStatus && (
            <Badge variant={invitationStatus?.invitationSent ? "default" : "secondary"}>
              {invitationStatus?.invitationSent ? "Invitation Sent" : "Not Sent"}
            </Badge>
          )}
                  </div>
                </div>

      {/* Invitation Section - Only show if no existing meeting */}
      {!existingMeeting && canCreateManagementReview === true && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Send className="h-5 w-5" />
              Management Review Invitation
            </CardTitle>
          </CardHeader>
          <CardContent>
            {invitationStatus?.invitationSent ? (
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <CheckCircle className="h-4 w-4 text-green-600" />
                Invitation Sent
                {invitationStatus.invitationSentAt && (
                  <span className="text-xs">
                    ({new Date(invitationStatus.invitationSentAt).toLocaleDateString()})
                  </span>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-gray-600">
                  Send invitations to eligible participants before creating the meeting.
                </p>
                <Button
                  onClick={() => setShowInvitationModal(true)}
                  className="flex items-center gap-2"
                >
                  <Send className="h-4 w-4" />
                  Send Invitation
                </Button>
              </div>
            )}
            </CardContent>
          </Card>
        )}

      {/* Meeting Details */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5" />
            Meeting Details
                  </CardTitle>
                </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="notes">Meeting Notes</Label>
            <textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full mt-1 p-3 border rounded-md min-h-[100px]"
              placeholder="Enter meeting notes..."
            />
                    </div>
                </CardContent>
              </Card>

      {/* Attendance Section */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
            Attendance ({Object.keys(selectedAttendees).filter(id => selectedAttendees[id]).length} present)
                </CardTitle>
              </CardHeader>
              <CardContent>
          {eligibleAttendees.length === 0 ? (
            <div className="text-center py-8">
              <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No eligible attendees found</p>
              <p className="text-sm text-gray-500 mt-2">
                Users with Management Review permissions will appear here
              </p>
                           </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {eligibleAttendees.map((attendee) => (
                <div key={attendee.id} className="flex items-center justify-between p-3 border rounded-md">
                  <div className="flex-1">
                    <div className="font-medium">
                      {attendee.firstName} {attendee.lastName}
                         </div>
                    <div className="text-sm text-gray-600">{attendee.email}</div>
                           </div>
                  <div className="flex items-center gap-2">
                         <Button
                      variant={selectedAttendees[attendee.id] ? "default" : "outline"}
                           size="sm"
                      onClick={() => handleAttendanceToggle(attendee.id)}
                      className={selectedAttendees[attendee.id] ? "bg-green-600 hover:bg-green-700" : ""}
                    >
                      {selectedAttendees[attendee.id] ? "Present" : "Mark Present"}
                         </Button>
                         <Button
                      variant={!selectedAttendees[attendee.id] ? "destructive" : "outline"}
                           size="sm"
                      onClick={() => handleAttendanceToggle(attendee.id)}
                      className={!selectedAttendees[attendee.id] ? "bg-red-600 hover:bg-red-700" : ""}
                    >
                      {!selectedAttendees[attendee.id] ? "Absent" : "Mark Absent"}
                         </Button>
                       </div>
                     </div>
                   ))}
                     </div>
                   )}
              </CardContent>
            </Card>

      {/* Minutes Section */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Meeting Minutes
                </CardTitle>
              </CardHeader>
        <CardContent className="space-y-6">
          {MANAGEMENT_REVIEW_AGENDAS.map((agenda, index) => {
            const agendaKey = agenda.key;
            const discussed = discussedAgendas[agendaKey] || false;
            return (
              <div key={agendaKey} className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-medium">
                      {index + 1}
                    </div>
                    <h3 className="font-semibold text-gray-900">{agenda.label}</h3>
                  </div>
                  <div className="flex items-center gap-3">
                    {agenda.isRequired && (
                      <Badge variant="destructive" className="text-xs">
                        Required
                      </Badge>
                    )}
                    <Badge 
                      variant={discussed ? "default" : "secondary"}
                      className={discussed ? "bg-green-600 text-white" : ""}
                    >
                      {discussed ? "Discussed" : "Pending"}
                    </Badge>
                </div>
                </div>
                
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Button
                      variant={discussed ? "default" : "outline"}
                      size="sm"
                      onClick={() => handleDiscussedChange(agendaKey, !discussed)}
                      className={discussed ? "bg-green-600 hover:bg-green-700" : ""}
                    >
                      {discussed ? "✓ Discussed" : "Mark as Discussed"}
                    </Button>
                    <Button
                      variant={!discussed ? "secondary" : "outline"}
                      size="sm"
                      onClick={() => handleDiscussedChange(agendaKey, !discussed)}
                    >
                      {!discussed ? "Pending" : "Mark as Pending"}
                    </Button>
                  </div>
                  
                  <div className="mt-4">
                    <Label className="block text-sm font-medium text-gray-700 mb-2">
                      Notes & Minutes:
                    </Label>
                    <RichTextEditor
                      value={agendaNotes[agendaKey] || ''}
                      onChange={(value) => handleAgendaNoteChange(agendaKey, value)}
                      placeholder={`Enter notes for ${agenda.label.toLowerCase()}...`}
                    />
                  </div>
                </div>
                
                {index < MANAGEMENT_REVIEW_AGENDAS.length - 1 && <Separator />}
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Action Buttons */}
      <div className="flex justify-end gap-3">
        <Button 
          variant="outline" 
          onClick={() => router.push('/meetings')}
        >
          Back to Meetings
        </Button>
        {(existingMeeting ? canUpdateManagementReview === true : canCreateManagementReview === true) && (
                  <Button
                    onClick={handleSaveMeeting}
                    disabled={saving}
            className="flex items-center gap-2"
                  >
                    {saving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
            {existingMeeting ? 'Update Meeting' : 'Create Meeting'}
                  </Button>
        )}
      </div>

        {/* Management Review Invitation Modal */}
      {audit && (
          <ManagementReviewInvitationModal
            isOpen={showInvitationModal}
            onClose={() => setShowInvitationModal(false)}
            audit={audit}
            onInvitationSent={handleInvitationSent}
          />
        )}
    </div>
  );
} 