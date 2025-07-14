import { AuditProgram } from '@/types/audit';

// Define the state shape locally
export interface AuditProgramReducerState {
  program: AuditProgram | null;
  loading: boolean;
  error: string | null;
  success: string | null;
}

// Define the action types locally
type SetProgramAction = { type: 'SET_PROGRAM'; payload: AuditProgram };
type SetLoadingAction = { type: 'SET_LOADING'; payload: boolean };
type SetErrorAction = { type: 'SET_ERROR'; payload: string | null };
type SetSuccessAction = { type: 'SET_SUCCESS'; payload: string | null };
type UpdateAuditAction = { type: 'UPDATE_AUDIT'; payload: { index: number; data: any } };
type ClearMessagesAction = { type: 'CLEAR_MESSAGES' };
type AuditProgramReducerAction =
  | SetProgramAction
  | SetLoadingAction
  | SetErrorAction
  | SetSuccessAction
  | UpdateAuditAction
  | ClearMessagesAction;

export const initialState: AuditProgramReducerState = {
  program: null,
  loading: false,
  error: null,
  success: null,
};

export function auditProgramReducer(
  state: AuditProgramReducerState,
  action: AuditProgramReducerAction
): AuditProgramReducerState {
  switch (action.type) {
    case 'SET_PROGRAM':
      return {
        ...state,
        program: action.payload,
        error: null,
      };

    case 'SET_LOADING':
      return {
        ...state,
        loading: action.payload,
        // Clear error when starting to load
        ...(action.payload ? { error: null } : {}),
      };

    case 'SET_ERROR':
      return {
        ...state,
        error: action.payload,
        success: null,
      };

    case 'SET_SUCCESS':
      return {
        ...state,
        success: action.payload,
        error: null,
      };

    case 'UPDATE_AUDIT':
      if (!state.program) return state;
      
      const { index, data } = action.payload;
      const updatedAudits = [...(state.program.audits ?? [])];
      updatedAudits[index] = { ...updatedAudits[index], ...data };
      
      return {
        ...state,
        program: {
          ...state.program,
          audits: updatedAudits,
        },
      };

    case 'CLEAR_MESSAGES':
      return {
        ...state,
        error: null,
        success: null,
      };

    default:
      return state;
  }
} 