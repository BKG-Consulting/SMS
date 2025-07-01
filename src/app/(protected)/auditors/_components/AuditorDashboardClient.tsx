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

// Import modular components
import QuickActions from "./QuickActions";
import QuickScheduleMeeting from "./QuickScheduleMeeting";

import AuditAssignmentsTable from "./AuditAssignmentsTable";
import PlanningMeetings from "./PlanningMeetings";

import FindingsTable from "./FindingsTable";
import CorrectiveActions from "./CorrectiveActions";
import Checklists from "./Checklists";
import Notifications from "./Notifications";
import AuditExecution from "./AuditExecution";
import NonConformitiesTable from "./NonConformitiesTable";

interface AuditorDashboardClientProps {
  selectedTimeFrame: string;
}

export default function AuditorDashboardClient({ selectedTimeFrame }: AuditorDashboardClientProps) {
  const router = useRouter();
  const { user: currentUser, accessToken, isAuthenticated, hydrated } = useAuthStore();
  
  // State management
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");
  
  // Data state - properly typed
  const [auditAssignments, setAuditAssignments] = useState<any[]>([]);
  const [auditPlans, setAuditPlans] = useState<any[]>([]);
  const [findings, setFindings] = useState<any[]>([]);
  const [correctiveActions, setCorrectiveActions] = useState<any[]>([]);
  const [checklists, setChecklists] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [overviewData, setOverviewData] = useState({
    totalAssignments: { value: 0, growthRate: 0 },
    activeAssignments: { value: 0, growthRate: 0 },
    totalFindings: { value: 0, growthRate: 0 },
    openFindings: { value: 0, growthRate: 0 },
    criticalFindings: { value: 0, growthRate: 0 },
    totalCorrectiveActions: { value: 0, growthRate: 0 },
    openActions: { value: 0, growthRate: 0 },
    overdueActions: { value: 0, growthRate: 0 },
    totalChecklists: { value: 0, growthRate: 0 },
    completedChecklists: { value: 0, growthRate: 0 },
    upcomingMeetings: { value: 0, growthRate: 0 },
    unreadNotifications: { value: 0, growthRate: 0 }
  });

  // State for meeting scheduling modal
  const [showMeetingModal, setShowMeetingModal] = useState(false);
  const [selectedAuditAssignment, setSelectedAuditAssignment] = useState<any>(null);

  const { setMeetings } = useMeetingsStore();
  const planningMeetings = useMeetingsStore(state => state.meetings);

  // Load data on component mount
  useEffect(() => {
    if (hydrated && isAuthenticated) {
      loadDashboardData();
    }
    // Listen for route changes to this dashboard page and reload data
    const handleRouteChange = (url: string) => {
      if (url.includes('/auditors')) {
        loadDashboardData();
      }
    };
    // Next.js app router does not have events, so use a workaround with focus
    window.addEventListener('focus', loadDashboardData);
    return () => {
      window.removeEventListener('focus', loadDashboardData);
    };
  }, [hydrated, isAuthenticated, selectedTimeFrame]);

  const loadDashboardData = async () => {
    try {
      setIsLoading(true);
      
      // Fetch real data from the auditor dashboard API
      const dashboardData = await getAuditorDashboardData(accessToken || '');
      
      // Debug: log raw planningMeetings data from API
      console.log('DEBUG: RAW planningMeetings from API (dashboard):', dashboardData.planningMeetings);
      
      // Set overview data
      setOverviewData(dashboardData);
      
      // Transform backend data to frontend format
      console.log('DEBUG: Raw auditAssignments from backend:', dashboardData.auditAssignments);
      setAuditAssignments(dashboardData.auditAssignments?.map((assignment: any) => {
        if (!assignment.audit.auditProgram) {
          console.warn('WARNING: Missing auditProgram for assignment:', assignment);
        } else if (!assignment.audit.auditProgram.id) {
          console.warn('WARNING: Missing auditProgram.id for assignment:', assignment);
        }
        return {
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
        };
      }) || []);
      
      setAuditPlans(dashboardData.auditPlans?.map((plan: any) => ({
        id: plan.id,
        title: plan.title,
        status: plan.status,
        auditNo: String(plan.audit.auditNo || ''),
        findings: plan.findings?.length || 0,
        nonConformities: plan.nonConformities?.length || 0,
        correctiveActions: plan.correctiveActions?.length || 0,
        progress: calculatePlanProgress(plan),
        description: plan.description,
        plannedStartDate: plan.plannedStartDate,
        plannedEndDate: plan.plannedEndDate
      })) || []);
      
      setFindings(dashboardData.findings?.map((finding: any) => ({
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
      })) || []);
      
      setCorrectiveActions(dashboardData.correctiveActions?.map((action: any) => ({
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
      })) || []);
      
      setChecklists(dashboardData.checklists?.map((checklist: any) => ({
        id: checklist.id,
        title: checklist.title,
        type: checklist.type,
        status: checklist.status,
        auditNo: String(checklist.auditPlan.audit.auditNo || ''),
        totalItems: checklist.items?.length || 0,
        completedItems: checklist.items?.filter((item: any) => item.completed).length || 0,
        progress: checklist.items?.length > 0 ? 
          Math.round((checklist.items.filter((item: any) => item.completed).length / checklist.items.length) * 100) : 0
      })) || []);
      
      setNotifications(dashboardData.notifications || []);
      
      // Debug: log raw backend data
      console.log('DEBUG raw planningMeetings from backend:', dashboardData.planningMeetings);
      const meetingsData = dashboardData.planningMeetings?.map((meeting: any) => ({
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
      })) || [];
      // Debug: log mapped meetingsData
      console.log('DEBUG mapped meetingsData:', meetingsData);
      setMeetings(meetingsData);
      
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setIsLoading(false);
    }
  };

  // Helper function to calculate audit progress
  const calculateAuditProgress = (audit: any) => {
    // Simple progress calculation based on audit status
    switch (audit.auditProgram.status) {
      case 'DRAFT': return 10;
      case 'UNDER_REVIEW': return 30;
      case 'APPROVED': return 60;
      default: return 0;
    }
  };

  // Helper function to calculate plan progress
  const calculatePlanProgress = (plan: any) => {
    if (!plan.findings || plan.findings.length === 0) return 0;
    
    const totalItems = plan.findings.length + (plan.nonConformities?.length || 0) + (plan.correctiveActions?.length || 0);
    const completedItems = plan.findings.filter((f: any) => f.status === 'CLOSED').length +
                          (plan.nonConformities?.filter((nc: any) => nc.status === 'CLOSED').length || 0) +
                          (plan.correctiveActions?.filter((ca: any) => ca.status === 'COMPLETED').length || 0);
    
    return totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;
  };

  // Event handlers
  const handleCreateMeeting = (auditAssignment: any) => {
    console.log('🔍 handleCreateMeeting called with:', auditAssignment);
    setSelectedAuditAssignment(auditAssignment);
    setShowMeetingModal(true);
    console.log('🔍 Modal state set to true, selectedAuditAssignment:', auditAssignment);
  };

  const handleCreatePlan = () => {
    toast.info("Create plan functionality");
    // router.push("/audits/plans/create");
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

  const handleViewPlan = (planId: string) => {
    router.push(`/audits/plans/${planId}`);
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
    setNotifications(prev => 
      prev.map(n => 
        n.id === notificationId ? { ...n, isRead: true } : n
      )
    );
    toast.success("Marked as read");
  };

  const handleViewNotification = (notification: any) => {
    if (notification.link) {
      router.push(notification.link);
    }
  };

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
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Planning Meetings
            </span>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => window.location.href = '/auditors/planning-meetings'}
            >
              View All Meetings
            </Button>
          </CardTitle>
          <CardDescription>
            Manage and participate in audit planning meetings
          </CardDescription>
        </CardHeader>
        <CardContent>
          <PlanningMeetings 
            meetings={planningMeetings.slice(0, 3)} 
            auditAssignments={auditAssignments}
            onCreateMeeting={() => handleCreateMeeting(null)}
          />
        </CardContent>
      </Card>

      {/* Audit Assignments */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            My Audit Assignments
          </CardTitle>
          <CardDescription>
            Audits you are assigned to as team member or leader
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AuditAssignmentsTable
            assignments={auditAssignments}
            onViewAudit={handleViewAudit}
          />
        </CardContent>
      </Card>

      {/* Audit Execution for Team Leaders */}
      {currentUser?.role === 'TEAM_LEADER' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Play className="h-5 w-5" />
              Audit Execution
            </CardTitle>
            <CardDescription>
              Start and manage audit execution for your assigned audits
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AuditExecution auditAssignments={auditAssignments} />
          </CardContent>
        </Card>
      )}

      {/* Quick Schedule Meeting Modal */}
      {(() => {
        console.log('🔍 Modal render check:', { showMeetingModal, selectedAuditAssignment: !!selectedAuditAssignment });
        return showMeetingModal && selectedAuditAssignment && (
          <QuickScheduleMeeting
            auditAssignment={selectedAuditAssignment}
            accessToken={accessToken || ''}
            autoOpen={true}
            onMeetingCreated={() => {
              setShowMeetingModal(false);
              setSelectedAuditAssignment(null);
              loadDashboardData(); // Refresh data
              toast.success("Planning meeting scheduled successfully!");
            }}
          />
        );
      })()}

      {/* Findings and Non-Conformities */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              Recent Findings
            </CardTitle>
            <CardDescription>
              Latest audit findings from your assigned audits
            </CardDescription>
          </CardHeader>
          <CardContent>
            <FindingsTable
              findings={findings}
              onCreateFinding={handleCreateFinding}
              onViewFinding={handleViewFinding}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <XCircle className="h-5 w-5" />
              Non-Conformities
            </CardTitle>
            <CardDescription>
              Non-conformities requiring attention
            </CardDescription>
          </CardHeader>
          <CardContent>
            <NonConformitiesTable selectedTimeFrame={selectedTimeFrame} />
          </CardContent>
        </Card>
      </div>

      {/* Corrective Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5" />
            Corrective Actions
          </CardTitle>
          <CardDescription>
            Track corrective actions and their progress
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CorrectiveActions
            actions={correctiveActions}
            onCreateAction={handleCreateAction}
            onViewAction={handleViewAction}
          />
        </CardContent>
      </Card>

      {/* Checklists */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ClipboardList className="h-5 w-5" />
            Audit Checklists
          </CardTitle>
          <CardDescription>
            Manage and complete audit checklists
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Checklists
            checklists={checklists}
            onCreateChecklist={handleCreateChecklist}
            onViewChecklist={handleViewChecklist}
          />
        </CardContent>
      </Card>

      {/* Notifications */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            Recent Notifications
          </CardTitle>
          <CardDescription>
            Latest updates and notifications
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Notifications
            notifications={notifications}
            onMarkAsRead={handleMarkAsRead}
            onViewNotification={handleViewNotification}
          />
        </CardContent>
      </Card>
    </div>
  );
} 