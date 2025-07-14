import { calculateAuditProgress } from "@/utils/auditUtils";
import { convertRawAudit, RawAudit } from '@/api/auditProgramService';

// Type definitions for better type safety
export interface AuditAssignment {
  id: string;
  auditId: string;
  programId: string;
  tenantId: string;
  role: 'TEAM_LEADER' | 'TEAM_MEMBER';
  status: string;
  auditNo: string;
  type: string;
  programTitle: string;
  programStatus: string;
  auditStatus: string;
  startDate: string;
  endDate: string;
  progress: number;
  teamMembers: any[];
  teamLeaderAppointmentDate: string;
  teamMemberAppointmentDate: string;
  appointedAt: string;
  responseAt: string;
  declineReason: string;
  criteria: any[];
  objectives: any[];
  methods: any[];
  scope: any[];
  notes: string;
  requirements: string;
  timetable: any;
  createdAt: string;
  updatedAt: string;
}

export interface PlanningMeeting {
  id: string;
  programId: string;
  auditId: string;
  auditNo: string;
  programTitle: string;
  title: string;
  description: string;
  scheduledAt: string;
  duration: number;
  status: string;
  meetingType: string;
  type: string;
  attendances: any[];
  agendas: any[];
  audit: any;
}

export interface Finding {
  id: string;
  title: string;
  description: string;
  severity: string;
  status: string;
  category: string;
  auditNo: string;
  programTitle: string;
  createdAt: string;
  updatedAt: string;
}

export interface CorrectiveAction {
  id: string;
  title: string;
  actionType: string;
  priority: string;
  status: string;
  progress: number;
  dueDate: string;
  assignedTo: string;
  auditNo: string;
  description: string;
  nonConformity: string;
}

export interface Checklist {
  id: string;
  title: string;
  type: string;
  status: string;
  auditNo: string;
  totalItems: number;
  completedItems: number;
  progress: number;
  auditPlanId: string;
  auditId: string;
  programId: string;
}

// Memoized transformers to avoid unnecessary recalculations
const transformers = {
  // Transform audit assignments to flat structure
  auditAssignments: (rawAssignments: any[], auditPlans: any[] = []): AuditAssignment[] => {
    if (!Array.isArray(rawAssignments)) return [];
    
    return rawAssignments.map((item: any) => {
      const audit = item.audit || {};
      const auditProgram = audit.auditProgram || {};
      const plan = auditPlans.find((p: any) => p.audit && p.audit.auditNo === audit.auditNo);
      
      return {
        id: item.id || '',
        auditId: item.auditId || '',
        programId: auditProgram.id || '',
        tenantId: auditProgram.tenantId || '',
        role: item.role || 'TEAM_MEMBER',
        status: item.status || '',
        auditNo: String(audit.auditNo || ''),
        type: audit.type || '',
        programTitle: auditProgram.title || '',
        programStatus: auditProgram.status || '',
        auditStatus: audit.status || '',
        startDate: audit.auditDateFrom || '',
        endDate: audit.auditDateTo || '',
        progress: plan ? 0 : calculateAuditProgress(audit), // TODO: implement plan progress if needed
        teamMembers: Array.isArray(audit.teamMembers) ? audit.teamMembers : [],
        teamLeaderAppointmentDate: item.teamLeaderAppointmentDate || '',
        teamMemberAppointmentDate: item.teamMemberAppointmentDate || '',
        appointedAt: item.appointedAt || '',
        responseAt: item.responseAt || '',
        declineReason: item.declineReason || '',
        criteria: item.criteria || [],
        objectives: item.objectives || [],
        methods: item.methods || [],
        scope: audit.scope || [],
        notes: item.notes || '',
        requirements: item.requirements || '',
        timetable: item.timetable || null,
        createdAt: item.createdAt || '',
        updatedAt: item.updatedAt || '',
      };
    });
  },

  // Transform planning meetings
  planningMeetings: (meetings: any[]): PlanningMeeting[] => {
    if (!Array.isArray(meetings)) return [];
    
    return meetings.map((meeting: any) => ({
      id: meeting.id || '',
      programId: meeting.programId || meeting.audit?.auditProgramId || meeting.audit?.auditProgram?.id || '',
      auditId: meeting.auditId || meeting.audit?.id || '',
      auditNo: meeting.auditNo || meeting.audit?.auditNo || '',
      programTitle: meeting.programTitle || meeting.audit?.auditProgram?.title || '',
      title: meeting.title || '',
      description: meeting.description || '',
      scheduledAt: meeting.scheduledAt || '',
      duration: meeting.duration || 0,
      status: meeting.status || '',
      meetingType: meeting.meetingType || meeting.type || '',
      type: meeting.type || meeting.meetingType || '',
      attendances: meeting.attendances || [],
      agendas: meeting.agendas || [],
      audit: meeting.audit || {},
    }));
  },

  // Transform findings
  findings: (findings: any[]): Finding[] => {
    if (!Array.isArray(findings)) return [];
    
    return findings.map((finding: any) => ({
      id: finding.id || '',
      title: finding.title || '',
      description: finding.description || '',
      severity: finding.severity || '',
      status: finding.status || '',
      category: finding.category || '',
      auditNo: finding.auditPlan?.audit?.auditNo || '',
      programTitle: finding.auditPlan?.audit?.auditProgram?.title || '',
      createdAt: finding.createdAt || '',
      updatedAt: finding.updatedAt || '',
    }));
  },

  // Transform corrective actions
  correctiveActions: (actions: any[]): CorrectiveAction[] => {
    if (!Array.isArray(actions)) return [];
    
    return actions.map((action: any) => ({
      id: action.id || '',
      title: action.title || '',
      actionType: action.actionType || '',
      priority: action.priority || '',
      status: action.status || '',
      progress: action.progress || 0,
      dueDate: action.dueDate || '',
      assignedTo: action.assignedTo ? `${action.assignedTo.firstName} ${action.assignedTo.lastName}` : 'Unassigned',
      auditNo: String(action.auditPlan?.audit?.auditNo || ''),
      description: action.description || '',
      nonConformity: action.nonConformity?.title || '',
    }));
  },

  // Transform checklists
  checklists: (checklists: any[]): Checklist[] => {
    if (!Array.isArray(checklists)) return [];
    
    return checklists.map((checklist: any) => {
      const totalItems = checklist.items?.length || 0;
      const completedItems = checklist.items?.filter((item: any) => item.completed).length || 0;
      
      return {
        id: checklist.id || '',
        title: checklist.title || '',
        type: checklist.type || '',
        status: checklist.status || '',
        auditNo: String(checklist.auditPlan?.audit?.auditNo || ''),
        totalItems,
        completedItems,
        progress: totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0,
        auditPlanId: checklist.auditPlan?.id || '',
        auditId: checklist.auditPlan?.audit?.id || '',
        programId: checklist.auditPlan?.audit?.auditProgramId || checklist.auditPlan?.audit?.auditProgram?.id || '',
      };
    });
  },
};

// Main transformer function that processes all dashboard data
export const transformDashboardData = (rawData: any) => {
  if (!rawData) return null;
  
  return {
    // Overview metrics (keep as is)
    totalAssignments: rawData.totalAssignments,
    activeAssignments: rawData.activeAssignments,
    totalFindings: rawData.totalFindings,
    openFindings: rawData.openFindings,
    criticalFindings: rawData.criticalFindings,
    totalCorrectiveActions: rawData.totalCorrectiveActions,
    openActions: rawData.openActions,
    overdueActions: rawData.overdueActions,
    totalChecklists: rawData.totalChecklists,
    completedChecklists: rawData.completedChecklists,
    upcomingMeetings: rawData.upcomingMeetings,
    unreadNotifications: rawData.unreadNotifications,
    
    // Transform detailed data
    auditAssignments: transformers.auditAssignments(rawData.auditAssignments, rawData.auditPlans),
    planningMeetings: transformers.planningMeetings(rawData.planningMeetings),
    auditPlans: rawData.auditPlans || [],
    findings: transformers.findings(rawData.findings),
    correctiveActions: transformers.correctiveActions(rawData.correctiveActions),
    checklists: transformers.checklists(rawData.checklists),
    notifications: rawData.notifications || [],
  };
};

// Export individual transformers for specific use cases
export { transformers }; 

// Utility to convert AuditAssignment to strict Audit type
export function auditAssignmentToAudit(assignment: AuditAssignment) {
  const raw: RawAudit = {
    id: assignment.auditId,
    auditNo: Number(assignment.auditNo),
    type: assignment.type,
    objectives: Array.isArray((assignment as any).objectives) ? (assignment as any).objectives : [],
    scope: assignment.scope || [],
    criteria: Array.isArray((assignment as any).criteria) ? (assignment as any).criteria : [],
    methods: Array.isArray((assignment as any).methods) ? (assignment as any).methods : [],
    status: assignment.status,
    auditDateFrom: assignment.startDate || '',
    auditDateTo: assignment.endDate || '',
    teamLeaderAppointmentDate: (assignment as any).teamLeaderAppointmentDate || '',
    teamMemberAppointmentDate: (assignment as any).teamMemberAppointmentDate || '',
    followUpDateFrom: '',
    followUpDateTo: '',
    managementReviewDateFrom: '',
    managementReviewDateTo: '',
    auditProgramId: assignment.programId,
    tenantId: '',
    createdAt: (assignment as any).createdAt || '',
    updatedAt: (assignment as any).updatedAt || '',
    teamMembers: assignment.teamMembers || [],
    auditProgram: {
      id: assignment.programId,
      title: assignment.programTitle,
      status: assignment.programStatus,
    },
  };
  return convertRawAudit(raw);
} 