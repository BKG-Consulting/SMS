export interface ManagementReviewAgenda {
  key: string;
  label: string;
  order: number;
  isRequired?: boolean;
}

export interface ManagementReviewAttendance {
  userId: string;
  present: boolean;
  remarks?: string;
  joinedAt?: Date;
}

export interface ManagementReviewAgendaNote {
  agendaKey: string;
  content: string;
  updatedAt: Date;
  updatedBy: string;
}

export interface ManagementReviewMeeting {
  id: string;
  auditId: string;
  programId: string;
  scheduledAt: Date;
  status: 'UPCOMING' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  notes?: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  
  // Relations
  audit?: {
    id: string;
    auditNo: string;
    type: string;
    auditProgram?: {
      id: string;
      title: string;
    };
  };
  
  attendances?: ManagementReviewAttendance[];
  agendaNotes?: ManagementReviewAgendaNote[];
}

export interface ManagementReviewMeetingState {
  meeting: ManagementReviewMeeting | null;
  attendances: Record<string, boolean>;
  agendaNotes: Record<string, string>;
  loading: boolean;
  error: string | null;
  saving: boolean;
}

export interface ManagementReviewMeetingActions {
  fetchMeeting: (meetingId: string) => Promise<void>;
  updateAttendance: (userId: string, present: boolean, remarks?: string) => Promise<void>;
  updateAgendaNote: (agendaKey: string, content: string) => Promise<void>;
  saveMeeting: () => Promise<void>;
  startMeeting: () => Promise<void>;
  completeMeeting: () => Promise<void>;
}

export interface ManagementReviewMeetingProps {
  meetingId: string;
  programId: string;
  auditId: string;
} 