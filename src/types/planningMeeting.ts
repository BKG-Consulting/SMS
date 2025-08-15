export interface PlanningMeeting {
  id: string;
  auditId: string;
  scheduledAt: string;
  scheduledAtLocal?: string;
  timeZone?: string;
  notes?: string;
  status: 'UPCOMING' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  type: 'PLANNING' | 'OPENING' | 'CLOSING' | 'MANAGEMENT_REVIEW';
  archived: boolean;
  createdAt: string;
  updatedAt: string;
  
  // Relations
  audit?: {
    id: string;
    auditNo: string;
    type: string;
    auditProgram?: {
      id: string;
      title: string;
      tenantId: string;
    };
    teamMembers?: Array<{
      id: string;
      userId: string;
      role: string;
      user: {
        id: string;
        firstName: string;
        lastName: string;
        email: string;
      };
    }>;
  };
  createdBy?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  attendances?: MeetingAttendance[];
  agendas?: MeetingAgenda[];
}

export interface MeetingAttendance {
  id: string;
  meetingId: string;
  userId: string;
  present: boolean;
  remarks?: string;
  joinedAt?: string;
  createdAt: string;
  updatedAt: string;
  user?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
}

export interface MeetingAgenda {
  id: string;
  meetingId: string;
  agendaText: string;
  order: number;
  discussed?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePlanningMeetingData {
  auditId: string;
  scheduledAtLocal: string;
  timeZone?: string;
  notes?: string;
  type?: 'PLANNING' | 'OPENING' | 'CLOSING' | 'MANAGEMENT_REVIEW';
}

export interface UpdatePlanningMeetingData {
  notes?: string;
  status?: 'UPCOMING' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
}

export interface AttendanceData {
  userId: string;
  present: boolean;
  remarks?: string;
}

export interface AgendaData {
  agendaText: string;
  order: number;
}

export interface PlanningMeetingStats {
  total: number;
  active: number;
  completed: number;
  cancelled: number;
  upcoming: number;
  today: number;
}

export interface MeetingFilters {
  status: 'all' | 'upcoming' | 'active' | 'completed' | 'cancelled';
  type: 'all' | 'PLANNING' | 'OPENING' | 'CLOSING';
  search: string;
  dateRange?: {
    start: string;
    end: string;
  };
}

export interface MeetingParticipant {
  id: string;
  userId: string;
  role: 'TEAM_LEADER' | 'TEAM_MEMBER';
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED';
  appointedAt: string;
  responseAt?: string;
  declineReason?: string;
  
  // Relations
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
}

export interface MeetingState {
  meetings: PlanningMeeting[];
  currentMeeting: PlanningMeeting | null;
  loading: boolean;
  error: string | null;
  filters: MeetingFilters;
  stats: PlanningMeetingStats;
  
  // Local state for active meeting
  activeMeetingState?: {
    meetingId: string;
    pendingAttendanceChanges: Record<string, Partial<MeetingAttendance>>;
    pendingAgendaChanges: MeetingAgenda[];
    pendingNotesChange?: string;
    hasUnsavedChanges: boolean;
  };
}

export type MeetingAction =
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'SET_MEETINGS'; payload: PlanningMeeting[] }
  | { type: 'ADD_MEETING'; payload: PlanningMeeting }
  | { type: 'UPDATE_MEETING'; payload: PlanningMeeting }
  | { type: 'REMOVE_MEETING'; payload: string }
  | { type: 'SET_CURRENT_MEETING'; payload: PlanningMeeting | null }
  | { type: 'UPDATE_ATTENDANCE'; payload: { meetingId: string; attendance: MeetingAttendance } }
  | { type: 'ADD_AGENDA_ITEM'; payload: { meetingId: string; agenda: MeetingAgenda } }
  | { type: 'REMOVE_AGENDA_ITEM'; payload: { meetingId: string; agendaId: string } }
  | { type: 'SET_FILTERS'; payload: Partial<MeetingFilters> }
  | { type: 'SET_STATS'; payload: PlanningMeetingStats }
  | { type: 'RESET_STATE' }
  // New actions for local state management
  | { type: 'SET_ACTIVE_MEETING_STATE'; payload: { meetingId: string } }
  | { type: 'UPDATE_LOCAL_ATTENDANCE'; payload: { userId: string; changes: Partial<MeetingAttendance> } }
  | { type: 'ADD_LOCAL_AGENDA'; payload: MeetingAgenda }
  | { type: 'REMOVE_LOCAL_AGENDA'; payload: { agendaId: string } }
  | { type: 'UPDATE_LOCAL_NOTES'; payload: string }
  | { type: 'CLEAR_LOCAL_CHANGES' }
  | { type: 'SAVE_LOCAL_CHANGES_SUCCESS' };

export interface BatchMeetingUpdate {
  meetingId: string;
  attendanceUpdates?: Record<string, AttendanceData>;
  agendaUpdates?: {
    add?: AgendaData[];
    remove?: string[];
    update?: Array<{ id: string; discussed: boolean }>;
  };
  notesUpdate?: string;
}

export interface BatchMeetingResponse {
  meeting: PlanningMeeting;
  attendanceUpdates: MeetingAttendance[];
  agendaUpdates: {
    added: MeetingAgenda[];
    removed: string[];
  };
} 