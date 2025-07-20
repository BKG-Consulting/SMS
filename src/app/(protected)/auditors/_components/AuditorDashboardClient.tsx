"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {  
  Settings, 
  Loader2,  
  RefreshCw,
  FileText,
} from "lucide-react";
import { toast } from "sonner";
import { useAuthStore } from "@/store/authStore";

import { useMeetingsStore } from '@/store/meetingsStore';
import { useAuditorDashboardData } from "./hooks/useAuditorDashboardData";
import { transformDashboardData, type AuditAssignment, type PlanningMeeting, type Finding, type CorrectiveAction, type Checklist } from "./utils/dataTransformers";
import { subscribeToDashboardRefresh } from "./hooks/useAuditorDashboardData";

import { usePlanningMeetingsData } from "./hooks/usePlanningMeetingsData";
import { useFindingsData } from "./hooks/useFindingsData";
import { fetchAuditReportDocument } from '@/api/auditReportService';

// Import modular components
import QuickActions from "./QuickActions";
import QuickScheduleMeeting from "./QuickScheduleMeeting";


// Import section components
import AuditAssignmentsSection from "./sections/AuditAssignmentsSection";
import PlanningMeetingsSection from "./sections/PlanningMeetingsSection";
import FindingsSection from "./sections/FindingsSection";
import CorrectiveActionsSection from "./sections/CorrectiveActionsSection";
import ChecklistsSection from "./sections/ChecklistsSection";
import NotificationsSection from "./sections/NotificationsSection";
import NonConformitiesSection from "./sections/NonConformitiesSection";
import AuditExecutionSection from "./sections/AuditExecutionSection";
import ImprovementsSection from "./sections/ImprovementsSection";

import { getChecklistById } from "@/api/auditService";
import { useAuditPlanningMeeting } from "@/hooks/useAuditPlanningMeeting";

interface AuditorDashboardClientProps {
  selectedTimeFrame: string;
}

// Minimal UI type for audit selector
interface AssignedAudit {
  auditId: string;
  title: string;
  scope: string[];
}

export default function AuditorDashboardClient({ selectedTimeFrame }: AuditorDashboardClientProps) {
  const router = useRouter();
  const { user: currentUser, accessToken, isAuthenticated, hydrated } = useAuthStore();
  
  // Map auditAssignments to AssignedAudit shape for FindingsSection
  const [activeTab, setActiveTab] = useState("overview");
  const [showMeetingModal, setShowMeetingModal] = useState(false);
  const [selectedAuditAssignment, setSelectedAuditAssignment] = useState<AuditAssignment | null>(null);
  const { setMeetings } = useMeetingsStore();

  // Use optimized hook for dashboard data
  const { data: rawDashboardData, isLoading, error, reload, isStale } = useAuditorDashboardData(
    accessToken || '',
    hydrated,
    isAuthenticated,
    selectedTimeFrame
  );

  // Log raw dashboard data for debugging
  useEffect(() => {
    console.log('rawDashboardData:', rawDashboardData);
  }, [rawDashboardData]);

  // Transform data using memoized transformer
  const dashboardData = useMemo(() => {
    return transformDashboardData(rawDashboardData);
  }, [rawDashboardData]);

  // Memoized derived data to prevent unnecessary recalculations
  const auditAssignments = useMemo(() => 
    dashboardData?.auditAssignments || [], 
    [dashboardData?.auditAssignments]
  );

  // FIX: Move assignedAudits useMemo here, before any early returns
  const assignedAudits: AssignedAudit[] = useMemo(() =>
    auditAssignments.map(a => ({
      auditId: a.auditId || (a as any).audit?.id || '',
      title:
        (a.auditNo ? `Audit #${a.auditNo}` : '') +
        (a.programTitle ? ` (${a.programTitle})` : '') +
        (a.type ? ` [${a.type}]` : ''),
      scope: (a as any).audit?.scope || a.scope || [],
    })),
    [auditAssignments]
  );

  const planningMeetings = useMemo(() => 
    dashboardData?.planningMeetings || [], 
    [dashboardData?.planningMeetings]
  );

  const findings = useMemo(() => 
    dashboardData?.findings || [], 
    [dashboardData?.findings]
  );

  const correctiveActions = useMemo(() => 
    dashboardData?.correctiveActions || [], 
    [dashboardData?.correctiveActions]
  );

  const checklists = useMemo(() => 
    dashboardData?.checklists || [], 
    [dashboardData?.checklists]
  );

  const notifications = useMemo(() => 
    dashboardData?.notifications || [], 
    [dashboardData?.notifications]
  );

  // Streamlined handler for instant planning meeting creation
  const { createMeeting } = useAuditPlanningMeeting(accessToken || "");
  const handleQuickCreatePlanningMeeting = useCallback(
    async (auditAssignment: AuditAssignment) => {
      // 1. Check if a planning meeting already exists for this audit
      const existingMeeting = planningMeetings.find(
        m => m.auditId === auditAssignment.auditId && (m.type === 'PLANNING' || !m.type)
      );
      if (existingMeeting) {
        // Route to the existing meeting
        router.push(`/audits/${auditAssignment.programId}/${auditAssignment.auditId}/planning-meeting?meetingId=${existingMeeting.id}`);
        return;
      }
      // 2. If not, create a new one
      try {
        const now = new Date();
        const scheduledAtLocal = now.toISOString().slice(0, 16); // 'YYYY-MM-DDTHH:mm'
        const meeting = await createMeeting(auditAssignment.auditId, {
          scheduledAtLocal,
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          notes: ""
        });
        toast.success("Planning meeting created!");
        reload();
        router.push(`/audits/${auditAssignment.programId}/${auditAssignment.auditId}/planning-meeting?meetingId=${meeting.id}`);
      } catch (error: any) {
        toast.error(error?.message || "Failed to create planning meeting");
      }
    },
    [createMeeting, reload, router, planningMeetings]
  );

  // Optimized event handlers using useCallback
  const handleCreateMeeting = useCallback((auditAssignment: AuditAssignment) => {
    setSelectedAuditAssignment(auditAssignment);
    setShowMeetingModal(true);
  }, []);

  const handleCreateFinding = useCallback(() => {
    toast.info("Create finding functionality");
  }, []);

  const handleCreateAction = useCallback(() => {
    toast.info("Create action functionality");
  }, []);

  const handleCreateChecklist = useCallback(() => {
    router.push("/auditors/checklists");
  }, [router]);

  const handleViewAudit = useCallback((auditId: string) => {
    router.push(`/audits/${auditId}`);
  }, [router]);

  const handleViewFinding = useCallback((findingId: string) => {
    router.push(`/audits/findings/${findingId}`);
  }, [router]);

  const handleViewAction = useCallback((actionId: string) => {
    router.push(`/audits/actions/${actionId}`);
  }, [router]);

  const handleViewChecklist = useCallback((checklistId: string) => {
    router.push(`/auditors/checklists?checklistId=${checklistId}`);
  }, [router]);

  const handleMarkAsRead = useCallback((notificationId: string) => {
    // Implementation needed
    toast.info("Mark as read functionality");
  }, []);

  const handleViewNotification = useCallback((notification: any) => {
    if (notification.link) {
      router.push(notification.link);
    }
  }, [router]);

  const handleRefresh = useCallback(() => {
    reload();
    toast.success("Dashboard refreshed");
  }, [reload]);

  const handleGenerateReport = useCallback((auditId: string) => {
    router.push(`/auditors/audit-report?auditId=${auditId}`);
  }, [router]);

  // Handle meeting creation success
  const handleMeetingCreated = useCallback(() => {
    setShowMeetingModal(false);
    setSelectedAuditAssignment(null);
    reload();
    toast.success("Planning meeting scheduled successfully!");
  }, [reload]);

  // Auto-refresh when component becomes visible again (e.g., when navigating back from planning meetings)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden && isStale) {
        reload();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isStale, reload]);

  // Also refresh when the component mounts if data is stale
  useEffect(() => {
    if (isStale && !isLoading) {
      reload();
    }
  }, [isStale, isLoading, reload]);

  // Subscribe to dashboard refresh events
  useEffect(() => {
    const unsubscribe = subscribeToDashboardRefresh(() => {
      reload();
    });
    
    return unsubscribe;
  }, [reload]);

  // State to cache report existence by auditId
  const [reportDocs, setReportDocs] = useState<Record<string, { id: string } | null>>({});

  // Fetch report existence for visible audits
  useEffect(() => {
    if (!accessToken || !auditAssignments.length) return;
    auditAssignments.forEach(async (assignment) => {
      if (!assignment.auditId || reportDocs[assignment.auditId]) return;
      // Use assignment.auditNo and assignment.programTitle or similar for title
      const auditNo = typeof assignment.auditNo === 'number' ? assignment.auditNo : 0;
      const auditTitle = assignment.programTitle || assignment.auditId || '';
      const doc = await fetchAuditReportDocument(
        assignment.auditId,
        auditTitle,
        auditNo,
        accessToken
      );
      setReportDocs(prev => ({ ...prev, [assignment.auditId]: doc ? { id: doc.id } : null }));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken, auditAssignments]);

  if (!hydrated) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-200px)]">
        <Loader2 className="h-12 w-12 animate-spin text-gray-500" />
        <span className="ml-4 text-lg text-gray-600">Loading authentication...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-200px)]">
        <div className="text-center">
          <span className="text-red-500 block mb-4">Failed to load dashboard data.</span>
          <Button onClick={handleRefresh} variant="outline">
            <RefreshCw className="h-4 w-4 mr-2" />
            Retry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-gray-600 dark:text-gray-400">
            Welcome back, {currentUser?.firstName} {currentUser?.lastName}
          </p>
          {isStale && (
            <p className="text-sm text-yellow-600 mt-1">
              Showing cached data. Click refresh to get latest updates.
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline">
            {selectedTimeFrame}
          </Badge>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={handleRefresh}
            disabled={isLoading}
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          </Button>
          <Button variant="outline" size="sm">
            <Settings className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Reports Section - Top Level */}
      {auditAssignments.length > 0 && (
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-6 border border-blue-200">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <FileText className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Audit Reports</h3>
                <p className="text-sm text-gray-600">Generate professional audit reports for your assigned audits</p>
              </div>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {auditAssignments.slice(0, 6).map((assignment) => {
              const reportDoc = reportDocs[assignment.auditId];
              // Use programTitle or fallback to auditId as auditTitle
              const auditTitle = assignment.programTitle || assignment.auditId || '';
              // Ensure auditNo is always a number
              const auditNo = typeof assignment.auditNo === 'number' ? assignment.auditNo : 0;
              const isTeamLeader = assignment.role === 'TEAM_LEADER';
              return (
                <div key={assignment.auditId} className="bg-white rounded-lg p-4 border border-blue-200 hover:border-blue-300 transition-colors">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-medium text-gray-900 truncate">
                      {assignment.auditNo ? `Audit #${assignment.auditNo}` : 'Audit'}
                    </h4>
                    <Badge variant="secondary" className="text-xs">
                      {assignment.type || 'Internal'}
                    </Badge>
                  </div>
                  <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                    {assignment.programTitle || 'Audit Program'}
                  </p>
                  {reportDoc ? (
                    <Button
                      size="sm"
                      onClick={() => router.push(`/documents/${reportDoc.id}`)}
                      className="w-full"
                    >
                      <FileText className="h-4 w-4 mr-2" />
                      View Report
                    </Button>
                  ) : isTeamLeader ? (
                    <Button
                      size="sm"
                      onClick={() => handleGenerateReport(assignment.auditId)}
                      className="w-full"
                    >
                      <FileText className="h-4 w-4 mr-2" />
                      Generate Report
                    </Button>
                  ) : (
                    <Button size="sm" className="w-full" disabled>
                      <FileText className="h-4 w-4 mr-2" />
                      Only Team Leader can generate
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
          
          {auditAssignments.length > 6 && (
            <div className="mt-4 text-center">
              <p className="text-sm text-gray-600">
                +{auditAssignments.length - 6} more audits available for reporting
              </p>
            </div>
          )}
        </div>
      )}

      {/* Quick Actions */}
      <QuickActions
        auditAssignments={auditAssignments}
        currentUser={currentUser}
        onScheduleMeeting={handleQuickCreatePlanningMeeting}
      />

      {/* Planning Meetings Section */}
      <PlanningMeetingsSection
        loading={isLoading}
        meetings={planningMeetings.slice(0, 3)}
        auditAssignments={auditAssignments}
        onCreateMeeting={handleQuickCreatePlanningMeeting}
      />

      {/* Audit Assignments */}
      <AuditAssignmentsSection
        loading={isLoading}
        assignments={auditAssignments}
        onViewAudit={handleViewAudit}
      />

      {/* Audit Execution for Team Leaders */}
      {currentUser?.role === 'TEAM_LEADER' && (
        <AuditExecutionSection auditAssignments={auditAssignments} />
      )}

      {/* Quick Schedule Meeting Modal */}
      {showMeetingModal && selectedAuditAssignment && (
        <QuickScheduleMeeting
          auditAssignment={selectedAuditAssignment}
          accessToken={accessToken || ''}
          autoOpen={true}
          onMeetingCreated={handleMeetingCreated}
        />
      )}

      {/* Findings and Non-Conformities - now stacked vertically */}
      <FindingsSection assignedAudits={assignedAudits} />
      <NonConformitiesSection selectedTimeFrame={selectedTimeFrame} />

      {/* Improvement Opportunities - Full Width */}
      <ImprovementsSection selectedTimeFrame={selectedTimeFrame} />

      {/* Corrective Actions */}
      <CorrectiveActionsSection
        actions={correctiveActions}
        onCreateAction={handleCreateAction}
        onViewAction={handleViewAction}
      />

     

    </div>
  );
} 