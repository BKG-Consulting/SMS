export type MeetingType = 'opening' | 'closing' | 'management-review';

export interface AttendeeData {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  isPresent: boolean;
}

export interface MeetingManagementProps {
  audit: any;
  program: any;
}

export interface MeetingCompletionStatus {
  opening: boolean;
  closing: boolean;
  'management-review': boolean;
}

export interface InvitationData {
  startTime: string;
  endTime: string;
  venue: string;
}

export interface AgendaNote {
  key: string;
  value: string;
}

export interface DiscussedAgenda {
  key: string;
  discussed: boolean;
} 