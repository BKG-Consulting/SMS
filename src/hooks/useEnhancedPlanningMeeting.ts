import { useState, useEffect } from 'react';
import { useAuthStore } from '@/store/authStore';
import { toast } from 'sonner';
import { planningMeetingService } from '@/api/planningMeetingService';

export interface MeetingTemplate {
  id: string;
  name: string;
  duration: number;
  agendaItems: string[];
  description?: string;
}

export interface QuickActionState {
  status: 'none' | 'scheduled' | 'active' | 'completed' | 'overdue';
  meetingId?: string;
  scheduledAt?: string;
  attendees?: number;
  agendaItems?: number;
}

export interface PlanningMeetingAnalytics {
  totalMeetings: number;
  completedMeetings: number;
  averageDuration: number;
  averageAttendanceRate: number;
  agendaCompletionRate: number;
  teamLeaderEfficiency: number;
}

/**
 * Enhanced hook for planning meeting management with professional workflow features
 */
export function useEnhancedPlanningMeeting() {
  const { accessToken, user } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quickActions, setQuickActions] = useState<Record<string, QuickActionState>>({});
  const [analytics, setAnalytics] = useState<PlanningMeetingAnalytics | null>(null);

  // Default meeting templates
  const defaultTemplates: MeetingTemplate[] = [
    {
      id: 'standard',
      name: 'Standard Planning Meeting',
      duration: 120,
      description: 'Comprehensive planning session for general audits',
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
      description: 'Focused planning for regulatory compliance audits',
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
      description: 'Detailed planning for financial statement audits',
      agendaItems: [
        'Review financial statements',
        'Identify material accounts and processes',
        'Discuss sampling methodology',
        'Plan substantive procedures',
        'Coordinate with management',
        'Establish testing schedules'
      ]
    },
    {
      id: 'operational',
      name: 'Operational Audit Planning',
      duration: 105,
      description: 'Planning session for operational efficiency audits',
      agendaItems: [
        'Review operational processes',
        'Identify key performance indicators',
        'Plan process walkthroughs',
        'Assign testing responsibilities',
        'Schedule management interviews'
      ]
    },
    {
      id: 'it',
      name: 'IT Audit Planning',
      duration: 135,
      description: 'Technical planning for IT security and controls audits',
      agendaItems: [
        'Review IT infrastructure',
        'Identify critical systems and controls',
        'Plan technical testing procedures',
        'Coordinate with IT management',
        'Establish data access requirements',
        'Review cybersecurity frameworks'
      ]
    }
  ];

  /**
   * Create a planning meeting with enhanced features
   */
  const createEnhancedMeeting = async (auditId: string, data: {
    scheduledAtLocal: string;
    timeZone: string;
    notes?: string;
    venue?: string;
    duration?: number;
    template?: string;
    agendas?: Array<{ agendaText: string; order: number }>;
    notifyTeam?: boolean;
  }) => {
    if (!accessToken) throw new Error('Authentication required');

    setLoading(true);
    setError(null);

    try {
      const template = defaultTemplates.find(t => t.id === data.template);
      
      const meetingData = {
        auditId,
        scheduledAtLocal: data.scheduledAtLocal,
        timeZone: data.timeZone,
        notes: data.notes || '',
        venue: data.venue || '',
        duration: data.duration || template?.duration || 120,
        type: "PLANNING" as "PLANNING",
        agendas: data.agendas || template?.agendaItems.map((item, index) => ({
          agendaText: item,
          order: index + 1
        })) || []
      };

      const response = await planningMeetingService.createPlanningMeeting(auditId, meetingData);
      
      // Update quick actions state
      setQuickActions(prev => ({
        ...prev,
        [auditId]: {
          status: 'scheduled',
          meetingId: response.meeting.id,
          scheduledAt: response.meeting.scheduledAt,
          attendees: 0,
          agendaItems: response.meeting.agendas?.length || 0
        }
      }));

      return response.meeting;
    } catch (error: any) {
      setError(error.message);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  /**
   * Start a meeting with enhanced notifications
   */
  const startMeetingWithNotifications = async (meetingId: string) => {
    if (!accessToken) throw new Error('Authentication required');

    setLoading(true);
    setError(null);

    try {
      const response = await planningMeetingService.startPlanningMeeting(meetingId);
      
      // Update quick actions state for the associated audit
      setQuickActions(prev => {
        const updated = { ...prev };
        Object.keys(updated).forEach(auditId => {
          if (updated[auditId].meetingId === meetingId) {
            updated[auditId] = {
              ...updated[auditId],
              status: 'active'
            };
          }
        });
        return updated;
      });

      toast.success('Meeting started successfully! Team members have been notified.');
      return response.meeting;
    } catch (error: any) {
      setError(error.message);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  /**
   * Complete a meeting with analytics tracking
   */
  const completeMeetingWithAnalytics = async (meetingId: string, analyticsData?: {
    duration?: number;
    attendanceRate?: number;
    agendaCompletionRate?: number;
    effectivenessScore?: number;
  }) => {
    if (!accessToken) throw new Error('Authentication required');

    setLoading(true);
    setError(null);

    try {
      const response = await planningMeetingService.completePlanningMeeting(meetingId);
      
      // Update quick actions state
      setQuickActions(prev => {
        const updated = { ...prev };
        Object.keys(updated).forEach(auditId => {
          if (updated[auditId].meetingId === meetingId) {
            updated[auditId] = {
              ...updated[auditId],
              status: 'completed'
            };
          }
        });
        return updated;
      });

      // Track analytics if provided
      if (analyticsData) {
        await trackMeetingAnalytics(meetingId, analyticsData);
      }

      toast.success('Meeting completed successfully! Summary has been sent to all participants.');
      return response.meeting;
    } catch (error: any) {
      setError(error.message);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  /**
   * Track meeting analytics
   */
  const trackMeetingAnalytics = async (meetingId: string, data: {
    duration?: number;
    attendanceRate?: number;
    agendaCompletionRate?: number;
    effectivenessScore?: number;
  }) => {
    // This would typically send analytics data to the backend
    // For now, we'll just log it
    console.log('Meeting analytics tracked:', { meetingId, ...data });
  };

  /**
   * Get quick action state for an audit
   */
  const getQuickActionState = (auditId: string, existingMeeting?: any): QuickActionState => {
    // Check cached state first
    if (quickActions[auditId]) {
      return quickActions[auditId];
    }

    // Calculate state from existing meeting data
    if (!existingMeeting) {
      return { status: 'none' };
    }

    const status = existingMeeting.status?.toLowerCase();
    const scheduledDate = new Date(existingMeeting.scheduledAt);
    const now = new Date();

    let calculatedStatus: QuickActionState['status'] = 'none';
    
    if (status === 'completed') {
      calculatedStatus = 'completed';
    } else if (status === 'active') {
      calculatedStatus = 'active';
    } else if (scheduledDate > now) {
      calculatedStatus = 'scheduled';
    } else {
      calculatedStatus = 'overdue';
    }

    const state: QuickActionState = {
      status: calculatedStatus,
      meetingId: existingMeeting.id,
      scheduledAt: existingMeeting.scheduledAt,
      attendees: existingMeeting.attendees || 0,
      agendaItems: existingMeeting.agendaItems || 0
    };

    // Cache the state
    setQuickActions(prev => ({
      ...prev,
      [auditId]: state
    }));

    return state;
  };

  /**
   * Batch create meetings for multiple audits
   */
  const bulkCreateMeetings = async (audits: Array<{
    auditId: string;
    scheduledAt: string;
    template?: string;
  }>) => {
    const results = [];
    const errors = [];

    for (const audit of audits) {
      try {
        const meeting = await createEnhancedMeeting(audit.auditId, {
          scheduledAtLocal: audit.scheduledAt,
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          template: audit.template || 'standard'
        });
        results.push(meeting);
      } catch (error: any) {
        errors.push({ auditId: audit.auditId, error: error.message });
      }
    }

    if (errors.length > 0) {
      toast.error(`Failed to create ${errors.length} meetings. Check console for details.`);
      console.error('Bulk meeting creation errors:', errors);
    }

    if (results.length > 0) {
      toast.success(`Successfully created ${results.length} meetings!`);
    }

    return { created: results, errors };
  };

  /**
   * Get meeting analytics for team leader
   */
  const fetchAnalytics = async (timeframe?: '7d' | '30d' | '90d') => {
    if (!accessToken) return null;

    setLoading(true);
    try {
      // This would typically fetch from an analytics endpoint
      // For now, return mock data
      const mockAnalytics: PlanningMeetingAnalytics = {
        totalMeetings: 12,
        completedMeetings: 10,
        averageDuration: 95,
        averageAttendanceRate: 87.5,
        agendaCompletionRate: 92.3,
        teamLeaderEfficiency: 89.2
      };

      setAnalytics(mockAnalytics);
      return mockAnalytics;
    } catch (error: any) {
      setError(error.message);
      return null;
    } finally {
      setLoading(false);
    }
  };

  return {
    // State
    loading,
    error,
    analytics,
    templates: defaultTemplates,
    quickActions,

    // Actions
    createEnhancedMeeting,
    startMeetingWithNotifications,
    completeMeetingWithAnalytics,
    getQuickActionState,
    bulkCreateMeetings,
    fetchAnalytics,
    trackMeetingAnalytics,

    // Utilities
    clearError: () => setError(null),
    refreshQuickActions: () => setQuickActions({})
  };
}
