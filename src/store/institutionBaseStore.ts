import { create } from 'zustand';
import { devtools, subscribeWithSelector, persist } from 'zustand/middleware';
import { Institution, Department, Role, User, InstitutionState, InstitutionUIState, ComputedInstitutionData, CacheState } from '@/types/institution';
import { computeAnalytics, computeHodCandidates } from '@/utils/institutionUtils';

// Initial state for the base store
const initialState: InstitutionState = {
  institution: null,
  users: [],
  departments: [],
  roles: [],
  loading: false,
  error: null,
  filters: [],
  sortConfig: { key: 'createdAt', direction: 'desc' },
  pagination: {
    page: 1,
    limit: 10,
    total: 0,
  },
  cache: {
    lastFetched: 0,
    cacheExpiry: 5 * 60 * 1000, // 5 minutes
    isStale: true,
  },
  optimisticUpdates: {
    users: new Map(),
    departments: new Map(),
    roles: new Map(),
  },
  computedData: {
    activeUsers: [],
    activeDepartments: [],
    activeRoles: [],
    systemRoles: [],
    customRoles: [],
    hodCandidates: [],
    analytics: {
      totalUsers: 0,
      activeUsers: 0,
      totalDepartments: 0,
      activeDepartments: 0,
      totalRoles: 0,
      activeRoles: 0,
      userGrowth: 0,
      departmentUtilization: 0,
    },
  },
  ui: {
    selectedTab: 'overview',
    selectedItems: [],
    searchQuery: '',
    viewMode: 'table',
    modalState: {
      isOpen: false,
      type: null,
      mode: 'create',
      data: undefined,
    },
  },
  rolesHasFetched: false, // <-- Add this line to initial state
};

export const useInstitutionBaseStore = create<InstitutionState & {
  setUsers: (users: User[]) => void;
  clearTenantData: () => void;
}>()(
  devtools(
    subscribeWithSelector(
      persist(
        (set, get) => ({
          ...initialState,
          setUsers: (users: User[]) => set({ users }),
          
          // Clear method for tenant switching
          clearTenantData: () => {
            console.log('🧹 Clearing institutionBaseStore tenant data...');
            set({
              institution: null,
              users: [],
              departments: [],
              roles: [],
              loading: false,
              error: null,
              cache: {
                ...initialState.cache,
                lastFetched: 0,
                isStale: true,
              },
              optimisticUpdates: {
                users: new Map(),
                departments: new Map(),
                roles: new Map(),
              },
              computedData: {
                ...initialState.computedData,
              },
              rolesHasFetched: false,
            });
          },
        }),
        {
          name: 'institution-base-store',
          partialize: (state) => ({
            institution: state.institution,
            users: state.users,
            departments: state.departments,
            roles: state.roles,
            ui: state.ui,
            cache: state.cache,
          }),
        }
      )
    )
  )
);