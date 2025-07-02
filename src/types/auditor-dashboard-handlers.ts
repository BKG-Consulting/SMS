export interface AuditorDashboardHandlersArgs {
  router: any; // Next.js router instance
  toast: any; // Toast notification instance
  reload: () => void;
  setShowMeetingModal: (show: boolean) => void;
  setSelectedAuditAssignment: (assignment: any) => void;
  setNotifications: React.Dispatch<React.SetStateAction<any[]>>;
}

export interface AuditorDashboardHandlers {
  handleCreateMeeting: (auditAssignment: any) => void;
  handleCreatePlan: () => void;
  handleCreateFinding: () => void;
  handleCreateAction: () => void;
  handleCreateChecklist: () => void;
  handleViewAudit: (auditId: string) => void;
  handleViewPlan: (planId: string) => void;
  handleViewFinding: (findingId: string) => void;
  handleViewAction: (actionId: string) => void;
  handleViewChecklist: (checklistId: string) => void;
  handleMarkAsRead: (notificationId: string) => void;
  handleViewNotification: (notification: any) => void;
} 