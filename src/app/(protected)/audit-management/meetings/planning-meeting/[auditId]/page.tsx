'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { AgendaRichTextEditor } from '@/components/ui/agenda-rich-text-editor';
import { 
  Calendar, 
  Users, 
  Save, 
  CheckCircle, 
  Clock,
  Loader2,
  Plus,
  Trash2,
  Edit,
  Eye,
  Play,
  ArrowLeft
} from 'lucide-react';
import { toast } from 'sonner';
import { auditProgramService } from '@/api/auditProgramService';
import { planningMeetingService } from '@/api/planningMeetingService';
import { PlanningMeeting } from '@/api/planningMeetingService';
import { usePermissions } from '@/context/permission-context';

interface TeamMember {
  id: string;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  role: string;
  status: string;
}

interface Audit {
  id: string;
  auditNo: number;
  type: string;
  auditProgram?: {
    id: string;
    title: string;
    status: string;
  };
  teamMembers: TeamMember[];
}

interface AgendaItem {
  id?: string;
  agendaText: string;
  order: number;
  discussed: boolean;
}



export default function PlanningMeetingPage() {
  const router = useRouter();
  const params = useParams();
  const { user, accessToken } = useAuthStore();
  const auditId = params?.auditId as string;

  const [audit, setAudit] = useState<Audit | null>(null);
  const [existingMeeting, setExistingMeeting] = useState<PlanningMeeting | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [attendance, setAttendance] = useState<Record<string, boolean>>({});
  const [agendas, setAgendas] = useState<AgendaItem[]>([]);
  const [notes, setNotes] = useState('');
  const [showCompleteConfirmation, setShowCompleteConfirmation] = useState(false);

  const { hasPermission } = usePermissions();
  const canCreateMeeting = hasPermission('meeting:create');
  const canUpdateMeeting = hasPermission('meeting:update');
  const canReadMeeting = hasPermission('meeting:read');
  const canDeleteMeeting = hasPermission('meeting:delete');

  useEffect(() => {
    if (auditId && accessToken) {
      fetchAuditDetails();
      fetchExistingMeeting();
    }
  }, [auditId, accessToken]);

  const fetchAuditDetails = async () => {
    try {
      const result = await auditProgramService.getAuditById(auditId, accessToken || undefined);
      setAudit(result.audit);
      
      // Don't initialize attendance here - it will be set based on meeting data
      // If no meeting exists, attendance should be empty
    } catch (error) {
      console.error('Error fetching audit details:', error);
      toast.error('Failed to load audit details');
    }
  };

  const fetchExistingMeeting = async () => {
    try {
      console.log('🔍 Planning Meeting Debug: Fetching meeting for auditId:', auditId);
      const result = await planningMeetingService.getPlanningMeetingForAudit(auditId);
      console.log('🔍 Planning Meeting Debug: API response:', result);
      
      if (result.meeting) {
        console.log('🔍 Planning Meeting Debug: Found meeting:', {
          id: result.meeting.id,
          auditId: result.meeting.auditId,
          expectedAuditId: auditId,
          status: result.meeting.status
        });
        
        // Check if the meeting belongs to the correct audit
        if (result.meeting.auditId !== auditId) {
          console.error('🚨 Planning Meeting Debug: MISMATCH! Meeting belongs to different audit!');
          console.error('Expected auditId:', auditId);
          console.error('Meeting auditId:', result.meeting.auditId);
          toast.error('Error: Found meeting from different audit. Please contact support.');
          setLoading(false);
          return;
        }
        
        setExistingMeeting(result.meeting);
        
        // Load existing attendance
        const existingAttendance: Record<string, boolean> = {};
        result.meeting.attendances?.forEach((att) => {
          existingAttendance[att.userId] = att.present;
        });
        setAttendance(existingAttendance);
        
        // Load existing agendas
        setAgendas(result.meeting.agendas?.map(agenda => ({
          id: agenda.id,
          agendaText: agenda.agendaText,
          order: agenda.order,
          discussed: agenda.discussed || false
        })) || []);
        
        // Load existing notes
        setNotes(result.meeting.notes || '');
      } else {
        console.log('🔍 Planning Meeting Debug: No existing meeting found for auditId:', auditId);
        // Clear any existing data when no meeting exists
        setExistingMeeting(null);
        setAttendance({});
        setAgendas([]);
        setNotes('');
      }
    } catch (error) {
      console.error('Error fetching existing meeting:', error);
      // Don't show error toast as it's expected if no meeting exists
    } finally {
      setLoading(false);
    }
  };

  const addAgendaItem = () => {
    const newAgenda: AgendaItem = {
      agendaText: '',
      order: agendas.length + 1,
      discussed: false
    };
    setAgendas([...agendas, newAgenda]);
  };

  const updateAgendaItem = (index: number, agendaText: string) => {
    const updatedAgendas = [...agendas];
    updatedAgendas[index].agendaText = agendaText;
    setAgendas(updatedAgendas);
  };

  const removeAgendaItem = (index: number) => {
    const updatedAgendas = agendas.filter((_, i) => i !== index);
    // Reorder remaining items
    updatedAgendas.forEach((agenda, i) => {
      agenda.order = i + 1;
    });
    setAgendas(updatedAgendas);
  };

  const handleSaveMeeting = async () => {
    if (!audit || !accessToken) return;

    try {
      setSaving(true);

      if (existingMeeting) {
        // Use batch update for existing meeting - more efficient
        const batchData = {
          notes,
          attendances: audit.teamMembers.map(member => ({
            userId: member.user.id,
            present: !!attendance[member.user.id],
            remarks: attendance[member.user.id] ? 'Marked as present' : 'Marked as absent'
          })),
          agendas: agendas
            .filter(agenda => agenda.agendaText.trim())
            .map(agenda => ({
              agendaText: agenda.agendaText,
              order: agenda.order,
              discussed: agenda.discussed || false
            }))
        };

        await planningMeetingService.batchUpdateMeeting(existingMeeting.id, batchData);
        toast.success('Planning meeting updated successfully');
      } else {
        // Create new meeting with all data in one call
        const meetingData = {
          scheduledAt: new Date().toISOString(),
          notes,
          attendances: audit.teamMembers.map(member => ({
            userId: member.user.id,
            present: !!attendance[member.user.id],
            remarks: attendance[member.user.id] ? 'Marked as present' : 'Marked as absent'
          })),
          agendas: agendas
            .filter(agenda => agenda.agendaText.trim())
            .map(agenda => ({
              agendaText: agenda.agendaText,
              order: agenda.order
            }))
        };

        const result = await planningMeetingService.createPlanningMeeting(auditId, meetingData);
        toast.success('Planning meeting created successfully');
        
        // Update local state with the new meeting
        setExistingMeeting(result.meeting);
      }
      
      // Refresh the data instead of reloading the page
      await fetchExistingMeeting();
    } catch (error) {
      console.error('Error saving meeting:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to save meeting');
    } finally {
      setSaving(false);
    }
  };

  const isTeamLeader = audit?.teamMembers?.some(member => 
    member.user.id === user?.id && member.role === 'TEAM_LEADER'
  );

  // Status management functions
  const handleStartMeeting = async () => {
    if (!existingMeeting || !accessToken) return;
    
    try {
      setSaving(true);
      await planningMeetingService.startPlanningMeeting(existingMeeting.id);
      toast.success('Meeting started successfully');
      await fetchExistingMeeting();
    } catch (error) {
      console.error('Error starting meeting:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to start meeting');
    } finally {
      setSaving(false);
    }
  };

  const handleCompleteMeeting = async () => {
    if (!existingMeeting || !accessToken) return;
    
    try {
      setSaving(true);
      await planningMeetingService.completePlanningMeeting(existingMeeting.id);
      toast.success('Planning meeting completed successfully!');
      
      // Route back to audit details page after a short delay
      setTimeout(() => {
        router.push(`/audit-management/audits/${auditId}`);
      }, 1500);
    } catch (error) {
      console.error('Error completing meeting:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to complete meeting');
    } finally {
      setSaving(false);
    }
  };

  const handleCancelMeeting = async () => {
    if (!existingMeeting || !accessToken) return;
    
    try {
      setSaving(true);
      await planningMeetingService.cancelPlanningMeeting(existingMeeting.id);
      toast.success('Meeting cancelled successfully');
      await fetchExistingMeeting();
    } catch (error) {
      console.error('Error cancelling meeting:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to cancel meeting');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-center h-64">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
            <span className="ml-2">Loading planning meeting...</span>
          </div>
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
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
            <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {existingMeeting ? 'Edit Planning Meeting' : 'Create Planning Meeting'}
            </h1>
            <p className="text-gray-600 mt-1">
              {audit.auditProgram?.title} - Audit #{audit.auditNo}
              </p>
            </div>
            <Button onClick={() => router.back()} variant="outline">
              Back to Meetings
            </Button>
          </div>
          
        {/* Meeting Status Card */}
        {existingMeeting && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Meeting Status
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-4">
                <Badge 
                  variant={existingMeeting.status === 'ACTIVE' ? 'default' : 
                          existingMeeting.status === 'COMPLETED' ? 'secondary' : 'outline'}
                >
                  {existingMeeting.status}
                </Badge>
                <span className="text-sm text-gray-600">
                  Created by {existingMeeting.createdBy?.firstName} {existingMeeting.createdBy?.lastName}
                </span>
                <span className="text-sm text-gray-600">
                  Scheduled: {new Date(existingMeeting.scheduledAt).toLocaleDateString()}
                </span>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Meeting Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              {existingMeeting ? 'Meeting Details' : 'Meeting Information'}
            </CardTitle>
            <CardDescription>
              {existingMeeting 
                ? 'Update the planning meeting details, attendance, and agenda.'
                : 'Set up the planning meeting details, attendance, and agenda.'
              }
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Notes */}
            <div>
              <Label htmlFor="notes">Meeting Notes</Label>
              <textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                rows={4}
                placeholder="Enter meeting notes..."
              />
            </div>

            {/* Attendance */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <Label className="text-base font-medium">Attendance</Label>
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-gray-500" />
                  <span className="text-sm text-gray-600">
                    {audit.teamMembers?.length || 0} team members
                  </span>
                </div>
              </div>
              
              {existingMeeting ? (
                // Show attendance checkboxes when meeting exists
                <div className="space-y-3">
                  {audit.teamMembers?.map((member) => (
                    <div key={member.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                        <AvatarFallback>
                          {member.user.firstName[0]}{member.user.lastName[0]}
                        </AvatarFallback>
                      </Avatar>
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
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          id={`attendance-${member.user.id}`}
                          checked={attendance[member.user.id] || false}
                          onChange={(e) => setAttendance(prev => ({
                            ...prev,
                            [member.user.id]: e.target.checked
                          }))}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <Label htmlFor={`attendance-${member.user.id}`} className="text-sm">
                          Present
                        </Label>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                // Show team member list without checkboxes when no meeting exists
                <div className="space-y-3">
                  {audit.teamMembers?.map((member) => (
                    <div key={member.id} className="flex items-center justify-between p-3 border rounded-lg bg-gray-50">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                        <AvatarFallback>
                          {member.user.firstName[0]}{member.user.lastName[0]}
                        </AvatarFallback>
                      </Avatar>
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
                      <div className="text-sm text-gray-500">
                        Attendance will be recorded when meeting is created
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
              
            {/* Agenda */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <Label className="text-base font-medium">Agenda Items</Label>
                {existingMeeting && (
                  <Button
                    type="button"
                    onClick={addAgendaItem}
                    variant="outline"
                    size="sm"
                    className="flex items-center gap-2"
                  >
                    <Plus className="h-4 w-4" />
                    Add Item
                  </Button>
                )}
              </div>
              
              {existingMeeting ? (
                // Show agenda items when meeting exists
                <div className="space-y-4">
                  {agendas.map((agenda, index) => (
                    <div key={index} className="flex items-start gap-3 p-4 border rounded-lg">
                      <div className="flex-shrink-0 w-8 h-8 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-medium">
                        {agenda.order}
                      </div>
                      <div className="flex-1">
                      <AgendaRichTextEditor
                        value={agenda.agendaText}
                        onChange={(value) => updateAgendaItem(index, value)}
                          placeholder="Enter agenda item..."
                        />
                      </div>
                      <Button
                        type="button"
                        onClick={() => removeAgendaItem(index)}
                        variant="ghost"
                        size="sm"
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                  {agendas.length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      <Calendar className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                      <p>No agenda items yet</p>
                      <p className="text-sm">Click "Add Item" to create the first agenda item</p>
                    </div>
                  )}
                </div>
              ) : (
                // Show placeholder when no meeting exists
                <div className="text-center py-8 text-gray-500 bg-gray-50 border rounded-lg">
                  <Calendar className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                  <p>No meeting created yet</p>
                  <p className="text-sm">Agenda items can be added after creating the meeting</p>
                </div>
              )}
            </div>

        {/* Save Button and Status Controls */}
        <div className="flex justify-between items-center pt-6 border-t">
          {/* Left side - Status Controls and Navigation */}
          <div className="flex gap-2">
            {/* Status Controls - Only show for existing meetings */}
            {existingMeeting && isTeamLeader && canReadMeeting && canDeleteMeeting && (
              <>
                {existingMeeting.status === 'UPCOMING' && (
                  <Button
                    onClick={handleStartMeeting}
                    disabled={saving}
                    variant="outline"
                    className="flex items-center gap-2 border-green-600 text-green-600 hover:bg-green-50"
                  >
                    {saving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Play className="h-4 w-4" />
                    )}
                    Start Meeting
                  </Button>
                )}
                
                {existingMeeting.status === 'ACTIVE' && (
                  <Button
                    onClick={handleCompleteMeeting}
                    disabled={saving}
                    variant="outline"
                    className="flex items-center gap-2 border-blue-600 text-blue-600 hover:bg-blue-50"
                  >
                    {saving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle className="h-4 w-4" />
                    )}
                    Complete Meeting
                  </Button>
                )}
                
                {(existingMeeting.status === 'UPCOMING' || existingMeeting.status === 'ACTIVE') && (
                  <Button
                    onClick={handleCancelMeeting}
                    disabled={saving}
                    variant="outline"
                    className="flex items-center gap-2 border-red-600 text-red-600 hover:bg-red-50"
                  >
                    {saving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Clock className="h-4 w-4" />
                    )}
                    Cancel Meeting
                  </Button>
                )}
              </>
            )}
            
            {/* Return to Audit button - always visible */}
            <Button
              onClick={() => router.push(`/audit-management/audits/${auditId}`)}
              variant="outline"
              className="flex items-center gap-2 border-gray-600 text-gray-600 hover:bg-gray-50"
            >
              <ArrowLeft className="h-4 w-4" />
              Return to Audit
            </Button>
          </div>
          
          {/* Right side - Save Button and Finish & Return */}
          <div className="flex gap-2">
            {/* Save Button */}
            <Button
              onClick={handleSaveMeeting}
              disabled={saving || (existingMeeting ? !canUpdateMeeting : !canCreateMeeting)}
              className="flex items-center gap-2"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {existingMeeting ? 'Update Meeting' : 'Create Meeting'}
            </Button>
            
            {/* Finish & Return button - only for completed meetings */}
            {existingMeeting && existingMeeting.status === 'COMPLETED' && (
              <Button
                onClick={() => router.push(`/audit-management/audits/${auditId}`)}
                variant="default"
                className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                <CheckCircle className="h-4 w-4" />
                Finish & Return
              </Button>
            )}
          </div>
        </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
} 