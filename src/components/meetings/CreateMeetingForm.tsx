"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, MapPin, Users, FileText, Loader2, ArrowLeft } from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { useAuditStore } from "@/store/auditStore";
import { toast } from "sonner";
import { openingMeetingAgendas } from "@/constants/openingMeetingAgendas";
import { closingMeetingAgendas } from "@/constants/closingMeetingAgendas";

interface CreateMeetingFormProps {
  auditId: string;
  programId: string;
  onCancel?: () => void;
  onSuccess?: (meeting: any) => void;
}

interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  roles?: Array<{ name: string }>;
}

export default function CreateMeetingForm({ auditId, programId, onCancel, onSuccess }: CreateMeetingFormProps) {
  const router = useRouter();
  const { accessToken, user } = useAuthStore();
  const { currentAudit, currentProgram } = useAuditStore();
  const searchParams = useSearchParams();
  
  // Form state - get type from URL params or default to PLANNING
  const [meetingType, setMeetingType] = useState<'PLANNING' | 'OPENING' | 'CLOSING' | 'MANAGEMENT_REVIEW'>(
    (searchParams.get('type') as any) || 'PLANNING'
  );
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [duration, setDuration] = useState('');
  const [venue, setVenue] = useState('');
  
  // Type-specific state
  const [availableUsers, setAvailableUsers] = useState<User[]>([]);
  const [selectedAttendees, setSelectedAttendees] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingUsers, setLoadingUsers] = useState(false);

  // Load available users based on meeting type
  useEffect(() => {
    if (!accessToken || !currentProgram?.tenantId) return;

    setLoadingUsers(true);
    const loadUsers = async () => {
      try {
        const response = await fetch(`/api/tenants/${currentProgram.tenantId}/users`, {
          headers: {
            'Authorization': `Bearer ${accessToken}`
          }
        });

        if (response.ok) {
          const data = await response.json();
          let filteredUsers = data.users || [];

          // Filter users based on meeting type
          if (meetingType === 'PLANNING') {
            // For planning meetings, show all team members
            filteredUsers = currentAudit?.teamMembers?.map((tm: any) => tm.user) || [];
          } else if (meetingType === 'OPENING' || meetingType === 'CLOSING') {
            // For opening/closing meetings, show only auditors
            filteredUsers = filteredUsers.filter((user: User) =>
              user.roles?.some((role: any) => role.name === 'AUDITOR')
            );
          } else if (meetingType === 'MANAGEMENT_REVIEW') {
            // For management review, show users with management roles
            filteredUsers = filteredUsers.filter((user: User) =>
              user.roles?.some((role: any) => 
                ['MANAGEMENT_REPRESENTATIVE', 'TOP_MANAGEMENT', 'QUALITY_MANAGER'].includes(role.name)
              )
            );
          }

          setAvailableUsers(filteredUsers);
          
          // Auto-select attendees for planning meetings
          if (meetingType === 'PLANNING') {
            setSelectedAttendees(filteredUsers.map((u: User) => u.id));
          }
        }
      } catch (error) {
        console.error('Failed to load users:', error);
        toast.error('Failed to load users');
      } finally {
        setLoadingUsers(false);
      }
    };

    loadUsers();
  }, [meetingType, accessToken, currentProgram?.tenantId, currentAudit]);

  // Auto-generate title based on meeting type
  useEffect(() => {
    const typeTitles = {
      PLANNING: 'Planning Meeting',
      OPENING: 'Opening Meeting',
      CLOSING: 'Closing Meeting',
      MANAGEMENT_REVIEW: 'Management Review Meeting'
    };
    setTitle(typeTitles[meetingType]);
  }, [meetingType]);

  const handleAttendeeToggle = (userId: string) => {
    setSelectedAttendees(prev => 
      prev.includes(userId) 
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const getPredefinedAgendas = () => {
    switch (meetingType) {
      case 'OPENING':
        return openingMeetingAgendas;
      case 'CLOSING':
        return closingMeetingAgendas;
      case 'MANAGEMENT_REVIEW':
        return [
          'MIN 1: PRELIMINARIES',
          'MIN 2: READING AND CONFIRMATION OF PREVIOUS MINUTES',
          'MIN 3: MATTERS ARISING - FOLLOWUP ACTIONS FROM PREVIOUS MANAGEMENT REVIEW MEETING',
          'MIN 4: REVIEW OF QUALITY POLICY AND OBJECTIVES',
          'MIN 5: REVIEW OF ORGANIZATIONAL STRUCTURE AND RESOURCES',
          'MIN 6: CUSTOMER FEEDBACK',
          'MIN 7: STATUS OF RISK AND CORRECTIVE ACTION',
          'MIN 8: CHANGES THAT COULD AFFECT THE MANAGEMENT SYSTEM',
          'MIN 9: RECOMMENDATIONS FOR IMPROVEMENT',
          'MIN 10: AOB'
        ];
      default:
        return [];
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!accessToken) {
      toast.error('Authentication required');
      return;
    }

    if (meetingType !== 'PLANNING' && selectedAttendees.length === 0) {
      toast.error('Please select at least one attendee');
      return;
    }

    setLoading(true);
    try {
      const predefinedAgendas = getPredefinedAgendas();
      
      const response = await fetch(`/api/audits/${auditId}/meetings`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          auditId,
          type: meetingType,
          title,
          description,
          scheduledAt,
          duration: duration ? parseInt(duration) : null,
          ...(meetingType !== 'PLANNING' && { venue }),
          predefinedAgendas,
          attendeeIds: meetingType === 'PLANNING' ? [] : selectedAttendees
        })
      });

      if (response.ok) {
        const data = await response.json();
        toast.success('Meeting created successfully');
        
        if (onSuccess) {
          onSuccess(data.data);
        } else {
          // Navigate to the new meeting
          router.push(`/audits/${programId}/${auditId}/meetings/${data.data.id}`);
        }
      } else {
        const error = await response.json();
        throw new Error(error.message || 'Failed to create meeting');
      }
    } catch (error: any) {
      console.error('Error creating meeting:', error);
      toast.error(error.message || 'Failed to create meeting');
    } finally {
      setLoading(false);
    }
  };

  const getMeetingTypeDescription = () => {
    const descriptions = {
      PLANNING: 'Team planning meeting with all audit team members',
      OPENING: 'Opening meeting with predefined agendas for auditors',
      CLOSING: 'Closing meeting with predefined agendas for auditors',
      MANAGEMENT_REVIEW: 'Management review meeting with specific minutes'
    };
    return descriptions[meetingType];
  };

  const getAttendeeLabel = () => {
    const labels = {
      PLANNING: 'Team Members (Auto-selected)',
      OPENING: 'Auditors',
      CLOSING: 'Auditors',
      MANAGEMENT_REVIEW: 'Management Representatives'
    };
    return labels[meetingType];
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button
          variant="outline"
          size="sm"
          onClick={onCancel || (() => router.back())}
          className="flex items-center gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            Create New Meeting
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {currentProgram?.title} - Audit #{currentAudit?.auditNo}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Meeting Type Selection */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Meeting Type
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="meetingType">Meeting Type</Label>
              <Select value={meetingType} onValueChange={(value: any) => setMeetingType(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PLANNING">Planning Meeting</SelectItem>
                  <SelectItem value="OPENING">Opening Meeting</SelectItem>
                  <SelectItem value="CLOSING">Closing Meeting</SelectItem>
                  <SelectItem value="MANAGEMENT_REVIEW">Management Review Meeting</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-sm text-gray-600 mt-1">{getMeetingTypeDescription()}</p>
            </div>
          </CardContent>
        </Card>

        {/* Basic Meeting Details */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Meeting Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Meeting title"
                  required
                />
              </div>
              <div>
                <Label htmlFor="scheduledAt">Date & Time</Label>
                <Input
                  id="scheduledAt"
                  type="datetime-local"
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  required
                />
              </div>
              <div>
                <Label htmlFor="duration">Duration (minutes)</Label>
                <Input
                  id="duration"
                  type="number"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  placeholder="120"
                  min="15"
                  max="480"
                />
              </div>
              {meetingType !== 'PLANNING' && (
                <div>
                  <Label htmlFor="venue">Venue</Label>
                  <Input
                    id="venue"
                    value={venue}
                    onChange={(e) => setVenue(e.target.value)}
                    placeholder="Conference Room A"
                  />
                </div>
              )}
            </div>
            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Meeting description..."
                rows={3}
              />
            </div>
          </CardContent>
        </Card>

        {/* Attendees Selection */}
        {meetingType !== 'PLANNING' && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                {getAttendeeLabel()}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loadingUsers ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin" />
                  <span className="ml-2">Loading users...</span>
                </div>
              ) : (
                <div className="space-y-3">
                  {availableUsers.map((user) => (
                    <div key={user.id} className="flex items-center space-x-3 p-3 border rounded-lg">
                      <Checkbox
                        id={user.id}
                        checked={selectedAttendees.includes(user.id)}
                        onChange={(e) => handleAttendeeToggle(user.id)}
                      />
                      <Label htmlFor={user.id} className="flex-1 cursor-pointer">
                        <div className="font-medium">{user.firstName} {user.lastName}</div>
                        <div className="text-sm text-gray-500">{user.email}</div>
                      </Label>
                    </div>
                  ))}
                  {availableUsers.length === 0 && (
                    <p className="text-gray-500 text-center py-4">
                      No eligible users found for this meeting type.
                    </p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Predefined Agendas Preview */}
        {getPredefinedAgendas().length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Predefined Agendas
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {getPredefinedAgendas().map((agenda, index) => (
                  <div key={index} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                    <Badge variant="outline" className="flex-shrink-0">
                      {index + 1}
                    </Badge>
                    <span className="text-sm">{agenda}</span>
                  </div>
                ))}
              </div>
              <p className="text-xs text-gray-500 mt-3">
                These agenda items will be automatically created and can be marked as discussed during the meeting.
              </p>
            </CardContent>
          </Card>
        )}

        {/* Submit Button */}
        <div className="flex justify-end gap-4">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel || (() => router.back())}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={loading || (meetingType !== 'PLANNING' && selectedAttendees.length === 0)}
            className="bg-[#00A79D] hover:bg-[#00A79D]/90 text-white"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Creating...
              </>
            ) : (
              'Create Meeting'
            )}
          </Button>
        </div>
      </form>
    </div>
  );
} 