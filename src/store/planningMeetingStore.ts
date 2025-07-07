import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import { 
  PlanningMeeting, 
  MeetingState, 
  MeetingAction, 
  MeetingFilters, 
  PlanningMeetingStats,
  MeetingAttendance,
  MeetingAgenda
} from '@/types/planningMeeting';

const initialState: MeetingState = {
  meetings: [],
  currentMeeting: null,
  loading: false,
  error: null,
  filters: {
    status: 'all',
    type: 'all',
    search: '',
  },
  stats: {
    total: 0,
    active: 0,
    completed: 0,
    cancelled: 0,
    upcoming: 0,
    today: 0,
  },
};

function meetingReducer(state: MeetingState, action: MeetingAction): MeetingState {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, loading: action.payload };

    case 'SET_ERROR':
      return { ...state, error: action.payload };

    case 'SET_MEETINGS':
      return { ...state, meetings: action.payload };

    case 'ADD_MEETING':
      return { 
        ...state, 
        meetings: [action.payload, ...state.meetings],
        currentMeeting: action.payload 
      };

    case 'UPDATE_MEETING':
      return {
        ...state,
        meetings: state.meetings.map(meeting => 
          meeting.id === action.payload.id ? action.payload : meeting
        ),
        currentMeeting: state.currentMeeting?.id === action.payload.id 
          ? action.payload 
          : state.currentMeeting,
      };

    case 'REMOVE_MEETING':
      return {
        ...state,
        meetings: state.meetings.filter(meeting => meeting.id !== action.payload),
        currentMeeting: state.currentMeeting?.id === action.payload 
          ? null 
          : state.currentMeeting,
      };

    case 'SET_CURRENT_MEETING':
      return { ...state, currentMeeting: action.payload };

    case 'UPDATE_ATTENDANCE':
      return {
        ...state,
        meetings: state.meetings.map(meeting => {
          if (meeting.id === action.payload.meetingId) {
            const updatedAttendances = meeting.attendances?.map(att => 
              att.id === action.payload.attendance.id ? action.payload.attendance : att
            ) || [action.payload.attendance];
            return { ...meeting, attendances: updatedAttendances };
          }
          return meeting;
        }),
        currentMeeting: state.currentMeeting?.id === action.payload.meetingId
          ? {
              ...state.currentMeeting,
              attendances: state.currentMeeting.attendances?.map(att => 
                att.id === action.payload.attendance.id ? action.payload.attendance : att
              ) || [action.payload.attendance],
            }
          : state.currentMeeting,
      };

    case 'ADD_AGENDA_ITEM':
      return {
        ...state,
        meetings: state.meetings.map(meeting => {
          if (meeting.id === action.payload.meetingId) {
            const updatedAgendas = [...(meeting.agendas || []), action.payload.agenda];
            return { ...meeting, agendas: updatedAgendas };
          }
          return meeting;
        }),
        currentMeeting: state.currentMeeting?.id === action.payload.meetingId
          ? {
              ...state.currentMeeting,
              agendas: [...(state.currentMeeting.agendas || []), action.payload.agenda],
            }
          : state.currentMeeting,
      };

    case 'REMOVE_AGENDA_ITEM':
      return {
        ...state,
        meetings: state.meetings.map(meeting => {
          if (meeting.id === action.payload.meetingId) {
            const updatedAgendas = meeting.agendas?.filter(agenda => 
              agenda.id !== action.payload.agendaId
            ) || [];
            return { ...meeting, agendas: updatedAgendas };
          }
          return meeting;
        }),
        currentMeeting: state.currentMeeting?.id === action.payload.meetingId
          ? {
              ...state.currentMeeting,
              agendas: state.currentMeeting.agendas?.filter(agenda => 
                agenda.id !== action.payload.agendaId
              ) || [],
            }
          : state.currentMeeting,
      };

    case 'SET_FILTERS':
      return { ...state, filters: { ...state.filters, ...action.payload } };

    case 'SET_STATS':
      return { ...state, stats: action.payload };

    case 'RESET_STATE':
      return initialState;

    // Local state management actions
    case 'SET_ACTIVE_MEETING_STATE':
      return {
        ...state,
        activeMeetingState: {
          meetingId: action.payload.meetingId,
          pendingAttendanceChanges: {},
          pendingAgendaChanges: [],
          hasUnsavedChanges: false,
        }
      };

    case 'UPDATE_LOCAL_ATTENDANCE':
      if (!state.activeMeetingState) return state;
      return {
        ...state,
        activeMeetingState: {
          ...state.activeMeetingState,
          pendingAttendanceChanges: {
            ...state.activeMeetingState.pendingAttendanceChanges,
            [action.payload.userId]: {
              ...state.activeMeetingState.pendingAttendanceChanges[action.payload.userId],
              ...action.payload.changes,
            }
          },
          hasUnsavedChanges: true,
        }
      };

    case 'ADD_LOCAL_AGENDA':
      if (!state.activeMeetingState) return state;
      return {
        ...state,
        activeMeetingState: {
          ...state.activeMeetingState,
          pendingAgendaChanges: [...state.activeMeetingState.pendingAgendaChanges, action.payload],
          hasUnsavedChanges: true,
        }
      };

    case 'REMOVE_LOCAL_AGENDA':
      if (!state.activeMeetingState) return state;
      return {
        ...state,
        activeMeetingState: {
          ...state.activeMeetingState,
          pendingAgendaChanges: state.activeMeetingState.pendingAgendaChanges.filter(
            agenda => agenda.id !== action.payload.agendaId
          ),
          hasUnsavedChanges: true,
        }
      };

    case 'UPDATE_LOCAL_NOTES':
      if (!state.activeMeetingState) return state;
      return {
        ...state,
        activeMeetingState: {
          ...state.activeMeetingState,
          pendingNotesChange: action.payload,
          hasUnsavedChanges: true,
        }
      };

    case 'CLEAR_LOCAL_CHANGES':
      return {
        ...state,
        activeMeetingState: undefined,
      };

    case 'SAVE_LOCAL_CHANGES_SUCCESS':
      return {
        ...state,
        activeMeetingState: undefined,
      };

    default:
      return state;
  }
}

interface PlanningMeetingStore extends MeetingState {
  // Actions
  dispatch: (action: MeetingAction) => void;
  
  // Computed getters
  getFilteredMeetings: () => PlanningMeeting[];
  getMeetingById: (id: string) => PlanningMeeting | undefined;
  getUpcomingMeetings: () => PlanningMeeting[];
  getTodayMeetings: () => PlanningMeeting[];
  
  // Utility actions
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setMeetings: (meetings: PlanningMeeting[]) => void;
  addMeeting: (meeting: PlanningMeeting) => void;
  updateMeeting: (meeting: PlanningMeeting) => void;
  removeMeeting: (meetingId: string) => void;
  setCurrentMeeting: (meeting: PlanningMeeting | null) => void;
  updateAttendance: (meetingId: string, attendance: MeetingAttendance) => void;
  addAgendaItem: (meetingId: string, agenda: MeetingAgenda) => void;
  removeAgendaItem: (meetingId: string, agendaId: string) => void;
  setFilters: (filters: Partial<MeetingFilters>) => void;
  setStats: (stats: PlanningMeetingStats) => void;
  resetState: () => void;
  
  // Local state management
  setActiveMeetingState: (meetingId: string) => void;
  updateLocalAttendance: (userId: string, changes: Partial<MeetingAttendance>) => void;
  addLocalAgenda: (agenda: MeetingAgenda) => void;
  removeLocalAgenda: (agendaId: string) => void;
  updateLocalNotes: (notes: string) => void;
  clearLocalChanges: () => void;
  saveLocalChangesSuccess: () => void;
  
  // Cache management
  clearCache: () => void;
}

export const usePlanningMeetingStore = create<PlanningMeetingStore>()(
  devtools(
    persist(
      (set, get) => ({
        ...initialState,

        dispatch: (action: MeetingAction) => {
          set((state) => meetingReducer(state, action));
        },

        // Computed getters
        getFilteredMeetings: () => {
          const state = get();
          const { meetings, filters } = state;
          
          return meetings.filter(meeting => {
            // Status filter
            if (filters.status !== 'all') {
              const meetingDate = new Date(meeting.scheduledAt);
              const now = new Date();
              
              if (filters.status === 'upcoming' && meetingDate <= now) return false;
              if (filters.status === 'active' && meeting.status !== 'ACTIVE') return false;
              if (filters.status === 'completed' && meeting.status !== 'COMPLETED') return false;
              if (filters.status === 'cancelled' && meeting.status !== 'CANCELLED') return false;
            }

            // Type filter
            if (filters.type !== 'all' && meeting.type !== filters.type) {
              return false;
            }

            // Search filter
            if (filters.search) {
              const searchTerm = filters.search.toLowerCase();
              const auditNo = meeting.audit?.auditNo?.toLowerCase() || '';
              const programTitle = meeting.audit?.auditProgram?.title?.toLowerCase() || '';
              const notes = meeting.notes?.toLowerCase() || '';
              
              if (!auditNo.includes(searchTerm) && 
                  !programTitle.includes(searchTerm) && 
                  !notes.includes(searchTerm)) {
                return false;
              }
            }

            // Date range filter
            if (filters.dateRange) {
              const meetingDate = new Date(meeting.scheduledAt);
              const startDate = new Date(filters.dateRange.start);
              const endDate = new Date(filters.dateRange.end);
              
              if (meetingDate < startDate || meetingDate > endDate) {
                return false;
              }
            }

            return true;
          });
        },

        getMeetingById: (id: string) => {
          const state = get();
          return state.meetings.find(meeting => meeting.id === id);
        },

        getUpcomingMeetings: () => {
          const state = get();
          const now = new Date();
          return state.meetings.filter(meeting => 
            new Date(meeting.scheduledAt) > now && meeting.status === 'ACTIVE'
          );
        },

        getTodayMeetings: () => {
          const state = get();
          const today = new Date();
          const todayString = today.toDateString();
          
          return state.meetings.filter(meeting => {
            const meetingDate = new Date(meeting.scheduledAt);
            return meetingDate.toDateString() === todayString;
          });
        },

        // Utility actions
        setLoading: (loading: boolean) => {
          get().dispatch({ type: 'SET_LOADING', payload: loading });
        },

        setError: (error: string | null) => {
          get().dispatch({ type: 'SET_ERROR', payload: error });
        },

        setMeetings: (meetings: PlanningMeeting[]) => {
          get().dispatch({ type: 'SET_MEETINGS', payload: meetings });
        },

        addMeeting: (meeting: PlanningMeeting) => {
          get().dispatch({ type: 'ADD_MEETING', payload: meeting });
        },

        updateMeeting: (meeting: PlanningMeeting) => {
          get().dispatch({ type: 'UPDATE_MEETING', payload: meeting });
        },

        removeMeeting: (meetingId: string) => {
          get().dispatch({ type: 'REMOVE_MEETING', payload: meetingId });
        },

        setCurrentMeeting: (meeting: PlanningMeeting | null) => {
          get().dispatch({ type: 'SET_CURRENT_MEETING', payload: meeting });
        },

        updateAttendance: (meetingId: string, attendance: MeetingAttendance) => {
          get().dispatch({ type: 'UPDATE_ATTENDANCE', payload: { meetingId, attendance } });
        },

        addAgendaItem: (meetingId: string, agenda: MeetingAgenda) => {
          get().dispatch({ type: 'ADD_AGENDA_ITEM', payload: { meetingId, agenda } });
        },

        removeAgendaItem: (meetingId: string, agendaId: string) => {
          get().dispatch({ type: 'REMOVE_AGENDA_ITEM', payload: { meetingId, agendaId } });
        },

        setFilters: (filters: Partial<MeetingFilters>) => {
          get().dispatch({ type: 'SET_FILTERS', payload: filters });
        },

        setStats: (stats: PlanningMeetingStats) => {
          get().dispatch({ type: 'SET_STATS', payload: stats });
        },

        resetState: () => {
          get().dispatch({ type: 'RESET_STATE' });
        },

        // Local state management
        setActiveMeetingState: (meetingId: string) => {
          get().dispatch({ type: 'SET_ACTIVE_MEETING_STATE', payload: { meetingId } });
        },

        updateLocalAttendance: (userId: string, changes: Partial<MeetingAttendance>) => {
          get().dispatch({ type: 'UPDATE_LOCAL_ATTENDANCE', payload: { userId, changes } });
        },

        addLocalAgenda: (agenda: MeetingAgenda) => {
          get().dispatch({ type: 'ADD_LOCAL_AGENDA', payload: agenda });
        },

        removeLocalAgenda: (agendaId: string) => {
          get().dispatch({ type: 'REMOVE_LOCAL_AGENDA', payload: { agendaId } });
        },

        updateLocalNotes: (notes: string) => {
          get().dispatch({ type: 'UPDATE_LOCAL_NOTES', payload: notes });
        },

        clearLocalChanges: () => {
          get().dispatch({ type: 'CLEAR_LOCAL_CHANGES' });
        },

        saveLocalChangesSuccess: () => {
          get().dispatch({ type: 'SAVE_LOCAL_CHANGES_SUCCESS' });
        },

        clearCache: () => {
          set(initialState);
        },
      }),
      {
        name: 'planning-meeting-store',
        partialize: (state) => ({
          meetings: state.meetings,
          filters: state.filters,
          stats: state.stats,
        }),
      }
    ),
    {
      name: 'planning-meeting-store',
    }
  )
); 