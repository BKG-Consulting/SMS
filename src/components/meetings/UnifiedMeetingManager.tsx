"use client";

import { useState, useEffect, useCallback } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { 
  Users, 
  FileText, 
  Clock, 
  CheckCircle, 
  XCircle,
  Plus,
  Trash2,
  Save,
  Play,
  Square,
  Calendar,
  MapPin,
  Timer,
  AlertTriangle,
  TrendingUp,
  BarChart3,
  MessageSquare,
  Loader2,
  Target,
  CheckSquare,
  AlertCircle
} from "lucide-react";
import { toast } from "sonner";
import { useAuthStore } from "@/store/authStore";
import { useRouter } from "next/navigation";

interface Meeting {
  id: string;
  type: 'PLANNING' | 'OPENING' | 'CLOSING' | 'MANAGEMENT_REVIEW';
  title: string;
  description?: string;
  scheduledAt: string;
  duration?: number;
  venue?: string;
  status: 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'POSTPONED';
  notes?: string;
  createdBy: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  audit: {
    id: string;
    auditNo: string;
    type: string;
    teamMembers: Array<{
      user: { id: string; firstName: string; lastName: string; email: string };
      role: string;
    }>;
  };
  attendances: Array<{
    id: string;
    userId: string;
    present: boolean;
    remarks?: string;
    joinedAt?: string;
    user: {
      id: string;
      firstName: string;
      lastName: string;
      email: string;
    };
  }>;
  agendas: Array<{
    id: string;
    title: string;
    description?: string;
    order: number;
    discussed?: boolean;
    timeSpent?: number;
    notes?: string;
  }>;
  actions: Array<{
    id: string;
    title: string;
    description?: string;
    assignedToId?: string;
    dueDate?: string;
    priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
    status: 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'OVERDUE';
    completedAt?: string;
    notes?: string;
    assignedTo?: {
      id: string;
      firstName: string;
      lastName: string;
      email: string;
    };
    createdBy: {
      id: string;
      firstName: string;
      lastName: string;
    };
  }>;
}

interface UnifiedMeetingManagerProps {
  meetingId: string;
  auditId: string;
  programId: string;
  meeting?: Meeting;
  isTeamLeader?: boolean;
  onMeetingUpdate?: (meeting: Meeting) => void;
}

interface MeetingAnalytics {
  startTime?: Date;
  currentDuration: number;
  attendanceRate: number;
  agendaProgress: number;
  actionProgress: number;
  participationScore: number;
}

export default function UnifiedMeetingManager({
  meetingId,
  auditId,
  programId,
  meeting,
  isTeamLeader = false,
  onMeetingUpdate
}: UnifiedMeetingManagerProps) {
  const router = useRouter();
  const { accessToken } = useAuthStore();
  
  // State
  const [activeTab, setActiveTab] = useState("overview");
  const [isSaving, setIsSaving] = useState(false);
  const [showCompletionModal, setShowCompletionModal] = useState(false);
  const [meetingStarted, setMeetingStarted] = useState(false);
  const [analytics, setAnalytics] = useState<MeetingAnalytics>({
    currentDuration: 0,
    attendanceRate: 0,
    agendaProgress: 0,
    actionProgress: 0,
    participationScore: 0
  });

  // Local state for optimistic updates
  const [localAttendance, setLocalAttendance] = useState<Record<string, boolean>>({});
  const [localAgendas, setLocalAgendas] = useState<any[]>([]);
  const [localNotes, setLocalNotes] = useState("");
  const [localActions, setLocalActions] = useState<any[]>([]);

  // Initialize local state from props
  useEffect(() => {
    if (meeting) {
      // Initialize attendance
      const attendanceMap: Record<string, boolean> = {};
      meeting.attendances.forEach(att => {
        attendanceMap[att.userId] = att.present;
      });
      setLocalAttendance(attendanceMap);

      // Initialize agendas
      setLocalAgendas(meeting.agendas || []);

      // Initialize notes
      setLocalNotes(meeting.notes || "");

      // Initialize actions
      setLocalActions(meeting.actions || []);

      // Set meeting started state
      setMeetingStarted(meeting.status === 'IN_PROGRESS');

      // Calculate analytics
      calculateAnalytics(meeting);
    }
  }, [meeting]);

  // Calculate meeting analytics
  const calculateAnalytics = useCallback((meetingData: Meeting) => {
    if (!meetingData) return;

    const totalMembers = meetingData.audit.teamMembers.length;
    const presentMembers = meetingData.attendances.filter(att => att.present).length;
    const attendanceRate = totalMembers > 0 ? (presentMembers / totalMembers) * 100 : 0;

    const totalAgendas = meetingData.agendas.length;
    const discussedAgendas = meetingData.agendas.filter(agenda => agenda.discussed).length;
    const agendaProgress = totalAgendas > 0 ? (discussedAgendas / totalAgendas) * 100 : 0;

    const totalActions = meetingData.actions.length;
    const completedActions = meetingData.actions.filter(action => action.status === 'COMPLETED').length;
    const actionProgress = totalActions > 0 ? (completedActions / totalActions) * 100 : 0;

    setAnalytics({
      currentDuration: 0, // Will be calculated based on start time
      attendanceRate,
      agendaProgress,
      actionProgress,
      participationScore: (attendanceRate + agendaProgress + actionProgress) / 3
    });
  }, []);

  // Handle meeting start
  const handleStartMeeting = async () => {
    if (!meetingId || !accessToken) return;

    setIsSaving(true);
    try {
      const response = await fetch(`/api/audits/${auditId}/meetings/${meetingId}/start`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        setMeetingStarted(true);
        toast.success('Meeting started successfully');
        if (onMeetingUpdate) {
          const updatedMeeting = await response.json();
          onMeetingUpdate(updatedMeeting.data);
        }
      } else {
        throw new Error('Failed to start meeting');
      }
    } catch (error) {
      console.error('Error starting meeting:', error);
      toast.error('Failed to start meeting');
    } finally {
      setIsSaving(false);
    }
  };

  // Handle attendance change
  const handleAttendanceChange = (userId: string, present: boolean) => {
    setLocalAttendance(prev => ({ ...prev, [userId]: present }));
  };

  // Handle agenda discussion toggle
  const handleAgendaDiscussed = (agendaId: string, discussed: boolean) => {
    setLocalAgendas(prev => 
      prev.map(agenda => 
        agenda.id === agendaId ? { ...agenda, discussed } : agenda
      )
    );
  };

  // Handle action status change
  const handleActionStatusChange = (actionId: string, status: string) => {
    setLocalActions(prev => 
      prev.map(action => 
        action.id === actionId ? { ...action, status } : action
      )
    );
  };

  // Save all changes
  const handleSaveAll = async () => {
    if (!meetingId || !accessToken) return;

    setIsSaving(true);
    try {
      const attendanceUpdates = Object.entries(localAttendance).map(([userId, present]) => ({
        userId,
        present
      }));

      const agendaUpdates = localAgendas.map(agenda => ({
        id: agenda.id,
        discussed: agenda.discussed,
        timeSpent: agenda.timeSpent,
        notes: agenda.notes
      }));

      const response = await fetch(`/api/audits/${auditId}/meetings/${meetingId}/batch`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          attendanceUpdates,
          agendaUpdates,
          notesUpdate: localNotes
        })
      });

      if (response.ok) {
        toast.success('Changes saved successfully');
        if (onMeetingUpdate) {
          const updatedMeeting = await response.json();
          onMeetingUpdate(updatedMeeting.data);
        }
      } else {
        throw new Error('Failed to save changes');
      }
    } catch (error) {
      console.error('Error saving changes:', error);
      toast.error('Failed to save changes');
    } finally {
      setIsSaving(false);
    }
  };

  // Complete meeting
  const handleCompleteMeeting = async () => {
    if (!meetingId || !accessToken) return;

    setIsSaving(true);
    try {
      const response = await fetch(`/api/audits/${auditId}/meetings/${meetingId}/complete`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        toast.success('Meeting completed successfully');
        setShowCompletionModal(false);
        if (onMeetingUpdate) {
          const updatedMeeting = await response.json();
          onMeetingUpdate(updatedMeeting.data);
        }
      } else {
        throw new Error('Failed to complete meeting');
      }
    } catch (error) {
      console.error('Error completing meeting:', error);
      toast.error('Failed to complete meeting');
    } finally {
      setIsSaving(false);
    }
  };

  // Get status badge
  const getStatusBadge = () => {
    if (!meeting) return null;

    const statusConfig = {
      SCHEDULED: { label: 'Scheduled', color: 'bg-blue-100 text-blue-800' },
      IN_PROGRESS: { label: 'In Progress', color: 'bg-green-100 text-green-800' },
      COMPLETED: { label: 'Completed', color: 'bg-gray-100 text-gray-800' },
      CANCELLED: { label: 'Cancelled', color: 'bg-red-100 text-red-800' },
      POSTPONED: { label: 'Postponed', color: 'bg-yellow-100 text-yellow-800' }
    };

    const config = statusConfig[meeting.status];
    return (
      <Badge className={config.color}>
        {config.label}
      </Badge>
    );
  };

  // Format duration
  const formatDuration = (minutes: number) => {
    if (!minutes) return 'Not specified';
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  if (!meeting) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">Loading meeting...</span>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Meeting Header */}
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="flex items-center gap-3">
                <Calendar className="h-6 w-6" />
                {meeting.title} - Audit #{meeting.audit.auditNo}
                {getStatusBadge()}
              </CardTitle>
              <p className="text-sm text-gray-600 mt-1">
                {meeting.description}
              </p>
            </div>
            
            {isTeamLeader && meeting.status !== 'COMPLETED' && (
              <div className="flex items-center gap-2">
                {!meetingStarted && meeting.status !== 'IN_PROGRESS' && (
                  <Button
                    onClick={handleStartMeeting}
                    disabled={isSaving}
                    className="flex items-center gap-2"
                  >
                    <Play className="h-4 w-4" />
                    Start Meeting
                  </Button>
                )}
                
                <Button
                  onClick={handleSaveAll}
                  disabled={isSaving}
                  variant="outline"
                  className="flex items-center gap-2"
                >
                  <Save className="h-4 w-4" />
                  Save Changes
                </Button>
                
                {(meetingStarted || meeting.status === 'IN_PROGRESS') && (
                  <Button
                    onClick={() => setShowCompletionModal(true)}
                    disabled={isSaving}
                    className="flex items-center gap-2 bg-red-600 hover:bg-red-700"
                  >
                    <Square className="h-4 w-4" />
                    Complete Meeting
                  </Button>
                )}
              </div>
            )}
          </div>
          
          {/* Meeting Info */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
            <div className="flex items-center gap-2 text-sm">
              <Clock className="h-4 w-4 text-gray-500" />
              <span>{new Date(meeting.scheduledAt).toLocaleString()}</span>
            </div>
            {meeting.venue && (
              <div className="flex items-center gap-2 text-sm">
                <MapPin className="h-4 w-4 text-gray-500" />
                <span>{meeting.venue}</span>
              </div>
            )}
            {meeting.duration && (
              <div className="flex items-center gap-2 text-sm">
                <Timer className="h-4 w-4 text-gray-500" />
                <span>{formatDuration(meeting.duration)}</span>
              </div>
            )}
            <div className="flex items-center gap-2 text-sm">
              <Users className="h-4 w-4 text-gray-500" />
              <span>{meeting.audit.teamMembers.length} team members</span>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Real-time Analytics */}
      {(meetingStarted || meeting.status === 'IN_PROGRESS') && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Meeting Analytics
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">
                  {formatDuration(analytics.currentDuration)}
                </div>
                <p className="text-sm text-gray-600">Duration</p>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">
                  {analytics.attendanceRate.toFixed(0)}%
                </div>
                <p className="text-sm text-gray-600">Attendance</p>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">
                  {analytics.agendaProgress.toFixed(0)}%
                </div>
                <p className="text-sm text-gray-600">Agenda Progress</p>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">
                  {analytics.actionProgress.toFixed(0)}%
                </div>
                <p className="text-sm text-gray-600">Action Progress</p>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-indigo-600">
                  {analytics.participationScore.toFixed(0)}%
                </div>
                <p className="text-sm text-gray-600">Participation</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Main Content Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="attendance">Attendance</TabsTrigger>
          <TabsTrigger value="agenda">Agenda</TabsTrigger>
          <TabsTrigger value="actions">Actions</TabsTrigger>
          <TabsTrigger value="notes">Notes</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Attendance Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Attendance Summary
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span>Present</span>
                    <span className="font-semibold text-green-600">
                      {Object.values(localAttendance).filter(Boolean).length} / {meeting.audit.teamMembers.length}
                    </span>
                  </div>
                  <Progress 
                    value={analytics.attendanceRate} 
                    className="h-2"
                  />
                  <div className="text-sm text-gray-600">
                    {analytics.attendanceRate.toFixed(1)}% attendance rate
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Agenda Progress */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Agenda Progress
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span>Discussed</span>
                    <span className="font-semibold text-blue-600">
                      {localAgendas.filter(a => a.discussed).length} / {localAgendas.length}
                    </span>
                  </div>
                  <Progress 
                    value={analytics.agendaProgress} 
                    className="h-2"
                  />
                  <div className="text-sm text-gray-600">
                    {analytics.agendaProgress.toFixed(1)}% agenda completed
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Action Progress */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckSquare className="h-5 w-5" />
                  Action Progress
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span>Completed</span>
                    <span className="font-semibold text-purple-600">
                      {localActions.filter(a => a.status === 'COMPLETED').length} / {localActions.length}
                    </span>
                  </div>
                  <Progress 
                    value={analytics.actionProgress} 
                    className="h-2"
                  />
                  <div className="text-sm text-gray-600">
                    {analytics.actionProgress.toFixed(1)}% actions completed
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-3">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => setActiveTab('attendance')}
                    className="flex items-center gap-2"
                  >
                    <Users className="h-4 w-4" />
                    Manage Attendance
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => setActiveTab('agenda')}
                    className="flex items-center gap-2"
                  >
                    <FileText className="h-4 w-4" />
                    Update Agenda
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => setActiveTab('actions')}
                    className="flex items-center gap-2"
                  >
                    <CheckSquare className="h-4 w-4" />
                    Manage Actions
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => setActiveTab('notes')}
                    className="flex items-center gap-2"
                  >
                    <MessageSquare className="h-4 w-4" />
                    Add Notes
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="attendance" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Team Member Attendance
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {meeting.audit.teamMembers.map((member) => {
                  const isPresent = localAttendance[member.user.id] ?? false;
                  
                  return (
                    <div key={member.user.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className={`w-3 h-3 rounded-full ${isPresent ? 'bg-green-500' : 'bg-red-500'}`} />
                        <div>
                          <p className="font-medium">
                            {member.user.firstName} {member.user.lastName}
                          </p>
                          <p className="text-sm text-gray-600">{member.user.email}</p>
                          <Badge variant="outline" className="text-xs">
                            {member.role}
                          </Badge>
                        </div>
                      </div>
                      
                      {isTeamLeader ? (
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant={isPresent ? "default" : "outline"}
                            onClick={() => handleAttendanceChange(member.user.id, true)}
                            className="flex items-center gap-1"
                          >
                            <CheckCircle className="h-4 w-4" />
                            Present
                          </Button>
                          <Button
                            size="sm"
                            variant={!isPresent ? "destructive" : "outline"}
                            onClick={() => handleAttendanceChange(member.user.id, false)}
                            className="flex items-center gap-1"
                          >
                            <XCircle className="h-4 w-4" />
                            Absent
                          </Button>
                        </div>
                      ) : (
                        <Badge variant={isPresent ? "default" : "destructive"}>
                          {isPresent ? "Present" : "Absent"}
                        </Badge>
                      )}
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="agenda" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Meeting Agenda
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {localAgendas.map((agenda, index) => (
                  <div key={agenda.id} className="flex items-start gap-3 p-3 border rounded-lg">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <span className="text-sm font-medium text-gray-500 flex-shrink-0">
                        {index + 1}.
                      </span>
                      <div className="flex-1">
                        <p className="font-medium">{agenda.title}</p>
                        {agenda.description && (
                          <p className="text-sm text-gray-600 mt-1">{agenda.description}</p>
                        )}
                      </div>
                    </div>
                    
                    {isTeamLeader && (
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <Button
                          size="sm"
                          variant={agenda.discussed ? "default" : "outline"}
                          onClick={() => handleAgendaDiscussed(agenda.id, !agenda.discussed)}
                          className="flex items-center gap-1"
                        >
                          <CheckCircle className="h-4 w-4" />
                          {agenda.discussed ? "Discussed" : "Mark Discussed"}
                        </Button>
                      </div>
                    )}
                    
                    {!isTeamLeader && (
                      <Badge variant={agenda.discussed ? "default" : "outline"}>
                        {agenda.discussed ? "✓ Discussed" : "Pending"}
                      </Badge>
                    )}
                  </div>
                ))}

                {localAgendas.length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    <FileText className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                    <p>No agenda items yet</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="actions" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckSquare className="h-5 w-5" />
                Meeting Actions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {localActions.map((action) => (
                  <div key={action.id} className="flex items-start gap-3 p-3 border rounded-lg">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-medium">{action.title}</p>
                        <Badge variant="outline" className="text-xs">
                          {action.priority}
                        </Badge>
                        <Badge 
                          variant={action.status === 'COMPLETED' ? 'default' : 'outline'}
                          className="text-xs"
                        >
                          {action.status}
                        </Badge>
                      </div>
                      {action.description && (
                        <p className="text-sm text-gray-600 mb-2">{action.description}</p>
                      )}
                      {action.assignedTo && (
                        <p className="text-xs text-gray-500">
                          Assigned to: {action.assignedTo.firstName} {action.assignedTo.lastName}
                        </p>
                      )}
                      {action.dueDate && (
                        <p className="text-xs text-gray-500">
                          Due: {new Date(action.dueDate).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                    
                    {isTeamLeader && (
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <Button
                          size="sm"
                          variant={action.status === 'COMPLETED' ? "default" : "outline"}
                          onClick={() => handleActionStatusChange(action.id, action.status === 'COMPLETED' ? 'OPEN' : 'COMPLETED')}
                          className="flex items-center gap-1"
                        >
                          <CheckCircle className="h-4 w-4" />
                          {action.status === 'COMPLETED' ? "Completed" : "Mark Complete"}
                        </Button>
                      </div>
                    )}
                  </div>
                ))}

                {localActions.length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    <CheckSquare className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                    <p>No actions assigned yet</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notes" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5" />
                Meeting Notes & Actions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="notes">Meeting Notes</Label>
                  <Textarea
                    id="notes"
                    value={localNotes}
                    onChange={(e) => setLocalNotes(e.target.value)}
                    placeholder="Record key discussions, decisions, and action items..."
                    rows={8}
                    disabled={!isTeamLeader && meeting.status === 'COMPLETED'}
                  />
                </div>
                
                {isTeamLeader && (
                  <Button onClick={handleSaveAll} disabled={isSaving} className="flex items-center gap-2">
                    <Save className="h-4 w-4" />
                    Save Notes
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Completion Modal */}
      <Dialog open={showCompletionModal} onOpenChange={setShowCompletionModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Complete Meeting</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p>Are you sure you want to complete this meeting? This action cannot be undone.</p>
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <AlertTriangle className="h-4 w-4" />
              <span>All pending actions will remain open for follow-up</span>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCompletionModal(false)}>
              Cancel
            </Button>
            <Button onClick={handleCompleteMeeting} disabled={isSaving}>
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Completing...
                </>
              ) : (
                'Complete Meeting'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
} 