'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { RichTextEditor } from '@/components/ui/RichTextEditor';
import { useAuthStore } from '@/store/authStore';
import { usePermissions } from '@/context/permission-context';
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
import { managementReviewService, ManagementReviewInvitationStatus } from '@/api/managementReviewService';
import { Audit } from '@/types/audit';
import ManagementReviewInvitationModal from '@/components/meetings/ManagementReviewInvitationModal';

interface TeamMember {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
}

interface ManagementReviewMinute {
  id: string;
  title: string;
  order: number;
  notes: string;
}

interface Attendance {
  userId: string;
  present: boolean;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
}

interface ManagementReviewMeeting {
  id: string;
  auditId: string;
  notes: string;
  minutes?: ManagementReviewMinute[];
  attendances?: Attendance[];
  createdAt: string;
  createdBy: {
    id: string;
    firstName: string;
    lastName: string;
  };
}

// Predefined management review minutes
const MANAGEMENT_REVIEW_MINUTES = [
  { title: 'MIN 1: PRELIMINARIES', order: 1 },
  { title: 'MIN 2: READING AND CONFIRMATION OF PREVIOUS MINUTES', order: 2 },
  { title: 'MIN 3: MATTERS ARISING - FOLLOWUP ACTIONS FROM PREVIOUS MANAGEMENT REVIEW MEETING', order: 3 },
  { title: 'MIN 4: RESULTS OF AUDIT', order: 4 },
  { title: 'MIN 5: CUSTOMER FEEDBACK', order: 5 },
  { title: 'MIN 6: PROCESS PERFORMANCE AND PRODUCT CONFORMITY', order: 6 },
  { title: 'MIN 7: STATUS OF PREVENTIVE AND CORRECTIVE ACTION', order: 7 },
  { title: 'MIN 8: CHANGES THAT COULD AFFECT THE QUALITY MANAGEMENT SYSTEM', order: 8 },
  { title: 'MIN 9: RECOMMENDATIONS FOR IMPROVEMENT', order: 9 },
  { title: 'MIN 10: ANY OTHER BUSINESS (AOB)', order: 10 }
];

export default function ManagementReviewMeetingPage() {
  const router = useRouter();
  const params = useParams();
  const { user, accessToken } = useAuthStore();
  const { hasPermission } = usePermissions();
  const auditId = params?.auditId as string;

  // Check permissions
  const canViewManagementReview = hasPermission('managementReview:view');
  const canCreateManagementReview = hasPermission('managementReview:create');
  const canUpdateManagementReview = hasPermission('managementReview:update');

  // Debug permissions
  console.log('🔐 Management Review Permissions:', {
    canViewManagementReview,
    canCreateManagementReview,
    canUpdateManagementReview,
    userId: user?.id
  });

  const [audit, setAudit] = useState<Audit | null>(null);
  const [existingMeeting, setExistingMeeting] = useState<ManagementReviewMeeting | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [minutes, setMinutes] = useState<ManagementReviewMinute[]>([]);
  const [attendances, setAttendances] = useState<Record<string, boolean>>({});
  const [notes, setNotes] = useState('');
  const [invitationStatus, setInvitationStatus] = useState<ManagementReviewInvitationStatus | null>(null);
  const [showInvitationModal, setShowInvitationModal] = useState(false);
  const [invitedUsers, setInvitedUsers] = useState<any[]>([]);

  useEffect(() => {
    if (auditId) {
      console.log('🔄 Loading management review page for audit:', auditId);
      fetchAuditDetails();
      fetchExistingMeeting();
      fetchInvitationStatus();
    }
  }, [auditId]);

  // Fetch invited users after audit details are loaded
  useEffect(() => {
    if (audit) {
      fetchInvitedUsers();
    }
  }, [audit]);

  const fetchAuditDetails = async () => {
    try {
      const result = await auditProgramService.getAuditById(auditId);
      setAudit(result.audit);
    } catch (error) {
      console.error('Error fetching audit details:', error);
      toast.error('Failed to fetch audit details');
    }
  };

  const fetchInvitedUsers = async () => {
    try {
      console.log('🔍 Fetching users with managementReview:view permission');
      // Use the configured API instance instead of direct fetch
      const { api } = await import('@/api/authService');
      const response = await api.get('/management-review/management-review/users-with-permission');
      
      if (response.data && response.data.data && response.data.data.users) {
        setInvitedUsers(response.data.data.users);
        console.log('✅ Fetched invited users:', response.data.data.users);
      } else {
        console.error('❌ Invalid response format:', response.data);
        setInvitedUsers([]);
        toast.error('Failed to fetch invited users. Invalid response format.');
      }
    } catch (error: any) {
      console.error('❌ Error fetching invited users:', error);
      console.error('❌ Error response:', error.response?.data);
      setInvitedUsers([]);
      toast.error('Failed to fetch invited users. Please check your connection and try again.');
    }
  };

  const fetchExistingMeeting = async () => {
    try {
      console.log('🔍 Fetching existing meeting for audit:', auditId);
      const result = await managementReviewService.getManagementReviewMeetingForAudit(auditId);
      console.log('📋 Fetch result:', result);
      
      if (result.meeting) {
        setExistingMeeting(result.meeting);
        setNotes(result.meeting.notes || '');
        
        // Set existing minutes
        if (result.meeting.minutes && result.meeting.minutes.length > 0) {
          setMinutes(result.meeting.minutes);
        } else {
          // Initialize with predefined minutes
          const initialMinutes = MANAGEMENT_REVIEW_MINUTES.map(minute => ({
            id: `temp-${minute.order}`,
            title: minute.title,
            order: minute.order,
            notes: ''
          }));
          setMinutes(initialMinutes);
        }

        // Set existing attendance
        const existingAttendance: Record<string, boolean> = {};
        result.meeting.attendances?.forEach((att) => {
          existingAttendance[att.userId] = att.present;
        });
        setAttendances(existingAttendance);
        
        console.log('✅ Loaded existing meeting data:', {
          meetingId: result.meeting.id,
          minutesCount: result.meeting.minutes?.length || 0,
          attendanceCount: result.meeting.attendances?.length || 0,
          attendanceData: result.meeting.attendances
        });
      } else {
        // Initialize with predefined minutes for new meeting
        const initialMinutes = MANAGEMENT_REVIEW_MINUTES.map(minute => ({
          id: `temp-${minute.order}`,
          title: minute.title,
          order: minute.order,
          notes: ''
        }));
        setMinutes(initialMinutes);
        
        // Initialize attendance as empty (not marked as present by default)
        setAttendances({});
      }
    } catch (error) {
      console.error('Error fetching existing meeting:', error);
      // Initialize with predefined minutes even if fetch fails
      const initialMinutes = MANAGEMENT_REVIEW_MINUTES.map(minute => ({
        id: `temp-${minute.order}`,
        title: minute.title,
        order: minute.order,
        notes: ''
      }));
      setMinutes(initialMinutes);
      
      // Initialize attendance as empty
      setAttendances({});
    } finally {
      setLoading(false);
    }
  };

  const fetchInvitationStatus = async () => {
    try {
      const response = await managementReviewService.checkInvitationStatus(auditId);
      setInvitationStatus(response.data);
    } catch (error) {
      console.error('Error fetching invitation status:', error);
      // Don't show error toast as this is not critical
    }
  };

  const handleSaveMeeting = async () => {
    if (!audit || !accessToken) return;

    // Check permissions before saving
    if (existingMeeting && !canUpdateManagementReview) {
      toast.error('You don\'t have permission to update management review meetings');
      return;
    }

    if (!existingMeeting && !canCreateManagementReview) {
      toast.error('You don\'t have permission to create management review meetings');
      return;
    }

    try {
      setSaving(true);

      if (existingMeeting) {
        // Update existing meeting
        await managementReviewService.updateManagementReviewMeeting(existingMeeting.id, { notes });
        
        // Update minutes
        for (const minute of minutes) {
          if (minute.id.startsWith('temp-')) {
            // Create new minute
            await managementReviewService.createMinuteItem(existingMeeting.id, {
              title: minute.title,
              order: minute.order,
              notes: minute.notes
            });
          } else {
            // Update existing minute
            await managementReviewService.updateMinuteItem(minute.id, {
              notes: minute.notes
            });
          }
        }

        // Update attendance for all invited users
        for (const user of invitedUsers) {
          const present = attendances[user.id] || false;
          await managementReviewService.updateAttendance(existingMeeting.id, user.id, present);
        }

        toast.success('Management review meeting updated successfully');
      } else {
        // Create new meeting with all data
        const result = await managementReviewService.createManagementReviewMeeting({
          auditId,
          notes,
          attendances,
          minutes
        });

        console.log('✅ Meeting created successfully:', result.meeting.id);

        toast.success('Management review meeting created successfully');
      }

      // Refresh the page to show updated data
      window.location.reload();
    } catch (error: any) {
      console.error('Error saving meeting:', error);
      toast.error(error.message || 'Failed to save management review meeting');
    } finally {
      setSaving(false);
    }
  };

  const handleMinuteChange = (minuteId: string, notes: string) => {
    setMinutes(prev => prev.map(minute => 
      minute.id === minuteId ? { ...minute, notes } : minute
    ));
  };

  const handleAttendanceChange = (userId: string, present: boolean) => {
    console.log('🎯 Attendance change:', { userId, present, canCreateManagementReview, canUpdateManagementReview });
    setAttendances(prev => ({
      ...prev,
      [userId]: present
    }));
  };

  const handleInvitationSent = () => {
    // Refresh invitation status after sending
    fetchInvitationStatus();
    setShowInvitationModal(false);
  };

  // Check if user has permission to view management review meetings
  if (!canViewManagementReview) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-4xl mx-auto">
          <Card>
            <CardContent className="pt-6">
              <div className="text-center py-8">
                <h2 className="text-xl font-semibold text-gray-800 mb-2">Access Denied</h2>
                <p className="text-gray-600 mb-4">
                  You don't have permission to view management review meetings.
                </p>
                <p className="text-sm text-gray-500 mb-4">
                  Required permission: managementReview:view
                </p>
                <Button onClick={() => router.back()} variant="outline">
                  Go Back
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-4xl mx-auto">
          <Card>
            <CardContent className="pt-6">
              <div className="text-center py-8">
                <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
                <p className="text-gray-600">Loading management review meeting...</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (!audit) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-4xl mx-auto">
          <Card>
            <CardContent className="pt-6">
              <div className="text-center py-8">
                <h2 className="text-xl font-semibold text-gray-800 mb-2">Audit Not Found</h2>
                <p className="text-gray-600 mb-4">
                  The audit you're looking for doesn't exist or you don't have access to it.
                </p>
                <Button onClick={() => router.back()} variant="outline">
                  Go Back
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.back()}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Management Review Meeting</h1>
              <p className="text-gray-600">
                {audit.auditProgram?.title} - {audit.type.replace(/_/g, ' ')}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {invitationStatus?.invitationSent && (
              <Badge variant="outline" className="text-green-700 border-green-700">
                <CheckCircle className="h-3 w-3 mr-1" />
                Invitation Sent
              </Badge>
            )}
            <Badge variant={existingMeeting ? "default" : "secondary"}>
              {existingMeeting ? "Meeting Created" : "Draft"}
            </Badge>
          </div>
        </div>

        {/* Invitation Status Alert */}
        {!invitationStatus?.invitationSent && canCreateManagementReview && (
          <Card className="border-orange-200 bg-orange-50">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <AlertCircle className="h-5 w-5 text-orange-600" />
                  <div>
                    <h3 className="font-semibold text-orange-800">Invitation Required</h3>
                    <p className="text-sm text-orange-700">
                      Management review invitations must be sent before creating the meeting.
                    </p>
                  </div>
                </div>
                <Button
                  onClick={() => setShowInvitationModal(true)}
                  className="bg-orange-600 hover:bg-orange-700 text-white"
                >
                  <Send className="h-4 w-4 mr-2" />
                  Send Invitation
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Conditional Content - Only show if invitation sent or user has permission */}
        {(invitationStatus?.invitationSent || canCreateManagementReview) ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Content - Minutes */}
            <div className="lg:col-span-2 space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    Meeting Minutes
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {minutes.map((minute, index) => (
                    <div key={minute.id} className="space-y-3">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-gray-900">{minute.title}</h3>
                      </div>
                      <RichTextEditor
                        value={minute.notes}
                        onChange={(value) => handleMinuteChange(minute.id, value)}
                        placeholder={`Enter notes for ${minute.title.toLowerCase()}...`}
                      />
                      {index < minutes.length - 1 && <Separator />}
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>

          {/* Sidebar - Attendance and Actions */}
          <div className="space-y-6">
            {/* Attendance */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Invited Attendees
                </CardTitle>
              </CardHeader>
              <CardContent>
                                 <div className="space-y-3">
                   {invitedUsers.map((user) => (
                     <div key={user.id} className="flex items-center justify-between p-3 border rounded-lg">
                       <div className="flex items-center space-x-3">
                         <div className="flex-shrink-0">
                           <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center">
                             <span className="text-sm font-medium text-gray-700">
                               {user.firstName.charAt(0)}{user.lastName.charAt(0)}
                             </span>
                           </div>
                         </div>
                         <div>
                           <div className="text-sm font-medium text-gray-900">
                             {user.firstName} {user.lastName}
                           </div>
                           <div className="text-xs text-gray-500">
                             {user.email}
                           </div>
                         </div>
                       </div>
                       
                       <div className="flex items-center space-x-2">
                         <Button
                           size="sm"
                           variant={attendances[user.id] === true ? "default" : "outline"}
                           onClick={() => {
                             console.log('🎯 Present button clicked for user:', user.id);
                             handleAttendanceChange(user.id, true);
                           }}
                           disabled={!canCreateManagementReview && !canUpdateManagementReview}
                           className="h-8 px-3 text-xs"
                         >
                           <CheckCircle className="h-3 w-3 mr-1" />
                           Present
                         </Button>
                         <Button
                           size="sm"
                           variant={attendances[user.id] === false ? "destructive" : "outline"}
                           onClick={() => {
                             console.log('🎯 Absent button clicked for user:', user.id);
                             handleAttendanceChange(user.id, false);
                           }}
                           disabled={!canCreateManagementReview && !canUpdateManagementReview}
                           className="h-8 px-3 text-xs"
                         >
                           <AlertCircle className="h-3 w-3 mr-1" />
                           Absent
                         </Button>
                       </div>
                     </div>
                   ))}
                   {invitedUsers.length === 0 && (
                     <div className="text-center py-4">
                       <p className="text-sm text-gray-500 mb-2">No management review attendees found</p>
                       <p className="text-xs text-gray-400">
                         Users must have 'managementReview:view' permission to be eligible for management review meetings
                       </p>
                     </div>
                   )}
                   
                   {/* Attendance Summary */}
                   {invitedUsers.length > 0 && (
                     <div className="mt-4 pt-4 border-t">
                       <div className="flex items-center justify-between text-sm">
                         <span className="text-gray-600">Attendance Summary:</span>
                         <div className="flex items-center space-x-4">
                           <div className="flex items-center space-x-1">
                             <CheckCircle className="h-4 w-4 text-green-600" />
                             <span className="text-green-600 font-medium">
                               {Object.values(attendances).filter(present => present === true).length} Present
                             </span>
                           </div>
                           <div className="flex items-center space-x-1">
                             <AlertCircle className="h-4 w-4 text-red-600" />
                             <span className="text-red-600 font-medium">
                               {Object.values(attendances).filter(present => present === false).length} Absent
                             </span>
                           </div>
                           <div className="flex items-center space-x-1">
                             <span className="text-gray-500">
                               {invitedUsers.length - Object.keys(attendances).length} Not Marked
                             </span>
                           </div>
                         </div>
                       </div>
                     </div>
                   )}
                 </div>
              </CardContent>
            </Card>

            {/* Meeting Details */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  Meeting Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-2 text-sm">
                  <Clock className="h-4 w-4 text-gray-500" />
                  <span className="text-gray-600">
                    {audit.managementReviewDateFrom && audit.managementReviewDateTo ? (
                      <>
                        {new Date(audit.managementReviewDateFrom).toLocaleDateString()} - 
                        {new Date(audit.managementReviewDateTo).toLocaleDateString()}
                      </>
                    ) : (
                      'Date not set'
                    )}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <MapPin className="h-4 w-4 text-gray-500" />
                  <span className="text-gray-600">Management Review Meeting</span>
                </div>
              </CardContent>
            </Card>

            {/* Save Button */}
            <Card>
              <CardContent className="pt-6">
                {existingMeeting && !canUpdateManagementReview ? (
                  <div className="text-sm text-gray-500">
                    You don't have permission to update management review meetings.
                  </div>
                ) : !existingMeeting && !canCreateManagementReview ? (
                  <div className="text-sm text-gray-500">
                    You don't have permission to create management review meetings.
                  </div>
                ) : (
                  <Button
                    onClick={handleSaveMeeting}
                    disabled={saving}
                    className="w-full flex items-center gap-2"
                  >
                    {saving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    {existingMeeting ? 'Update Meeting' : 'Save Meeting'}
                  </Button>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
        ) : (
          // Show message when invitation not sent and user doesn't have permission
          <Card>
            <CardContent className="pt-6">
              <div className="text-center py-8">
                <AlertCircle className="h-12 w-12 text-orange-500 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-800 mb-2">Invitation Required</h3>
                <p className="text-gray-600 mb-4">
                  Management review invitations must be sent before accessing the meeting details.
                </p>
                <p className="text-sm text-gray-500">
                  Please contact your administrator to send the invitation.
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Management Review Invitation Modal */}
        {showInvitationModal && audit && (
          <ManagementReviewInvitationModal
            isOpen={showInvitationModal}
            onClose={() => setShowInvitationModal(false)}
            audit={audit}
            onInvitationSent={handleInvitationSent}
          />
        )}
      </div>
    </div>
  );
} 