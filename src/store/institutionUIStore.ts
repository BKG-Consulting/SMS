import { useInstitutionBaseStore } from './institutionBaseStore';
import { FilterConfig, SortConfig } from '@/types/institution';

// UI state actions
export const useInstitutionUIActions = () => {
  const set = useInstitutionBaseStore.setState;

  const setSelectedTab = (tab: string) => set((state) => ({
    ui: { ...state.ui, selectedTab: tab }
  }));
  
  const setSelectedItems = (items: string[]) => set((state) => ({
    ui: { ...state.ui, selectedItems: items }
  }));
  
  const setSearchQuery = (query: string) => set((state) => ({
    ui: { ...state.ui, searchQuery: query }
  }));
  
  const setViewMode = (mode: 'grid' | 'table') => set((state) => ({
    ui: { ...state.ui, viewMode: mode }
  }));

  const setModalState = (modalState: {
    isOpen: boolean;
    type: 'department' | 'role' | 'user' | null;
    mode: 'create' | 'edit';
    data?: any;
  }) => set((state) => ({
    ui: { ...state.ui, modalState }
  }));

  const setLoading = (loading: boolean) => set({ loading });
  
  const setError = (error: string | null) => set({ error });
  
  const setFilters = (filters: FilterConfig[]) => set({ filters });
  
  const setSortConfig = (sortConfig: SortConfig) => set({ sortConfig });
  
  const setPagination = (pagination: Partial<{
    page: number;
    limit: number;
    total: number;
  }>) => set((state) => ({
    pagination: { ...state.pagination, ...pagination }
  }));

  return {
    setSelectedTab,
    setSelectedItems,
    setSearchQuery,
    setViewMode,
    setModalState,
    setLoading,
    setError,
    setFilters,
    setSortConfig,
    setPagination,
  };
}; 