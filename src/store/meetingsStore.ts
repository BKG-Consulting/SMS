import { create } from 'zustand';

interface PlanningMeeting {
  id: string;
  scheduledAt: string;
  auditNo: string;
  programTitle: string;
  attendees: number;
  agendaItems: number;
  notes?: string;
  auditId: string;
  programId: string;
  [key: string]: any;
}

interface MeetingsStore {
  meetings: PlanningMeeting[];
  loading: boolean;
  error: string | null;
  setMeetings: (meetings: PlanningMeeting[]) => void;
  addMeeting: (meeting: PlanningMeeting) => void;
  updateMeeting: (meeting: PlanningMeeting) => void;
  removeMeeting: (meetingId: string) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

export const useMeetingsStore = create<MeetingsStore>((set) => ({
  meetings: [],
  loading: false,
  error: null,
  setMeetings: (meetings) => set({ meetings }),
  addMeeting: (meeting) => set((state) => ({ meetings: [meeting, ...state.meetings] })),
  updateMeeting: (meeting) => set((state) => ({
    meetings: state.meetings.map((m) => (m.id === meeting.id ? meeting : m)),
  })),
  removeMeeting: (meetingId) => set((state) => ({
    meetings: state.meetings.filter((m) => m.id !== meetingId),
  })),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
})); 