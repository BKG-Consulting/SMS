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
  Trash2
} from 'lucide-react';
import { toast } from 'sonner';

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
  auditProgram: {
    id: string;
    title: string;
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
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [attendance, setAttendance] = useState<Record<string, boolean>>({});
  const [agendas, setAgendas] = useState<AgendaItem[]>([]);
  const [notes, setNotes] = useState('');
  const [venue, setVenue] = useState('');

  useEffect(() => {
    if (auditId && accessToken) {
      fetchAuditDetails();
    }
  }, [auditId, accessToken]);

  const fetchAuditDetails = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/audits/${auditId}`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch audit details');
      }

      const data = await response.json();
      setAudit(data.data);
      
      // Initialize attendance for all team members
      const initialAttendance: Record<string, boolean> = {};
      data.data.teamMembers?.forEach((member: TeamMember) => {
        initialAttendance[member.user.id] = true; // Default to present
      });
      setAttendance(initialAttendance);
    } catch (error) {
      console.error('Error fetching audit details:', error);
      toast.error('Failed to load audit details');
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

      // Prepare meeting data
      const meetingData = {
        type: 'PLANNING',
        venue,
        notes,
        scheduledAt: new Date().toISOString(),
        timeZone: 'Africa/Nairobi',
        attendance: audit.teamMembers.map((member) => ({
          userId: member.user.id,
          present: !!attendance[member.user.id],
          remarks: attendance[member.user.id] ? 'Marked as present' : 'Marked as absent'
        })),
        customAgendas: agendas.map(agenda => agenda.agendaText).filter(text => text.trim())
      };

      const response = await fetch(`/api/meetings/create/PLANNING/${auditId}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(meetingData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to save meeting');
      }

      toast.success('Planning meeting saved successfully');
      router.push('/audit-management/meetings');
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
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Planning Meeting</h1>
              <p className="text-gray-600">
                Audit #{audit.auditNo} - {audit.auditProgram.title}
              </p>
            </div>
            <Button onClick={() => router.back()} variant="outline">
              Back to Meetings
            </Button>
          </div>
          
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-center gap-2 text-blue-800">
              <Calendar className="h-5 w-5" />
              <span className="font-medium">Planning Meeting Setup</span>
            </div>
            <p className="text-blue-700 text-sm mt-1">
              Mark attendance, create agenda items, and add meeting notes.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Attendance Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Attendance
              </CardTitle>
              <CardDescription>
                Mark attendance for all team members
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {audit.teamMembers?.map((member) => (
                  <div
                    key={member.user.id}
                    className="flex items-center gap-3 p-3 rounded-lg border bg-gray-50"
                  >
                    <Avatar>
                      <AvatarFallback>
                        {member.user.firstName[0]}{member.user.lastName[0]}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <div className="font-medium">
                        {member.user.firstName} {member.user.lastName}
                        {member.user.id === user?.id && (
                          <span className="ml-2 text-xs text-blue-600">(You)</span>
                        )}
                      </div>
                      <div className="text-xs text-gray-500">
                        {member.role.replace('_', ' ')}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={!!attendance[member.user.id]}
                        onChange={(e) => setAttendance(prev => ({
                          ...prev,
                          [member.user.id]: e.target.checked
                        }))}
                        className="h-4 w-4"
                      />
                      <span className="text-sm text-gray-600">
                        {attendance[member.user.id] ? 'Present' : 'Absent'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
              
              <div className="flex gap-2 mt-4">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const allPresent: Record<string, boolean> = {};
                    audit.teamMembers?.forEach((member) => {
                      allPresent[member.user.id] = true;
                    });
                    setAttendance(allPresent);
                  }}
                >
                  Mark All Present
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const allAbsent: Record<string, boolean> = {};
                    audit.teamMembers?.forEach((member) => {
                      allAbsent[member.user.id] = false;
                    });
                    setAttendance(allAbsent);
                  }}
                >
                  Mark All Absent
                </Button>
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
              <CardDescription>
                Set venue and meeting notes
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="venue">Venue</Label>
                  <Input
                    id="venue"
                    placeholder="Meeting room, location, etc."
                    value={venue}
                    onChange={(e) => setVenue(e.target.value)}
                  />
                </div>
                
                <div>
                  <Label htmlFor="notes">Meeting Notes</Label>
                  <textarea
                    id="notes"
                    placeholder="Additional notes for the planning meeting..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full min-h-[100px] p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Agenda Section */}
        <Card className="mt-6">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Agenda Items</CardTitle>
                <CardDescription>
                  Create agenda items for the planning meeting
                </CardDescription>
              </div>
              <Button onClick={addAgendaItem} size="sm" className="flex items-center gap-2">
                <Plus className="h-4 w-4" />
                Add Agenda Item
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {agendas.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <p>No agenda items yet. Click "Add Agenda Item" to get started.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {agendas.map((agenda, index) => (
                  <div key={index} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <Label className="text-sm font-medium">Agenda Item {index + 1}</Label>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeAgendaItem(index)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <AgendaRichTextEditor
                      value={agenda.agendaText}
                      onChange={(value) => updateAgendaItem(index, value)}
                      placeholder="Enter agenda item details..."
                      compact={true}
                    />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Save Button */}
        <div className="mt-8 flex justify-end">
          <Button
            onClick={handleSaveMeeting}
            disabled={saving}
            className="flex items-center gap-2"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Save Planning Meeting
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
} 