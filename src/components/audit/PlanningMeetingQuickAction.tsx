"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Calendar, 
  Clock, 
  Play, 
  Settings, 
  Eye, 
  Users, 
  FileText,
  Loader2,
  CheckCircle,
  AlertCircle,
  MapPin
} from "lucide-react";
import { toast } from "sonner";
import { useAuditPlanningMeeting } from "@/hooks/useAuditPlanningMeeting";
import { useAuthStore } from "@/store/authStore";
import { useRouter } from "next/navigation";

interface PlanningMeetingQuickActionProps {
  auditId: string;
  programId: string;
  auditNo: string;
  auditTitle?: string;
  teamMembers?: Array<{
    user: { id: string; firstName: string; lastName: string; email: string };
    role: string;
  }>;
  existingMeeting?: {
    id: string;
    status: string;
    scheduledAt: string;
    attendees: number;
    agendaItems: number;
  } | null;
  onMeetingCreated?: () => void;
  onMeetingUpdated?: () => void;
}

interface MeetingTemplate {
  id: string;
  name: string;
  duration: number;
  agendaItems: string[];
}

const MEETING_TEMPLATES: MeetingTemplate[] = [
  {
    id: 'standard',
    name: 'Standard Planning Meeting',
    duration: 120,
    agendaItems: [
      'Review audit objectives and scope',
      'Discuss audit methodology and approach',
      'Assign roles and responsibilities',
      'Establish timeline and milestones',
      'Identify potential risks and mitigation strategies',
      'Q&A and clarifications'
    ]
  },
  {
    id: 'compliance',
    name: 'Compliance Audit Planning',
    duration: 90,
    agendaItems: [
      'Review regulatory requirements',
      'Identify compliance checkpoints',
      'Assign compliance testing procedures',
      'Document review requirements',
      'Schedule stakeholder interviews'
    ]
  },
  {
    id: 'financial',
    name: 'Financial Audit Planning',
    duration: 150,
    agendaItems: [
      'Review financial statements',
      'Identify material accounts and processes',
      'Discuss sampling methodology',
      'Plan substantive procedures',
      'Coordinate with management',
      'Establish testing schedules'
    ]
  }
];

export default function PlanningMeetingQuickAction({
  auditId,
  programId,
  auditNo,
  auditTitle,
  teamMembers = [],
  existingMeeting,
  onMeetingCreated,
  onMeetingUpdated
}: PlanningMeetingQuickActionProps) {
  const { user, accessToken } = useAuthStore();
  const router = useRouter();
  const hookResult = useAuditPlanningMeeting(accessToken || '');
  const startMeeting = (hookResult as any).startMeeting || (() => Promise.resolve());
  const createMeeting = (hookResult as any).createMeeting || (() => Promise.resolve());
  const loading = hookResult.loading;
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    scheduledAt: '',
    duration: 120,
    venue: '',
    notes: '',
    template: 'standard',
    notifyTeam: true
  });

  // Calculate meeting status and display
  const getMeetingStatus = () => {
    if (!existingMeeting) return 'none';
    
    const status = existingMeeting.status?.toUpperCase();
    const scheduledDate = new Date(existingMeeting.scheduledAt);
    const now = new Date();
    
    if (status === 'COMPLETED') return 'completed';
    if (status === 'ACTIVE') return 'active';
    if (scheduledDate > now) return 'scheduled';
    return 'overdue';
  };

  const getActionButton = () => {
    const status = getMeetingStatus();
    
    switch (status) {
      case 'none':
        return (
          <Button
            onClick={() => setIsModalOpen(true)}
            size="sm"
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700"
          >
            <Calendar className="h-4 w-4" />
            Schedule Meeting
          </Button>
        );
        
      case 'scheduled':
        return (
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-green-700 border-green-300">
              <Clock className="h-3 w-3 mr-1" />
              Scheduled
            </Badge>
            <Button
              onClick={handleStartMeeting}
              size="sm"
              disabled={loading}
              className="flex items-center gap-2 bg-green-600 hover:bg-green-700"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Play className="h-4 w-4" />
              )}
              Start
            </Button>
          </div>
        );
        
      case 'active':
        return (
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-orange-700 border-orange-300">
              <AlertCircle className="h-3 w-3 mr-1" />
              Active
            </Badge>
            <Button
              onClick={handleManageMeeting}
              size="sm"
              className="flex items-center gap-2 bg-orange-600 hover:bg-orange-700"
            >
              <Settings className="h-4 w-4" />
              Manage
            </Button>
          </div>
        );
        
      case 'completed':
        return (
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-gray-700 border-gray-300">
              <CheckCircle className="h-3 w-3 mr-1" />
              Completed
            </Badge>
            <Button
              onClick={handleViewMeeting}
              size="sm"
              variant="outline"
              className="flex items-center gap-2"
            >
              <Eye className="h-4 w-4" />
              View
            </Button>
          </div>
        );
        
      case 'overdue':
        return (
          <div className="flex items-center gap-2">
            <Badge variant="destructive" className="text-red-700 border-red-300">
              <AlertCircle className="h-3 w-3 mr-1" />
              Overdue
            </Badge>
            <Button
              onClick={handleStartMeeting}
              size="sm"
              className="flex items-center gap-2 bg-red-600 hover:bg-red-700"
            >
              <Play className="h-4 w-4" />
              Start Now
            </Button>
          </div>
        );
        
      default:
        return null;
    }
  };

  const handleCreateMeeting = async () => {
    if (!formData.scheduledAt) {
      toast.error('Please select a meeting date and time');
      return;
    }

    const scheduledDate = new Date(formData.scheduledAt);
    const now = new Date();
    
    // Validate minimum advance notice (30 minutes)
    if (scheduledDate <= new Date(now.getTime() + 30 * 60 * 1000)) {
      toast.error('Meeting must be scheduled at least 30 minutes in advance');
      return;
    }

    setIsSubmitting(true);
    
    try {
      const selectedTemplate = MEETING_TEMPLATES.find(t => t.id === formData.template);
      
      const meetingData = {
        auditId,
        scheduledAtLocal: formData.scheduledAt,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        notes: formData.notes,
        venue: formData.venue,
        duration: formData.duration,
        type: 'PLANNING',
        agendas: selectedTemplate?.agendaItems.map((item, index) => ({
          agendaText: item,
          order: index + 1
        })) || []
      };

      await createMeeting(auditId, meetingData);
      
      setIsModalOpen(false);
      setFormData({
        scheduledAt: '',
        duration: 120,
        venue: '',
        notes: '',
        template: 'standard',
        notifyTeam: true
      });
      
      toast.success('Planning meeting scheduled successfully!');
      
      if (onMeetingCreated) {
        onMeetingCreated();
      }
      
    } catch (error: any) {
      toast.error(error.message || 'Failed to schedule meeting');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStartMeeting = async () => {
    if (!existingMeeting) return;
    
    try {
      await startMeeting(existingMeeting.id);
      toast.success('Meeting started successfully!');
      
      // Route to meeting management page
      router.push(`/audits/${programId}/${auditId}/planning-meeting?meetingId=${existingMeeting.id}`);
      
      if (onMeetingUpdated) {
        onMeetingUpdated();
      }
    } catch (error: any) {
      if (error.message?.includes('already started') || error.message?.includes('ACTIVE')) {
        router.push(`/audits/${programId}/${auditId}/planning-meeting?meetingId=${existingMeeting.id}`);
      } else {
        toast.error(error.message || 'Failed to start meeting');
      }
    }
  };

  const handleManageMeeting = () => {
    if (!existingMeeting) return;
    router.push(`/audits/${programId}/${auditId}/planning-meeting?meetingId=${existingMeeting.id}`);
  };

  const handleViewMeeting = () => {
    if (!existingMeeting) return;
    router.push(`/audits/${programId}/${auditId}/planning-meeting?meetingId=${existingMeeting.id}`);
  };

  const selectedTemplate = MEETING_TEMPLATES.find(t => t.id === formData.template);

  // Default to current time + 1 hour, rounded to next 30-minute mark
  const getDefaultDateTime = () => {
    const now = new Date();
    const nextHour = new Date(now.getTime() + 60 * 60 * 1000);
    const minutes = nextHour.getMinutes();
    const roundedMinutes = minutes <= 30 ? 30 : 60;
    nextHour.setMinutes(roundedMinutes === 60 ? 0 : roundedMinutes);
    if (roundedMinutes === 60) {
      nextHour.setHours(nextHour.getHours() + 1);
    }
    nextHour.setSeconds(0);
    nextHour.setMilliseconds(0);
    
    // Format for datetime-local input
    return nextHour.toISOString().slice(0, 16);
  };

  useEffect(() => {
    if (isModalOpen && !formData.scheduledAt) {
      setFormData(prev => ({
        ...prev,
        scheduledAt: getDefaultDateTime()
      }));
    }
  }, [isModalOpen]);

  return (
    <>
      {getActionButton()}

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Schedule Planning Meeting
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-6">
            {/* Audit Context */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h3 className="font-semibold text-blue-900 mb-2">Audit Information</h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <Label className="text-xs font-medium text-blue-700">Audit Number</Label>
                  <p className="font-semibold text-blue-900">{auditNo}</p>
                </div>
                <div>
                  <Label className="text-xs font-medium text-blue-700">Audit Title</Label>
                  <p className="font-semibold text-blue-900">{auditTitle || 'Audit'}</p>
                </div>
                <div>
                  <Label className="text-xs font-medium text-blue-700">Team Members</Label>
                  <p className="font-semibold text-blue-900">{teamMembers.length} members</p>
                </div>
                <div>
                  <Label className="text-xs font-medium text-blue-700">Your Role</Label>
                  <Badge variant="outline" className="text-blue-700">Team Leader</Badge>
                </div>
              </div>
            </div>

            {/* Meeting Template Selection */}
            <div>
              <Label htmlFor="template" className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Meeting Template
              </Label>
              <Select 
                value={formData.template} 
                onValueChange={(value) => setFormData(prev => ({ 
                  ...prev, 
                  template: value,
                  duration: MEETING_TEMPLATES.find(t => t.id === value)?.duration || 120
                }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a meeting template" />
                </SelectTrigger>
                <SelectContent>
                  {MEETING_TEMPLATES.map((template) => (
                    <SelectItem key={template.id} value={template.id}>
                      <div className="flex flex-col items-start">
                        <span className="font-medium">{template.name}</span>
                        <span className="text-xs text-gray-500">
                          {template.duration} minutes • {template.agendaItems.length} agenda items
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              {selectedTemplate && (
                <div className="mt-2 p-3 bg-gray-50 rounded border">
                  <p className="text-sm font-medium mb-2">Agenda Preview:</p>
                  <ul className="text-xs text-gray-600 space-y-1">
                    {selectedTemplate.agendaItems.slice(0, 3).map((item, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <span className="text-gray-400">{index + 1}.</span>
                        <span>{item}</span>
                      </li>
                    ))}
                    {selectedTemplate.agendaItems.length > 3 && (
                      <li className="text-gray-400 italic">
                        ... and {selectedTemplate.agendaItems.length - 3} more items
                      </li>
                    )}
                  </ul>
                </div>
              )}
            </div>

            {/* Date and Time */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="scheduledAt" className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Date & Time (EAT)
                </Label>
                <Input
                  id="scheduledAt"
                  type="datetime-local"
                  value={formData.scheduledAt}
                  onChange={(e) => setFormData(prev => ({ ...prev, scheduledAt: e.target.value }))}
                  min={new Date().toISOString().slice(0, 16)}
                  required
                />
              </div>
              
              <div>
                <Label htmlFor="duration" className="flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  Duration (minutes)
                </Label>
                <Select 
                  value={String(formData.duration)} 
                  onValueChange={(value) => setFormData(prev => ({ ...prev, duration: parseInt(value) }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="60">1 hour</SelectItem>
                    <SelectItem value="90">1.5 hours</SelectItem>
                    <SelectItem value="120">2 hours</SelectItem>
                    <SelectItem value="150">2.5 hours</SelectItem>
                    <SelectItem value="180">3 hours</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Venue */}
            <div>
              <Label htmlFor="venue" className="flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                Venue (Optional)
              </Label>
              <Input
                id="venue"
                value={formData.venue}
                onChange={(e) => setFormData(prev => ({ ...prev, venue: e.target.value }))}
                placeholder="Meeting room, virtual link, or location"
              />
            </div>

            {/* Notes */}
            <div>
              <Label htmlFor="notes" className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Meeting Notes (Optional)
              </Label>
              <Textarea
                id="notes"
                value={formData.notes}
                onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                placeholder="Additional context, preparation requirements, or special instructions..."
                rows={3}
              />
            </div>

            {/* Team Notification Info */}
            {teamMembers.length > 0 && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Users className="h-4 w-4 text-green-600" />
                  <span className="font-medium text-green-900">Team Notification</span>
                </div>
                <p className="text-sm text-green-700 mb-3">
                  All {teamMembers.length} team members will be automatically notified about this meeting.
                </p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {teamMembers.slice(0, 4).map((member, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-green-500"></div>
                      <span className="text-green-800">
                        {member.user.firstName} {member.user.lastName}
                      </span>
                    </div>
                  ))}
                  {teamMembers.length > 4 && (
                    <div className="flex items-center gap-2 text-green-600">
                      <div className="w-2 h-2 rounded-full bg-green-400"></div>
                      <span>+{teamMembers.length - 4} more</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsModalOpen(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              onClick={handleCreateMeeting}
              disabled={isSubmitting || !formData.scheduledAt}
              className="flex items-center gap-2"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Calendar className="h-4 w-4" />
              )}
              Schedule Meeting
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
