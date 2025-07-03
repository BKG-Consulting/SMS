"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";


import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {  
  Settings, 
  Loader2,  
} from "lucide-react";
import { toast } from "sonner";
import { useAuthStore } from "@/store/authStore";

import { useMeetingsStore } from '@/store/meetingsStore';
import { useAuditorDashboardData } from "./hooks/useAuditorDashboardData";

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

import { calculateAuditProgress, calculatePlanProgress } from "@/utils/auditUtils";
import { getChecklistById } from "@/api/auditService";

interface AuditorDashboardClientProps {
  selectedTimeFrame: string;
}

// Helper to map backend auditAssignments to flat AuditAssignment shape
function mapAuditAssignments(rawAssignments: any[], auditPlans: any[] = []): any[] {
  return (rawAssignments || []).map((item: any) => {
    const audit = item.audit || {};
    const auditProgram = audit.auditProgram || {};
    // Try to find a related auditPlan for this audit assignment
    const plan = auditPlans.find((p: any) => p.audit && p.audit.auditNo === audit.auditNo);
    return {
      id: item.id,
      auditId: item.auditId ?? '',
      programId: auditProgram.id ?? '',
      role: item.role ?? '',
      status: item.status ?? '',
      auditNo: String(audit.auditNo ?? ''),
      type: audit.type ?? '',
      programTitle: auditProgram.title ?? '',
      programStatus: auditProgram.status ?? '',
      auditStatus: audit.status ?? '',
      startDate: audit.auditDateFrom ?? '',
      endDate: audit.auditDateTo ?? '',
      progress: plan ? calculatePlanProgress(plan) : calculateAuditProgress(audit),
      teamMembers: audit.teamMembers ?? [],
      teamLeaderAppointmentDate: item.teamLeaderAppointmentDate ?? '',
      teamMemberAppointmentDate: item.teamMemberAppointmentDate ?? '',
      appointedAt: item.appointedAt ?? '',
      responseAt: item.responseAt ?? '',
      declineReason: item.declineReason ?? '',
      criteria: item.criteria ?? [],
      objectives: item.objectives ?? [],
      methods: item.methods ?? [],
      scope: item.scope ?? [],
      notes: item.notes ?? '',
      requirements: item.requirements ?? '',
      timetable: item.timetable ?? null,
      createdAt: item.createdAt ?? '',
      updatedAt: item.updatedAt ?? '',
    };
  });
}

export default function AuditorDashboardClient({ selectedTimeFrame }: AuditorDashboardClientProps) {
  const router = useRouter();
  const { user: currentUser, accessToken, isAuthenticated, hydrated } = useAuthStore();
  
  // UI State management
  const [activeTab, setActiveTab] = useState("overview");
  const [showMeetingModal, setShowMeetingModal] = useState(false);
  const [selectedAuditAssignment, setSelectedAuditAssignment] = useState<any>(null);
  const { setMeetings } = useMeetingsStore();

  // Use custom hook for dashboard data
  const { data: dashboardData, isLoading, error, reload } = useAuditorDashboardData(
    accessToken || '',
    hydrated,
    isAuthenticated,
    selectedTimeFrame
  );

  // Log dashboard data for inspection
  useEffect(() => {
    if (dashboardData) {
      // eslint-disable-next-line no-console
      console.log('Auditor Dashboard Data:', dashboardData);
    }
  }, [dashboardData]);

  // Map audit assignments to flat structure for QuickActions and AuditAssignmentsSection
  const auditAssignments = mapAuditAssignments(dashboardData?.auditAssignments, dashboardData?.auditPlans);

  // Map planning meetings to include programId, auditId, auditNo, and programTitle at the top level
  const planningMeetings = (dashboardData?.planningMeetings || []).map((meeting: any) => {
    const mapped = {
      ...meeting,
      programId: meeting.programId || meeting.audit?.auditProgramId || meeting.audit?.auditProgram?.id || '',
      auditId: meeting.auditId || meeting.audit?.id || '',
      auditNo: meeting.auditNo || meeting.audit?.auditNo || '',
      programTitle: meeting.programTitle || meeting.audit?.auditProgram?.title || '',
    };
    // eslint-disable-next-line no-console
    console.log('DEBUG mapped planning meeting:', mapped, 'RAW:', meeting);
    return mapped;
  });

  // Use hook to transform findings
  const findings = useFindingsData(dashboardData?.findings);

  // Event handlers
  const handleCreateMeeting = (auditAssignment: any) => {
    setSelectedAuditAssignment(auditAssignment);
    setShowMeetingModal(true);
  };



  const handleCreateFinding = () => {
    toast.info("Create finding functionality");
    // router.push("/audits/findings/create");
  };

  const handleCreateAction = () => {
    toast.info("Create action functionality");
    // router.push("/audits/actions/create");
  };

  const handleCreateChecklist = () => {
    router.push("/auditors/checklists");
  };

  const handleViewAudit = (auditId: string) => {
    router.push(`/audits/${auditId}`);
  };



  const handleViewFinding = (findingId: string) => {
    router.push(`/audits/findings/${findingId}`);
  };

  const handleViewAction = (actionId: string) => {
    router.push(`/audits/actions/${actionId}`);
  };

  const handleViewChecklist = (checklistId: string) => {
    router.push(`/auditors/checklists?checklistId=${checklistId}`);
  };

  const handleMarkAsRead = (notificationId: string) => {
    // Implementation needed
  };

  const handleViewNotification = (notification: any) => {
    if (notification.link) {
      router.push(notification.link);
    }
  };

  const correctiveActions = dashboardData?.correctiveActions?.map((action: any) => ({
    id: action.id,
    title: action.title,
    actionType: action.actionType,
    priority: action.priority,
    status: action.status,
    progress: action.progress,
    dueDate: action.dueDate,
    assignedTo: action.assignedTo ? `${action.assignedTo.firstName} ${action.assignedTo.lastName}` : 'Unassigned',
    auditNo: String(action.auditPlan.audit.auditNo || ''),
    description: action.description,
    nonConformity: action.nonConformity?.title
  })) || [];

  const checklists = dashboardData?.checklists?.map((checklist: any) => ({
    id: checklist.id,
    title: checklist.title,
    type: checklist.type,
    status: checklist.status,
    auditNo: String(checklist.auditPlan?.audit?.auditNo || ''),
    totalItems: checklist.items?.length || 0,
    completedItems: checklist.items?.filter((item: any) => item.completed).length || 0,
    progress: checklist.items?.length > 0 ? 
      Math.round((checklist.items.filter((item: any) => item.completed).length / checklist.items.length) * 100) : 0,
    auditPlanId: checklist.auditPlan?.id || '',
    auditId: checklist.auditPlan?.audit?.id || '',
    programId: checklist.auditPlan?.audit?.auditProgramId || checklist.auditPlan?.audit?.auditProgram?.id || ''
  })) || [];

  const [notifications, setNotifications] = useState<any[]>([]);
  useEffect(() => {
    setNotifications(dashboardData?.notifications || []);
  }, [dashboardData?.notifications]);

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
        <span className="text-red-500">Failed to load dashboard data.</span>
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
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline">
            {selectedTimeFrame}
          </Badge>
          <Button variant="outline" size="sm">
            <Settings className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Quick Actions */}
      <QuickActions
        auditAssignments={auditAssignments}
        onScheduleMeeting={handleCreateMeeting}
      />

      {/* Planning Meetings Section */}
      <PlanningMeetingsSection
        meetings={planningMeetings.slice(0, 3)}
        auditAssignments={auditAssignments}
        onCreateMeeting={() => handleCreateMeeting(null)}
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
      {(() => {
        return showMeetingModal && selectedAuditAssignment && (
          <QuickScheduleMeeting
            auditAssignment={selectedAuditAssignment}
            accessToken={accessToken || ''}
            autoOpen={true}
            onMeetingCreated={() => {
              setShowMeetingModal(false);
              setSelectedAuditAssignment(null);
              reload(); // Refresh data
              toast.success("Planning meeting scheduled successfully!");
            }}
          />
        );
      })()}

      {/* Findings and Non-Conformities */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <FindingsSection
          findings={findings}
          onCreateFinding={handleCreateFinding}
          onViewFinding={handleViewFinding}
        />
        <NonConformitiesSection selectedTimeFrame={selectedTimeFrame} />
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