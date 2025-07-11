"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {  
  Settings, 
  Loader2,  
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { useAuthStore } from "@/store/authStore";

import { useMeetingsStore } from '@/store/meetingsStore';
import { useAuditorDashboardData } from "./hooks/useAuditorDashboardData";
import { transformDashboardData, type AuditAssignment, type PlanningMeeting, type Finding, type CorrectiveAction, type Checklist } from "./utils/dataTransformers";
import { subscribeToDashboardRefresh } from "./hooks/useAuditorDashboardData";

import { usePlanningMeetingsData } from "./hooks/usePlanningMeetingsData";
import { useFindingsData } from "./hooks/useFindingsData";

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

import { calculateAuditProgress, calculatePlanProgress } from "@/utils/auditUtils";
import { getChecklistById } from "@/api/auditService";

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

  if (!hydrated) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-200px)]">
        <Loader2 className="h-12 w-12 animate-spin text-gray-500" />
        <span className="ml-4 text-lg text-gray-600">Loading authentication...</span>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-200px)]">
        <Loader2 className="h-12 w-12 animate-spin text-gray-500" />
        <span className="ml-4 text-lg text-gray-600">Loading Dashboard...</span>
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

      {/* Quick Actions */}
      <QuickActions
        auditAssignments={auditAssignments}
        currentUser={currentUser}
        onScheduleMeeting={handleCreateMeeting}
      />

      {/* Planning Meetings Section */}
      <PlanningMeetingsSection
        meetings={planningMeetings.slice(0, 3)}
        auditAssignments={auditAssignments}
        onCreateMeeting={() => {
          // For general meeting creation, we don't have a specific audit assignment
          // This will be handled by the planning meetings page
          router.push('/auditors/planning-meetings');
        }}
      />

      {/* Audit Assignments */}
      <AuditAssignmentsSection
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

      {/* Findings and Non-Conformities */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <FindingsSection assignedAudits={assignedAudits} />
        <NonConformitiesSection selectedTimeFrame={selectedTimeFrame} />
        <ImprovementsSection />
      </div>

      {/* Corrective Actions */}
      <CorrectiveActionsSection
        actions={correctiveActions}
        onCreateAction={handleCreateAction}
        onViewAction={handleViewAction}
      />

      {/* Checklists */}
      <ChecklistsSection
        checklists={checklists}
        onCreateChecklist={handleCreateChecklist}
        onViewChecklist={handleViewChecklist}
      />

      {/* Notifications */}
      <NotificationsSection
        notifications={notifications}
        onMarkAsRead={handleMarkAsRead}
        onViewNotification={handleViewNotification}
      />
    </div>
  );
} 