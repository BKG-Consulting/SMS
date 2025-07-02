"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Calendar, 
  FileText, 
  AlertTriangle, 
  CheckCircle, 
  Clock, 
  Users,
  Target,
  Plus,
  Eye,
  Edit,
  Trash2,
  Bell,
  ClipboardList,
  TrendingUp,
  BarChart3,
  Settings,
  ArrowRight,
  Loader2,
  Filter,
  Search,
  Play,
  XCircle
} from "lucide-react";
import { toast } from "sonner";
import { useAuthStore } from "@/store/authStore";
import { getAuditorDashboardData } from "../fetch";
import { useMeetingsStore } from '@/store/meetingsStore';
import { useAuditorDashboardData } from "./hooks/useAuditorDashboardData";
import { calculateAuditProgress, calculatePlanProgress } from "@/utils/auditUtils";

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

interface AuditorDashboardClientProps {
  selectedTimeFrame: string;
}

export default function AuditorDashboardClient({ selectedTimeFrame }: AuditorDashboardClientProps) {
  const router = useRouter();
  const { user: currentUser, accessToken, isAuthenticated, hydrated } = useAuthStore();
  
  // UI State management
  const [activeTab, setActiveTab] = useState("overview");
  const [showMeetingModal, setShowMeetingModal] = useState(false);
  const [selectedAuditAssignment, setSelectedAuditAssignment] = useState<any>(null);
  const { setMeetings } = useMeetingsStore();
  const planningMeetings = useMeetingsStore(state => state.meetings);

  // Use custom hook for dashboard data
  const { data: dashboardData, isLoading, error, reload } = useAuditorDashboardData(
    accessToken || '',
    hydrated,
    isAuthenticated,
    selectedTimeFrame
  );

  // Transform and set meetings in store when dashboardData changes
  useEffect(() => {
    if (dashboardData && dashboardData.planningMeetings) {
      const meetingsData = dashboardData.planningMeetings.map((meeting: any) => ({
        id: meeting.id,
        scheduledAt: meeting.scheduledAt,
        auditNo: String(meeting.audit.auditNo || ''),
        programTitle: String(meeting.audit.auditProgram.title || ''),
        attendees: meeting.attendances?.length || 0,
        agendaItems: meeting.agendas?.length || 0,
        notes: meeting.notes,
        auditId: meeting.auditId,
        programId: meeting.audit.auditProgramId,
        createdBy: meeting.createdBy,
        status: meeting.status,
      }));
      setMeetings(meetingsData);
    }
  }, [dashboardData, setMeetings]);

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
    toast.info("Create checklist functionality");
    // router.push("/audits/checklists/create");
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
    router.push(`/audits/checklists/${checklistId}`);
  };

  const handleMarkAsRead = (notificationId: string) => {
    // Implementation needed
  };

  const handleViewNotification = (notification: any) => {
    if (notification.link) {
      router.push(notification.link);
    }
  };

  // Use dashboardData for all data-driven props
  // Example: auditAssignments, findings, etc.
  const auditAssignments = dashboardData?.auditAssignments?.map((assignment: any) => ({
    id: assignment.audit.id,
    auditNo: String(assignment.audit.auditNo || ''),
    type: String(assignment.audit.type || ''),
    programTitle: String(assignment.audit.auditProgram?.title || ''),
    status: String(assignment.audit.auditProgram?.status || ''),
    role: assignment.role,
    startDate: assignment.audit.auditDateFrom,
    endDate: assignment.audit.auditDateTo,
    progress: calculateAuditProgress(assignment.audit),
    auditId: assignment.audit.id,
    programId: assignment.audit.auditProgram?.id || '',
    teamMembers: assignment.audit.teamMembers
  })) || [];


  const findings = dashboardData?.findings?.map((finding: any) => ({
    id: finding.id,
    title: finding.title,
    category: finding.category,
    severity: finding.severity,
    status: finding.status,
    auditNo: String(finding.auditPlan.audit.auditNo || ''),
    createdAt: finding.createdAt,
    description: finding.description,
    clauseNumber: finding.clauseNumber,
    department: finding.department
  })) || [];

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
    auditNo: String(checklist.auditPlan.audit.auditNo || ''),
    totalItems: checklist.items?.length || 0,
    completedItems: checklist.items?.filter((item: any) => item.completed).length || 0,
    progress: checklist.items?.length > 0 ? 
      Math.round((checklist.items.filter((item: any) => item.completed).length / checklist.items.length) * 100) : 0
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