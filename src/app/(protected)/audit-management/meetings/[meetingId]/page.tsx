'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { Loader2, Calendar, Users, FileText, ArrowLeft, CheckCircle, Play, AlertCircle, Plus, Trash2, Edit3, Mail } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { AgendaRichTextEditor } from '@/components/ui/agenda-rich-text-editor';
import { openingMeetingAgendas } from '@/constants/openingMeetingAgendas';
import { closingMeetingAgendas } from '@/constants/closingMeetingAgendas';
import { MANAGEMENT_REVIEW_AGENDAS } from '@/constants/managementReviewAgendas';
import OpeningMeetingMigration from '@/components/OpeningMeetingMigration';

interface Meeting {
  id: string;
  type: 'PLANNING' | 'OPENING' | 'CLOSING' | 'MANAGEMENT_REVIEW';
  status: 'UPCOMING' | 'ACTIVE' | 'COMPLETED';
  scheduledAt: string;
  notes?: string;
  venue?: string;
  audit: {
    id: string;
    auditNo: number;
    type: string;
    auditProgram: {
      id: string;
      title: string;
    };
    teamMembers: Array<{
      userId: string;
      role: string;
      user: {
        id: string;
        firstName: string;
        lastName: string;
      };
    }>;
  };
  createdBy: {
    id: string;
    firstName: string;
    lastName: string;
  };
  attendances: Array<{
    id: string;
    userId: string;
    present: boolean;
    remarks?: string;
    user: {
      id: string;
      firstName: string;
      lastName: string;
    };
  }>;
  agendas: Array<{
    id: string;
    agendaText: string;
    order: number;
    discussed: boolean;
    notes?: string;
  }>;
  userRole: string;
  isTeamLeader: boolean;
  isTeamMember: boolean;
}

export default function MeetingPage() {
  const params = useParams();
  const router = useRouter();
  const { user, accessToken } = useAuthStore();
  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [localNotes, setLocalNotes] = useState('');
  const [localAttendance, setLocalAttendance] = useState<Record<string, boolean>>({});
  const [localAgendas, setLocalAgendas] = useState<any[]>([]);
  const [editingAgendaId, setEditingAgendaId] = useState<string | null>(null);
  const [newAgendaContent, setNewAgendaContent] = useState('');
  const [agendaNotes, setAgendaNotes] = useState<Record<string, string>>({});
  const [discussedAgendas, setDiscussedAgendas] = useState<Record<string, boolean>>({});
  const [completingMeeting, setCompletingMeeting] = useState(false);
  const [sendingInvitations, setSendingInvitations] = useState(false);
  const [deletingMeeting, setDeletingMeeting] = useState(false);

  const meetingId = params?.meetingId as string;

  useEffect(() => {
    if (meetingId && accessToken) {
      fetchMeeting();
    }
  }, [meetingId, accessToken]);

  useEffect(() => {
    if (meeting) {
      setLocalNotes(meeting.notes || '');
      
      // Initialize attendance from meeting data
      const attendanceMap: Record<string, boolean> = {};
      meeting.attendances.forEach(att => {
        attendanceMap[att.userId] = att.present;
      });
      setLocalAttendance(attendanceMap);

      // Initialize agendas
      setLocalAgendas(meeting.agendas.map(agenda => ({
        ...agenda,
        isLocal: false
      })));

      // Initialize discussed agendas
        const discussedMap: Record<string, boolean> = {};
        meeting.agendas.forEach(agenda => {
          discussedMap[agenda.id] = agenda.discussed;
        });
        setDiscussedAgendas(discussedMap);
    }
  }, [meeting]);

  const fetchMeeting = async () => {
    try {
      setLoading(true);
      
      // First, try to fetch the meeting to determine its type
      const response = await fetch(`/api/meetings/${meetingId}`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to fetch meeting');
      }

      const data = await response.json();
      const meetingData = data.data;

      // Check if this is an opening meeting
      if (meetingData.type === 'OPENING') {
        // Check if this opening meeting exists in the new system
        try {
          const newSystemResponse = await fetch(`/api/audits/${meetingData.audit.id}/opening-meeting`, {
            headers: {
              'Authorization': `Bearer ${accessToken}`,
              'Content-Type': 'application/json',
            },
          });

          if (newSystemResponse.ok) {
            // Opening meeting exists in new system - redirect to new page
            const programId = meetingData.audit.auditProgram.id;
            const auditId = meetingData.audit.id;
            router.replace(`/audits/${programId}/${auditId}/opening-meeting?meetingId=${meetingId}`);
            return;
          } else {
            // Opening meeting doesn't exist in new system - continue with old system
            console.log('Opening meeting not found in new system, using existing system');
            setMeeting(meetingData);
          }
        } catch (error) {
          // Error checking new system - continue with old system
          console.log('Error checking new system, using existing system:', error);
          setMeeting(meetingData);
        }
      } else {
        // For other meeting types, continue with the existing logic
        setMeeting(meetingData);
      }
    } catch (error: any) {
      console.error('Error fetching meeting:', error);
      toast.error(error.message || 'Failed to fetch meeting');
      router.push('/audit-management/meetings');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveNotes = async () => {
    if (!meeting) return;
    
    setSaving(true);
    try {
      const response = await fetch(`/api/meetings/${meetingId}/notes`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ notes: localNotes }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to update notes');
      }

      toast.success('Meeting notes updated successfully');
      await fetchMeeting();
    } catch (error: any) {
      console.error('Error updating notes:', error);
      toast.error(error.message || 'Failed to update notes');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateAttendance = async (userId: string, present: boolean) => {
    if (!meeting) return;
    
    try {
      const response = await fetch(`/api/meetings/${meetingId}/attendance`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          userId, 
          present,
          remarks: userId === user?.id ? 
            (present ? "Self-registered as present" : "Self-registered as absent") : 
            undefined
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to update attendance');
      }

      setLocalAttendance(prev => ({ ...prev, [userId]: present }));
      toast.success('Attendance updated successfully');
    } catch (error: any) {
      console.error('Error updating attendance:', error);
      toast.error(error.message || 'Failed to update attendance');
    }
  };

  const handleUpdateAgendaDiscussed = async (agendaId: string, discussed: boolean) => {
    if (!meeting) return;
    
    try {
      const response = await fetch(`/api/meetings/agenda/${agendaId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ discussed }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to update agenda');
      }

      setDiscussedAgendas(prev => ({ ...prev, [agendaId]: discussed }));
      toast.success('Agenda status updated successfully');
    } catch (error: any) {
      console.error('Error updating agenda:', error);
      toast.error(error.message || 'Failed to update agenda');
    }
  };

  const handleUpdateAgendaNotes = async (agendaId: string, notes: string) => {
    if (!meeting) return;
    
    try {
      const response = await fetch(`/api/meetings/agenda/${agendaId}/notes`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ notes }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to update agenda notes');
      }

      setAgendaNotes(prev => ({ ...prev, [agendaId]: notes }));
      toast.success('Agenda notes updated successfully');
    } catch (error: any) {
      console.error('Error updating agenda notes:', error);
      toast.error(error.message || 'Failed to update agenda notes');
    }
  };

  // Planning Meeting specific functions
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

  const handleEditAgendaLocal = (id: string, newText: string) => {
    setLocalAgendas(prev => prev.map(a => a.id === id ? { ...a, agendaText: newText } : a));
    setEditingAgendaId(null);
  };

  const handleDeleteAgendaLocal = (id: string) => {
    setLocalAgendas(prev => prev.filter(a => a.id !== id));
  };

  const startEditingAgenda = (id: string) => {
    setEditingAgendaId(id);
  };

  const cancelEditingAgenda = () => {
    setEditingAgendaId(null);
  };

  const handleCompleteMeeting = async () => {
    if (!meeting) return;
    
    setCompletingMeeting(true);
    try {
      const response = await fetch(`/api/meetings/${meetingId}/complete`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'COMPLETED' }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to complete meeting');
      }

      toast.success('Meeting completed successfully!');
      router.push('/audit-management/meetings');
    } catch (error: any) {
      console.error('Error completing meeting:', error);
      toast.error(error.message || 'Failed to complete meeting');
    } finally {
      setCompletingMeeting(false);
    }
  };

  const handleSendInvitations = async () => {
    if (!meeting) return;
    
    setSendingInvitations(true);
    try {
      const response = await fetch(`/api/meetings/${meetingId}/send-invitations`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to send invitations');
      }

      const data = await response.json();
      toast.success(data.message || 'Invitations sent successfully!');
    } catch (error: any) {
      console.error('Error sending invitations:', error);
      toast.error(error.message || 'Failed to send invitations');
    } finally {
      setSendingInvitations(false);
    }
  };

  const handleDeleteMeeting = async () => {
    if (!meeting) return;
    
    if (!confirm('Are you sure you want to delete this meeting? This action cannot be undone.')) {
      return;
    }
    
    setDeletingMeeting(true);
    try {
      const response = await fetch(`/api/meetings/${meetingId}/delete`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to delete meeting');
      }

      toast.success('Meeting deleted successfully!');
      router.push('/audit-management/meetings');
    } catch (error: any) {
      console.error('Error deleting meeting:', error);
      toast.error(error.message || 'Failed to delete meeting');
    } finally {
      setDeletingMeeting(false);
    }
  };

  const getMeetingTypeIcon = (type: string) => {
    switch (type) {
      case 'PLANNING':
        return <Calendar className="h-5 w-5 text-blue-600" />;
      case 'OPENING':
        return <Play className="h-5 w-5 text-green-600" />;
      case 'CLOSING':
        return <CheckCircle className="h-5 w-5 text-purple-600" />;
      case 'MANAGEMENT_REVIEW':
        return <AlertCircle className="h-5 w-5 text-orange-600" />;
      default:
        return <Calendar className="h-5 w-5 text-gray-600" />;
    }
  };

  const getMeetingTypeBadge = (type: string) => {
    const colors = {
      PLANNING: 'bg-blue-100 text-blue-800 border-blue-200',
      OPENING: 'bg-green-100 text-green-800 border-green-200',
      CLOSING: 'bg-purple-100 text-purple-800 border-purple-200',
      MANAGEMENT_REVIEW: 'bg-orange-100 text-orange-800 border-orange-200'
    };

    return (
      <Badge className={colors[type as keyof typeof colors] || 'bg-gray-100 text-gray-800 border-gray-200'}>
        {type.replace('_', ' ')}
      </Badge>
    );
  };

  const getStatusBadge = (status: string) => {
    const colors = {
      UPCOMING: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      ACTIVE: 'bg-blue-100 text-blue-800 border-blue-200',
      COMPLETED: 'bg-green-100 text-green-800 border-green-200'
    };

    return (
      <Badge className={colors[status as keyof typeof colors] || 'bg-gray-100 text-gray-800 border-gray-200'}>
        {status}
      </Badge>
    );
  };

  const formatMeetingDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getPredefinedAgendas = () => {
    switch (meeting?.type) {
      case 'OPENING':
        return openingMeetingAgendas;
      case 'CLOSING':
        return closingMeetingAgendas;
      case 'MANAGEMENT_REVIEW':
        return MANAGEMENT_REVIEW_AGENDAS;
      default:
        return [];
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-center h-64">
            <div className="flex items-center space-x-2">
              <Loader2 className="h-8 w-8 animate-spin text-gray-500" />
              <span className="text-lg text-gray-600">Loading meeting...</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!meeting) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-4xl mx-auto">
          <div className="text-center py-12">
            <h2 className="text-xl font-semibold text-gray-800 mb-2">Meeting Not Found</h2>
            <p className="text-gray-600 mb-4">
              The meeting you're looking for doesn't exist or you don't have permission to view it.
            </p>
            <Button onClick={() => router.push('/audit-management/meetings')} variant="outline">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Meetings
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const isCurrentUser = (userId: string) => userId === user?.id;
  const canEditNotes = meeting.isTeamLeader;
  const canEditAttendance = meeting.isTeamLeader || isCurrentUser;
  const canEditAgendas = meeting.isTeamLeader;

  const presentCount = Object.values(localAttendance).filter(Boolean).length;
  const totalCount = meeting.audit.teamMembers.length;

  const predefinedAgendas = getPredefinedAgendas();

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <Button 
            onClick={() => router.push('/audit-management/meetings')} 
            variant="outline" 
            className="mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Meetings
          </Button>
          
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <div className="flex items-start justify-between mb-4">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  {getMeetingTypeIcon(meeting.type)}
                  <h1 className="text-2xl font-bold text-gray-900">
                    {meeting.type.replace('_', ' ')} Meeting
                  </h1>
                  {getMeetingTypeBadge(meeting.type)}
                  {getStatusBadge(meeting.status)}
                </div>
                <p className="text-gray-600">
                  Audit #{meeting.audit.auditNo} - {meeting.audit.auditProgram.title}
                </p>
                <p className="text-sm text-gray-500">
                  {meeting.audit.type.replace('_', ' ')} • Created by {meeting.createdBy.firstName} {meeting.createdBy.lastName}
                </p>
              </div>
              <div className="text-right space-y-2">
                <p className="text-sm text-gray-500">Scheduled for</p>
                <p className="font-medium">{formatMeetingDate(meeting.scheduledAt)}</p>
                
                {meeting.isTeamLeader && (
                  <div className="flex flex-col gap-2">
                    {/* Send Invitations Button - Only for Management Review */}
                    {meeting.type === 'MANAGEMENT_REVIEW' && (
                      <Button
                        onClick={handleSendInvitations}
                        disabled={sendingInvitations}
                        variant="outline"
                        className="bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200"
                      >
                        {sendingInvitations ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Sending...
                          </>
                        ) : (
                          <>
                            <Mail className="h-4 w-4 mr-2" />
                            Send Invitations
                          </>
                        )}
                      </Button>
                    )}
                    
                    {/* Complete Meeting Button */}
                    {meeting.status !== 'COMPLETED' && (
                      <Button
                        onClick={handleCompleteMeeting}
                        disabled={completingMeeting}
                        className="bg-green-600 hover:bg-green-700 text-white"
                      >
                        {completingMeeting ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Completing...
                          </>
                        ) : (
                          <>
                            <CheckCircle className="h-4 w-4 mr-2" />
                            Complete Meeting
                          </>
                        )}
                      </Button>
                    )}
                    
                    {/* Delete Meeting Button */}
                    <Button
                      onClick={handleDeleteMeeting}
                      disabled={deletingMeeting}
                      variant="outline"
                      className="bg-red-50 hover:bg-red-100 text-red-700 border-red-200"
                    >
                      {deletingMeeting ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Deleting...
                        </>
                      ) : (
                        <>
                          <Trash2 className="h-4 w-4 mr-2" />
                          Delete Meeting
                        </>
                      )}
                    </Button>
                  </div>
                )}
              </div>
            </div>
            
            {meeting.venue && (
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Calendar className="h-4 w-4" />
                <span>Venue: {meeting.venue}</span>
              </div>
            )}
          </div>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4 mb-6">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="attendance">Attendance</TabsTrigger>
            <TabsTrigger value="agenda">Agenda</TabsTrigger>
            <TabsTrigger value="notes">Notes</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            {/* Migration Component for Opening Meetings */}
            {meeting.type === 'OPENING' && (
              <OpeningMeetingMigration 
                meeting={meeting}
                accessToken={accessToken ?? ''}
                onMigrationComplete={(newMeetingId) => {
                  // Redirect to the new opening meeting page after migration
                  const programId = meeting.audit.auditProgram.id;
                  const auditId = meeting.audit.id;
                  router.replace(`/audits/${programId}/${auditId}/opening-meeting?meetingId=${newMeetingId}`);
                }}
              />
            )}
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-gray-600">Meeting Status</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-gray-900">{meeting.status}</div>
                  <p className="text-sm text-gray-500 mt-1">
                    {meeting.status === 'UPCOMING' && 'Meeting is scheduled'}
                    {meeting.status === 'ACTIVE' && 'Meeting is in progress'}
                    {meeting.status === 'COMPLETED' && 'Meeting has been completed'}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-gray-600">Attendance</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-gray-900">{presentCount}/{totalCount}</div>
                  <p className="text-sm text-gray-500 mt-1">Team members present</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-gray-600">Agenda Items</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-gray-900">{localAgendas.length}</div>
                  <p className="text-sm text-gray-500 mt-1">Items to discuss</p>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Team Members
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {meeting.audit.teamMembers.map((member) => (
                    <div key={member.userId} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                      <Avatar>
                        <AvatarFallback>
                          {member.user.firstName[0]}{member.user.lastName[0]}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <div className="font-medium">
                          {member.user.firstName} {member.user.lastName}
                          {isCurrentUser(member.userId) && <span className="ml-2 text-xs text-blue-600">(You)</span>}
                        </div>
                        <div className="text-xs text-gray-500">{member.role.replace('_', ' ')}</div>
                      </div>
                      {localAttendance[member.userId] !== undefined && (
                        <Badge variant={localAttendance[member.userId] ? "default" : "secondary"}>
                          {localAttendance[member.userId] ? 'Present' : 'Absent'}
                        </Badge>
                      )}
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
                  Attendance Record
                  <span className="text-sm font-normal text-gray-500">
                    ({presentCount}/{totalCount} Present)
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {meeting.audit.teamMembers.map((member) => {
                    const isCurrentUserMember = isCurrentUser(member.userId);
                    const canToggle = canEditAttendance && (meeting.isTeamLeader || isCurrentUserMember);
                    
                    return (
                      <div key={member.userId} className={`flex items-center gap-4 p-4 rounded-lg border transition-colors ${
                        isCurrentUserMember ? 'bg-blue-50 border-blue-200' : 'bg-gray-50'
                      }`}>
                        <Avatar>
                          <AvatarFallback>
                            {member.user.firstName[0]}{member.user.lastName[0]}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                          <div className="font-medium">
                            {member.user.firstName} {member.user.lastName}
                            {isCurrentUserMember && <span className="ml-2 text-xs text-blue-600">(You)</span>}
                          </div>
                          <div className="text-xs text-gray-500">{member.role.replace('_', ' ')}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={!!localAttendance[member.userId]}
                            disabled={!canToggle}
                            onCheckedChange={(checked) => {
                              if (canToggle) {
                                handleUpdateAttendance(member.userId, checked);
                              }
                            }}
                          />
                          <span className="text-sm text-gray-600">
                            {localAttendance[member.userId] ? 'Present' : 'Absent'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
                
                {!canEditAttendance && (
                  <div className="mt-4 p-3 bg-gray-50 border border-gray-200 rounded-lg">
                    <p className="text-sm text-gray-600">
                      Only team leaders can modify attendance records. Contact your team leader to update attendance.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Agenda Tab */}
          <TabsContent value="agenda" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Meeting Agenda
                  {meeting.type === 'PLANNING' && !canEditAgendas && (
                    <span className="text-sm font-normal text-gray-500">(Managed by Team Leader)</span>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {/* Planning Meeting - Custom Agendas */}
                {meeting.type === 'PLANNING' && (
                  <>
                    {localAgendas.length > 0 ? (
                      <div className="space-y-4">
                        {localAgendas.map((agenda: any, idx: number) => (
                          <div key={agenda.id} className="flex items-start gap-4 p-4 bg-gray-50 border border-gray-200 rounded-lg">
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
                                    editable={canEditAgendas}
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
                            {canEditAgendas && editingAgendaId !== agenda.id && (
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
                        {canEditAgendas && (
                          <div className="text-xs">Add agenda items below to structure the meeting</div>
                        )}
                      </div>
                    )}
                    
                    {canEditAgendas && (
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
                  </>
                )}

                {/* Opening/Closing Meetings - Predefined Agendas */}
                {(meeting.type === 'OPENING' || meeting.type === 'CLOSING') && (
                  <div className="space-y-4">
                    {(predefinedAgendas as string[]).map((agenda, index) => {
                      const existingAgenda = localAgendas.find(a => a.agendaText === agenda);
                      const isDiscussed = existingAgenda?.discussed || false;
                      
                      return (
                        <div key={index} className="flex items-center gap-4 p-4 bg-gray-50 border border-gray-200 rounded-lg">
                          <div className="flex-shrink-0 w-8 h-8 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-medium">
                            {index + 1}
                          </div>
                          <div className="flex-1">
                            <div className="font-medium text-gray-900 mb-2">{agenda}</div>
                            <div className="flex items-center gap-2">
                              <Switch
                                checked={isDiscussed}
                                disabled={!canEditAgendas}
                                onCheckedChange={(checked) => {
                                  if (canEditAgendas && existingAgenda) {
                                    handleUpdateAgendaDiscussed(existingAgenda.id, checked);
                                  }
                                }}
                              />
                              <span className="text-sm text-gray-600">
                                {isDiscussed ? 'Discussed' : 'Pending'}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Management Review - Rich Text Editor for Each Agenda */}
                {meeting.type === 'MANAGEMENT_REVIEW' && (
                  <div className="space-y-6">
                    {(predefinedAgendas as any[]).map((agenda) => {
                      const existingAgenda = localAgendas.find(a => a.agendaText === agenda.label);
                      const isDiscussed = existingAgenda?.discussed || false;
                      const notes = agendaNotes[existingAgenda?.id || ''] || '';
                      
                      return (
                        <div key={agenda.key} className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
                          <div className="flex items-center justify-between mb-4">
                            <h4 className="font-medium text-gray-900">{agenda.label}</h4>
                            <div className="flex items-center gap-2">
                              <Switch
                                checked={isDiscussed}
                                disabled={!canEditAgendas}
                                onCheckedChange={(checked) => {
                                  if (canEditAgendas && existingAgenda) {
                                    handleUpdateAgendaDiscussed(existingAgenda.id, checked);
                                  }
                                }}
                              />
                              <span className="text-sm text-gray-600">
                                {isDiscussed ? 'Discussed' : 'Pending'}
                              </span>
                            </div>
                          </div>
                          
                          {canEditAgendas ? (
                            <div className="space-y-3">
                              <AgendaRichTextEditor
                                value={notes}
                                onChange={(content) => {
                                  if (existingAgenda) {
                                    handleUpdateAgendaNotes(existingAgenda.id, content);
                                  }
                                }}
                                placeholder={`Add notes for ${agenda.label}...`}
                                editable={true}
                                compact={false}
                              />
                            </div>
                          ) : (
                            <div className="p-3 bg-white border border-gray-200 rounded-lg">
                              {notes ? (
                                <div className="text-sm text-gray-700" dangerouslySetInnerHTML={{ __html: notes }} />
                              ) : (
                                <p className="text-sm text-gray-500 italic">No notes added yet.</p>
                              )}
                            </div>
                          )}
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
                  {!canEditNotes && (
                    <span className="text-sm font-normal text-gray-500">(Read-only)</span>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {canEditNotes ? (
                  <div className="space-y-4">
                    <Textarea
                      value={localNotes}
                      onChange={(e) => setLocalNotes(e.target.value)}
                      placeholder="Add meeting notes, key decisions, action items..."
                      className="min-h-[200px]"
                      maxLength={2000}
                    />
                    <div className="flex items-center justify-between">
                      <div className="text-xs text-gray-400">{localNotes.length}/2000 characters</div>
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
                  </div>
                ) : (
                  <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg min-h-[200px]">
                    {localNotes ? (
                      <p className="text-sm text-gray-700 whitespace-pre-wrap">{localNotes}</p>
                    ) : (
                      <p className="text-sm text-gray-500 italic">
                        No meeting notes added yet. The team leader will update this section.
                      </p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
} 