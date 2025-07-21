"use client";

import React, { useEffect, useCallback, useState, useMemo } from "react";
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

import { useAuditorDashboardStore } from "@/store/auditorDashboardStore";
import { useMeetingsStore } from '@/store/meetingsStore';
import { useFindingsData } from "./hooks/useFindingsData";
import { fetchAuditReportDocument } from '@/api/auditReportService';

// Import modular components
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
import { AuditProgramTable } from "@/app/(protected)/audits/_components/AuditProgramTable";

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
  const { user: currentUser, accessToken, hydrated } = useAuthStore();
  const { data, loading, error, fetchDashboardData } = useAuditorDashboardStore();

  useEffect(() => {
    if (accessToken) fetchDashboardData(accessToken);
  }, [accessToken, fetchDashboardData]);

  const auditAssignments = data?.assignments || [];
  const planningMeetings = data?.meetings || [];
  const findings = data?.findings || [];
  const correctiveActions = data?.correctiveActions || [];
  const notifications = data?.notifications || [];

  // Handler for instant planning meeting creation
  const { createMeeting } = useAuditPlanningMeeting(accessToken || "");
  const handleQuickCreatePlanningMeeting = useCallback(
    async (auditAssignment: any) => {
      const existingMeeting = planningMeetings.find(
        (m: any) => m.auditId === auditAssignment.auditId && (m.type === 'PLANNING' || !m.type)
      );
      if (existingMeeting) {
        router.push(`/audits/${auditAssignment.programId}/${auditAssignment.auditId}/planning-meeting?meetingId=${existingMeeting.id}`);
        return;
      }
      try {
        const now = new Date();
        const scheduledAtLocal = now.toISOString().slice(0, 16);
        const meeting = await createMeeting(auditAssignment.auditId, {
          scheduledAtLocal,
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          notes: ""
        });
        toast.success("Planning meeting created!");
        if (accessToken) fetchDashboardData(accessToken);
        router.push(`/audits/${auditAssignment.programId}/${auditAssignment.auditId}/planning-meeting?meetingId=${meeting.id}`);
      } catch (error: any) {
        toast.error(error?.message || "Failed to create planning meeting");
      }
    },
    [createMeeting, router, planningMeetings, fetchDashboardData, accessToken]
  );

  // Optimized event handlers using useCallback
  const handleCreateMeeting = useCallback((auditAssignment: any) => {
    handleQuickCreatePlanningMeeting(auditAssignment);
  }, [handleQuickCreatePlanningMeeting]);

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
    toast.info("Mark as read functionality");
  }, []);

  const handleViewNotification = useCallback((notification: any) => {
    if (notification.link) {
      router.push(notification.link);
    }
  }, [router]);

  const handleRefresh = useCallback(() => {
    if (accessToken) fetchDashboardData(accessToken);
    toast.success("Dashboard refreshed");
  }, [fetchDashboardData, accessToken]);

  const handleGenerateReport = useCallback((auditId: string) => {
    router.push(`/auditors/audit-report?auditId=${auditId}`);
  }, [router]);

  const handleMeetingCreated = useCallback(() => {
    if (accessToken) fetchDashboardData(accessToken);
    toast.success("Planning meeting scheduled successfully!");
  }, [fetchDashboardData, accessToken]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden && error && accessToken) {
        fetchDashboardData(accessToken);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [error, fetchDashboardData, accessToken]);

  useEffect(() => {
    if (error && !loading && accessToken) {
      fetchDashboardData(accessToken);
    }
  }, [error, loading, fetchDashboardData, accessToken]);

  // State to cache report existence by auditId
  const [reportDocs, setReportDocs] = useState<Record<string, { id: string } | null>>({});
  useEffect(() => {
    if (!accessToken || !auditAssignments.length) return;
    auditAssignments.forEach(async (assignment: any) => {
      if (!assignment.auditId || reportDocs[assignment.auditId]) return;
      const auditNo = typeof assignment.auditNo === 'number' ? assignment.auditNo : 0;
      const auditTitle = assignment.programTitle || assignment.auditId || '';
      const doc = await fetchAuditReportDocument(
        assignment.auditId,
        auditTitle,
        auditNo,
        accessToken
      );
      setReportDocs((prev: any) => ({ ...prev, [assignment.auditId]: doc ? { id: doc.id } : null }));
    });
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
          <Button onClick={() => accessToken && fetchDashboardData(accessToken)} variant="outline">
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
          {error && ( // Use error state from store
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
            disabled={loading}
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </Button>
          <Button variant="outline" size="sm">
            <Settings className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Audit Programs Table (replaces QuickActions) */}
      <AuditProgramTable />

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

      {/* Planning Meetings Section */}
      <PlanningMeetingsSection
        loading={loading}
        meetings={planningMeetings.slice(0, 3)}
        auditAssignments={auditAssignments}
        onCreateMeeting={handleQuickCreatePlanningMeeting}
      />

      {/* Audit Assignments */}
      <AuditAssignmentsSection
        loading={loading}
        assignments={auditAssignments}
        onViewAudit={handleViewAudit}
      />

      {/* Audit Execution for Team Leaders */}
      {currentUser?.role === 'TEAM_LEADER' && (
        <AuditExecutionSection auditAssignments={auditAssignments} />
      )}

      {/* Quick Schedule Meeting Modal */}
      {/* This state is removed, so this modal will not open */}
      {/* {showMeetingModal && selectedAuditAssignment && (
        <QuickScheduleMeeting
          auditAssignment={selectedAuditAssignment}
          accessToken={accessToken || ''}
          autoOpen={true}
          onMeetingCreated={handleMeetingCreated}
        />
      )} */}

      {/* Findings and Non-Conformities - now stacked vertically */}
      {/* <FindingsSection findings={findings} /> */}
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