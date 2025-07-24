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
  Loader2
} from "lucide-react";
import { toast } from "sonner";
import { useAuthStore } from "@/store/authStore";
import { useRouter } from "next/navigation";

interface EnhancedMeetingManagerProps {
  meetingId: string;
  auditId: string;
  programId: string;
  meeting?: {
    id: string;
    auditNo: string;
    programTitle: string;
    scheduledAt: string;
    duration?: number;
    venue?: string;
    status: string;
    notes: string;
    createdBy: {
      firstName: string;
      lastName: string;
    };
    audit: {
      teamMembers: Array<{
        user: { id: string; firstName: string; lastName: string; email: string };
        role: string;
      }>;
    };
  };
  attendances?: Array<{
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
  agendas?: Array<{
    id: string;
    agendaText: string;
    order: number;
    discussed?: boolean;
    timeSpent?: number;
  }>;
  isTeamLeader?: boolean;
  onMeetingUpdate?: (meeting: any) => void;
}

interface MeetingAnalytics {
  startTime?: Date;
  currentDuration: number;
  attendanceRate: number;
  agendaProgress: number;
  participationScore: number;
}

export default function EnhancedMeetingManager({
  meetingId,
  auditId,
  programId,
  meeting,
  attendances = [],
  agendas = [],
  isTeamLeader = false,
  onMeetingUpdate
}: EnhancedMeetingManagerProps) {
  const { user } = useAuthStore();
  const router = useRouter();
  
  // State management
  const [activeTab, setActiveTab] = useState('overview');
  const [localAttendance, setLocalAttendance] = useState<Record<string, boolean>>({});
  const [localAgendas, setLocalAgendas] = useState(agendas);
  const [localNotes, setLocalNotes] = useState(meeting?.notes || '');
  const [newAgendaItem, setNewAgendaItem] = useState('');
  const [isSaving, setSaving] = useState(false);
  const [meetingStarted, setMeetingStarted] = useState(false);
  const [analytics, setAnalytics] = useState<MeetingAnalytics>({
    currentDuration: 0,
    attendanceRate: 0,
    agendaProgress: 0,
    participationScore: 0
  });
  const [showCompletionModal, setShowCompletionModal] = useState(false);

  // Initialize local state
  useEffect(() => {
    const attendanceMap: Record<string, boolean> = {};
    attendances.forEach(att => {
      attendanceMap[att.userId] = att.present;
    });
    setLocalAttendance(attendanceMap);
  }, [attendances]);

  useEffect(() => {
    setLocalAgendas(agendas);
  }, [agendas]);

  // Calculate real-time analytics
  const calculateAnalytics = useCallback(() => {
    const totalMembers = meeting?.audit?.teamMembers?.length || 0;
    const presentMembers = Object.values(localAttendance).filter(Boolean).length;
    const attendanceRate = totalMembers > 0 ? (presentMembers / totalMembers) * 100 : 0;
    
    const discussedAgendas = localAgendas.filter(agenda => agenda.discussed).length;
    const agendaProgress = localAgendas.length > 0 ? (discussedAgendas / localAgendas.length) * 100 : 0;
    
    // Simple participation score based on attendance and agenda progress
    const participationScore = (attendanceRate * 0.6) + (agendaProgress * 0.4);

    setAnalytics(prev => ({
      ...prev,
      attendanceRate,
      agendaProgress,
      participationScore,
      currentDuration: meetingStarted ? prev.currentDuration + 1 : 0
    }));
  }, [localAttendance, localAgendas, meeting?.audit?.teamMembers, meetingStarted]);

  // Update analytics every minute when meeting is active
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (meetingStarted && meeting?.status === 'ACTIVE') {
      interval = setInterval(() => {
        calculateAnalytics();
      }, 60000); // Update every minute
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [meetingStarted, meeting?.status, calculateAnalytics]);

  // Calculate analytics on state changes
  useEffect(() => {
    calculateAnalytics();
  }, [calculateAnalytics]);

  const handleStartMeeting = async () => {
    try {
      setSaving(true);
      setMeetingStarted(true);
      setAnalytics(prev => ({ ...prev, startTime: new Date() }));
      toast.success('Meeting started! Time tracking enabled.');
    } catch (error: any) {
      toast.error(error.message || 'Failed to start meeting');
    } finally {
      setSaving(false);
    }
  };

  const handleAttendanceChange = (userId: string, present: boolean) => {
    setLocalAttendance(prev => ({
      ...prev,
      [userId]: present
    }));
  };

  const handleAgendaDiscussed = (agendaId: string, discussed: boolean) => {
    setLocalAgendas(prev =>
      prev.map(agenda =>
        agenda.id === agendaId ? { ...agenda, discussed } : agenda
      )
    );
  };

  const handleAddAgenda = () => {
    if (!newAgendaItem.trim()) return;
    
    const newAgenda = {
      id: `local-${Date.now()}`,
      agendaText: newAgendaItem.trim(),
      order: localAgendas.length + 1,
      discussed: false
    };
    
    setLocalAgendas(prev => [...prev, newAgenda]);
    setNewAgendaItem('');
  };

  const handleRemoveAgenda = (agendaId: string) => {
    setLocalAgendas(prev => prev.filter(agenda => agenda.id !== agendaId));
  };

  const handleSaveAll = async () => {
    try {
      setSaving(true);
      
      // Simulate API call to save all changes
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      toast.success('All changes saved successfully');
      
      if (onMeetingUpdate) {
        onMeetingUpdate({
          ...meeting,
          notes: localNotes,
          attendances: attendances.map(att => ({
            ...att,
            present: localAttendance[att.userId] ?? att.present
          })),
          agendas: localAgendas
        });
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to save changes');
    } finally {
      setSaving(false);
    }
  };

  const handleCompleteMeeting = async () => {
    try {
      setSaving(true);
      
      // Save final changes
      await handleSaveAll();
      
      // Mark meeting as completed
      await new Promise(resolve => setTimeout(resolve, 500));
      
      setShowCompletionModal(false);
      toast.success('Meeting completed successfully!');
      
      // Route back to auditor dashboard
      router.push('/auditors');
      
    } catch (error: any) {
      toast.error(error.message || 'Failed to complete meeting');
    } finally {
      setSaving(false);
    }
  };

  const getStatusBadge = () => {
    const status = meeting?.status?.toUpperCase();
    
    switch (status) {
      case 'ACTIVE':
        return <Badge className="bg-green-100 text-green-800">🟢 Active</Badge>;
      case 'SCHEDULED':
        return <Badge className="bg-blue-100 text-blue-800">📅 Scheduled</Badge>;
      case 'COMPLETED':
        return <Badge className="bg-gray-100 text-gray-800">✅ Completed</Badge>;
      default:
        return <Badge variant="outline">📋 Planning</Badge>;
    }
  };

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  if (!meeting) {
    return (
      <Card>
        <CardContent className="p-6 text-center">
          <Calendar className="h-12 w-12 mx-auto mb-4 text-gray-400" />
          <p className="text-gray-500">Meeting not found</p>
        </CardContent>
      </Card>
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
                Planning Meeting - Audit #{meeting.auditNo}
                {getStatusBadge()}
              </CardTitle>
              <p className="text-sm text-gray-600 mt-1">
                {meeting.programTitle}
              </p>
            </div>
            
            {isTeamLeader && meeting.status !== 'COMPLETED' && (
              <div className="flex items-center gap-2">
                {!meetingStarted && meeting.status !== 'ACTIVE' && (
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
                
                {(meetingStarted || meeting.status === 'ACTIVE') && (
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
      {(meetingStarted || meeting.status === 'ACTIVE') && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Meeting Analytics
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">
                  {formatDuration(analytics.currentDuration)}
                </div>
                <p className="text-sm text-gray-600">Current Duration</p>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">
                  {analytics.attendanceRate.toFixed(0)}%
                </div>
                <p className="text-sm text-gray-600">Attendance Rate</p>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">
                  {analytics.agendaProgress.toFixed(0)}%
                </div>
                <p className="text-sm text-gray-600">Agenda Progress</p>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">
                  {analytics.participationScore.toFixed(0)}%
                </div>
                <p className="text-sm text-gray-600">Participation Score</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Main Content Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="attendance">Attendance</TabsTrigger>
          <TabsTrigger value="agenda">Agenda</TabsTrigger>
          <TabsTrigger value="notes">Notes & Actions</TabsTrigger>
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
          </div>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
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
                  onClick={() => setActiveTab('notes')}
                  className="flex items-center gap-2"
                >
                  <MessageSquare className="h-4 w-4" />
                  Add Notes
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={handleSaveAll}
                  disabled={isSaving}
                  className="flex items-center gap-2"
                >
                  <Save className="h-4 w-4" />
                  Save All
                </Button>
              </div>
            </CardContent>
          </Card>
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
                  const attendance = attendances.find(att => att.userId === member.user.id);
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
                      <p className="flex-1">{agenda.agendaText}</p>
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
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleRemoveAgenda(agenda.id)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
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

                {isTeamLeader && (
                  <div className="flex gap-2">
                    <Input
                      value={newAgendaItem}
                      onChange={(e) => setNewAgendaItem(e.target.value)}
                      placeholder="Add new agenda item..."
                      onKeyPress={(e) => e.key === 'Enter' && handleAddAgenda()}
                    />
                    <Button onClick={handleAddAgenda} disabled={!newAgendaItem.trim()}>
                      <Plus className="h-4 w-4" />
                    </Button>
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
                Meeting Notes & Action Items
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

      {/* Meeting Completion Modal */}
      <Dialog open={showCompletionModal} onOpenChange={setShowCompletionModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-orange-500" />
              Complete Meeting
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <p>Are you sure you want to complete this planning meeting?</p>
            
            <div className="bg-gray-50 p-4 rounded-lg space-y-2">
              <h4 className="font-medium">Meeting Summary:</h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-600">Attendance:</span>
                  <span className="ml-2 font-medium">
                    {Object.values(localAttendance).filter(Boolean).length} / {meeting.audit.teamMembers.length}
                  </span>
                </div>
                <div>
                  <span className="text-gray-600">Agenda Progress:</span>
                  <span className="ml-2 font-medium">
                    {localAgendas.filter(a => a.discussed).length} / {localAgendas.length}
                  </span>
                </div>
                <div>
                  <span className="text-gray-600">Duration:</span>
                  <span className="ml-2 font-medium">{formatDuration(analytics.currentDuration)}</span>
                </div>
                <div>
                  <span className="text-gray-600">Participation Score:</span>
                  <span className="ml-2 font-medium">{analytics.participationScore.toFixed(0)}%</span>
                </div>
              </div>
            </div>
            
            <p className="text-sm text-gray-600">
              Once completed, this meeting cannot be reopened. All data will be saved and team members will be notified.
            </p>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCompletionModal(false)}>
              Cancel
            </Button>
            <Button onClick={handleCompleteMeeting} disabled={isSaving}>
              {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Complete Meeting
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
