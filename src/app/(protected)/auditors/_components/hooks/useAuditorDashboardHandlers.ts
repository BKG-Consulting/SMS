import { useCallback } from "react";
import { AuditorDashboardHandlersArgs, AuditorDashboardHandlers } from "@/types/auditor-dashboard-handlers";

export function useAuditorDashboardHandlers({
  router,
  toast,
  reload,
  setShowMeetingModal,
  setSelectedAuditAssignment,
  setNotifications
}: AuditorDashboardHandlersArgs): AuditorDashboardHandlers {
  const handleCreateMeeting = useCallback((auditAssignment: any) => {
    setSelectedAuditAssignment(auditAssignment);
    setShowMeetingModal(true);
  }, [setSelectedAuditAssignment, setShowMeetingModal]);

  const handleCreatePlan = useCallback(() => {
    toast.info("Create plan functionality");
  }, [toast]);

  const handleCreateFinding = useCallback(() => {
    toast.info("Create finding functionality");
  }, [toast]);

  const handleCreateAction = useCallback(() => {
    toast.info("Create action functionality");
  }, [toast]);

  const handleCreateChecklist = useCallback(() => {
    toast.info("Create checklist functionality");
  }, [toast]);

  const handleViewAudit = useCallback((auditId: string) => {
    router.push(`/audits/${auditId}`);
  }, [router]);

  const handleViewPlan = useCallback((planId: string) => {
    router.push(`/audits/plans/${planId}`);
  }, [router]);

  const handleViewFinding = useCallback((findingId: string) => {
    router.push(`/audits/findings/${findingId}`);
  }, [router]);

  const handleViewAction = useCallback((actionId: string) => {
    router.push(`/audits/actions/${actionId}`);
  }, [router]);

  const handleViewChecklist = useCallback((checklistId: string) => {
    router.push(`/audits/checklists/${checklistId}`);
  }, [router]);

  const handleMarkAsRead = useCallback((notificationId: string) => {
    setNotifications((prev: any[]) =>
      prev.map(n => n.id === notificationId ? { ...n, isRead: true } : n)
    );
    toast.success("Marked as read");
  }, [setNotifications, toast]);

  const handleViewNotification = useCallback((notification: any) => {
    if (notification.link) router.push(notification.link);
  }, [router]);

  return {
    handleCreateMeeting,
    handleCreatePlan,
    handleCreateFinding,
    handleCreateAction,
    handleCreateChecklist,
    handleViewAudit,
    handleViewPlan,
    handleViewFinding,
    handleViewAction,
    handleViewChecklist,
    handleMarkAsRead,
    handleViewNotification,
  };
} 