import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useAuditStore, useStoreAuditPrograms, useProgramsState } from '@/store/auditStore';
import { auditProgramService } from '@/api/auditProgramService';
import { useAuthStore } from '@/store/authStore';

interface UseAuditProgramsOptions {
  status?: string;
  includeAudits?: boolean;
  includeCreator?: boolean;
  page?: number;
  limit?: number;
  autoFetch?: boolean;
  cache?: boolean;
  ttl?: number;
}

interface UseAuditProgramsReturn {
  programs: any[];
  loading: boolean;
  error: string | null;
  lastFetched: number | null;
  total: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
  fetchPrograms: (options?: Partial<UseAuditProgramsOptions>) => Promise<void>;
  refreshPrograms: () => Promise<void>;
  clearCache: () => void;
  // Backward compatibility functions
  commitProgram: (programId: string) => Promise<any>;
  approveProgram: (programId: string, comment?: string) => Promise<any>;
  rejectProgram: (programId: string, comment: string) => Promise<any>;
  deleteProgram: (programId: string) => Promise<any>;
  createProgram: (data: any) => Promise<any>;
  refresh: () => Promise<void>;
}

export const useAuditProgramsWithOptions = (options: UseAuditProgramsOptions = {}): UseAuditProgramsReturn => {
  const {
    status,
    includeAudits = true,
    includeCreator = true,
    page = 1,
    limit = 10,
    autoFetch = true,
    cache = true,
    ttl,
  } = options;

  const { accessToken } = useAuthStore();
  const programs = useStoreAuditPrograms();
  const { loading, error, lastFetched } = useProgramsState();
  
  const {
    setPrograms,
    setProgramsState,
    isCacheValid,
    getCachedData,
    setCacheEntry,
    clearCache: clearStoreCache,
  } = useAuditStore();

  // Add ref to prevent infinite loops
  const hasFetchedRef = useRef(false);

  // Helper function to create cache key
  const createCacheKey = useCallback((opts: any) => {
    const params = new URLSearchParams();
    if (opts.status) params.append('status', opts.status);
    if (opts.includeAudits) params.append('includeAudits', 'true');
    if (opts.includeCreator) params.append('includeCreator', 'true');
    if (opts.page > 1) params.append('page', opts.page.toString());
    if (opts.limit !== 10) params.append('limit', opts.limit.toString());
    return params.toString() || 'default';
  }, []);

  // Memoize options to prevent unnecessary re-renders
  const memoizedOptions = useMemo(() => ({
    status,
    includeAudits,
    includeCreator,
    page,
    limit,
    cache,
    ttl,
  }), [status, includeAudits, includeCreator, page, limit, cache, ttl]);

  // Create cache key based on memoized options
  const cacheKey = useMemo(() => {
    return createCacheKey(memoizedOptions);
  }, [createCacheKey, memoizedOptions]);

  // Check if we have valid cached data using store method
  const hasValidCache = useMemo(() => {
    return isCacheValid(cacheKey, 'programs');
  }, [cacheKey, isCacheValid]);

  // Get cached data if available
  const cachedData = useMemo(() => {
    if (!cache || !hasValidCache) return null;
    return getCachedData(cacheKey, 'programs');
  }, [cache, hasValidCache, getCachedData, cacheKey]);

  // Fetch programs function - simplified dependencies
  const fetchPrograms = useCallback(async (fetchOptions?: Partial<UseAuditProgramsOptions>) => {
    if (!accessToken) {
      setProgramsState({ error: 'Authentication required' });
      return;
    }

    const finalOptions = { ...memoizedOptions, ...fetchOptions };
    
    try {
      setProgramsState({ loading: true, error: null });
      
      const response = await auditProgramService.getAuditPrograms({
        status: finalOptions.status,
        includeAudits: finalOptions.includeAudits,
        includeCreator: finalOptions.includeCreator,
        page: finalOptions.page,
        limit: finalOptions.limit,
      });

      // Update store with new data
      setPrograms(response.data as any, { 
        cache: finalOptions.cache, 
        ttl: finalOptions.ttl 
      });

      // Cache the response if enabled
      if (finalOptions.cache) {
        const cacheKey = createCacheKey(finalOptions);
        setCacheEntry(
          cacheKey, 
          'programs', 
          response, 
          finalOptions.ttl
        );
      }

      hasFetchedRef.current = true;

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch audit programs';
      setProgramsState({ loading: false, error: errorMessage });
      console.error('Error fetching audit programs:', err);
    }
  }, [accessToken, memoizedOptions, setPrograms, setProgramsState, setCacheEntry, createCacheKey]);

  // Auto-fetch on mount if enabled and no valid cache
  useEffect(() => {
    if (autoFetch && accessToken && !hasValidCache && !loading && !hasFetchedRef.current) {
      fetchPrograms();
    }
  }, [autoFetch, accessToken, hasValidCache, loading, fetchPrograms]);

  // Refresh programs function
  const refreshPrograms = useCallback(async () => {
    await fetchPrograms();
  }, [fetchPrograms]);

  // Clear cache function
  const clearCache = useCallback(() => {
    clearStoreCache('programs');
  }, [clearStoreCache]);

  // ===== BACKWARD COMPATIBILITY FUNCTIONS =====
  
  const commitProgram = useCallback(async (programId: string) => {
    if (!accessToken) {
      throw new Error('Authentication required');
    }

    try {
      const response = await auditProgramService.commitAuditProgram(programId);
      // Refresh programs after commit
      await fetchPrograms();
      return response.auditProgram;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to commit program';
      console.error('Error committing program:', err);
      throw new Error(errorMessage);
    }
  }, [accessToken, fetchPrograms]);

  const approveProgram = useCallback(async (programId: string, comment?: string) => {
    if (!accessToken) {
      throw new Error('Authentication required');
    }

    try {
      const response = await auditProgramService.approveAuditProgram(programId, comment || '');
      // Refresh programs after approval
      await fetchPrograms();
      return response.auditProgram;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to approve program';
      console.error('Error approving program:', err);
      throw new Error(errorMessage);
    }
  }, [accessToken, fetchPrograms]);

  const rejectProgram = useCallback(async (programId: string, comment: string) => {
    if (!accessToken) {
      throw new Error('Authentication required');
    }

    try {
      const response = await auditProgramService.rejectAuditProgram(programId, comment);
      // Refresh programs after rejection
      await fetchPrograms();
      return response.auditProgram;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to reject program';
      console.error('Error rejecting program:', err);
      throw new Error(errorMessage);
    }
  }, [accessToken, fetchPrograms]);

  const deleteProgram = useCallback(async (programId: string) => {
    if (!accessToken) {
      throw new Error('Authentication required');
    }

    // Note: deleteAuditProgram method doesn't exist in the service
    // This is a placeholder for backward compatibility
    throw new Error('Delete program functionality not implemented');
  }, [accessToken]);

  const createProgram = useCallback(async (data: any) => {
    if (!accessToken) {
      throw new Error('Authentication required');
    }

    try {
      const response = await auditProgramService.createAuditProgram(data);
      // Refresh programs after creation
      await fetchPrograms();
      return response.auditProgram;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create program';
      console.error('Error creating program:', err);
      throw new Error(errorMessage);
    }
  }, [accessToken, fetchPrograms]);

  // Alias for refreshPrograms for backward compatibility
  const refresh = useCallback(async () => {
    await fetchPrograms();
  }, [fetchPrograms]);

  // Return cached data if available, otherwise return store data
  const displayPrograms = useMemo(() => {
    if (cachedData && typeof cachedData === 'object' && 'data' in cachedData) {
      return (cachedData as any).data || [];
    }
    return programs;
  }, [cachedData, programs]);

  // Return pagination info from cached data or defaults
  const paginationInfo = useMemo(() => {
    if (cachedData && typeof cachedData === 'object') {
      return {
        total: (cachedData as any).total || 0,
        totalPages: (cachedData as any).totalPages || 1,
        currentPage: (cachedData as any).currentPage || 1,
        pageSize: (cachedData as any).pageSize || limit,
      };
    }
    return {
      total: programs.length,
      totalPages: 1,
      currentPage: 1,
      pageSize: limit,
    };
  }, [cachedData, programs.length, limit]);

  return {
    programs: displayPrograms,
    loading,
    error,
    lastFetched,
    ...paginationInfo,
    fetchPrograms,
    refreshPrograms,
    clearCache,
    commitProgram,
    approveProgram,
    rejectProgram,
    deleteProgram,
    createProgram,
    refresh,
  };
};

// ===== SPECIALIZED HOOKS =====

export const useAuditProgramById = (programId: string, options: { autoFetch?: boolean; cache?: boolean } = {}) => {
  const { autoFetch = true, cache = true } = options;
  const { accessToken } = useAuthStore();
  const { currentProgram, currentProgramState, setCurrentProgram, setCurrentProgramState, isCacheValid, getCachedData, setCacheEntry } = useAuditStore();
  
  // Add ref to prevent infinite loops
  const hasFetchedRef = useRef(false);

  const fetchProgram = useCallback(async () => {
    if (!accessToken || !programId) return;

    try {
      setCurrentProgramState({ loading: true, error: null });
      
      const response = await auditProgramService.getAuditProgramById(programId);
      
      setCurrentProgram(response.auditProgram as any, { cache, ttl: 2 * 60 * 1000 });
      
      if (cache) {
        setCacheEntry(
          programId, 
          'program', 
          response.auditProgram, 
          2 * 60 * 1000
        );
      }
      
      // Explicitly set loading to false and update lastFetched
      setCurrentProgramState({ loading: false, error: null, lastFetched: Date.now() });
      hasFetchedRef.current = true;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch audit program';
      setCurrentProgramState({ loading: false, error: errorMessage });
    }
  }, [accessToken, programId, cache, setCurrentProgram, setCurrentProgramState, setCacheEntry]);

  const hasValidCache = useMemo(() => {
    return isCacheValid(programId, 'program');
  }, [programId, isCacheValid]);

  const cachedProgram = useMemo(() => {
    if (!cache || !hasValidCache) return null;
    return getCachedData(programId, 'program');
  }, [cache, hasValidCache, getCachedData, programId]);

  useEffect(() => {
    if (autoFetch && accessToken && programId && !hasValidCache && !currentProgramState.loading && !hasFetchedRef.current) {
      fetchProgram();
    }
  }, [autoFetch, accessToken, programId, hasValidCache, currentProgramState.loading, fetchProgram]);

  return {
    program: cachedProgram || currentProgram,
    loading: currentProgramState.loading,
    error: currentProgramState.error,
    lastFetched: currentProgramState.lastFetched,
    fetchProgram,
    refreshProgram: fetchProgram,
  };
};

export const useAuditProgramStats = () => {
  const programs = useStoreAuditPrograms();

  return useMemo(() => {
    const total = programs.length;
    const draft = programs.filter(p => p.status === 'DRAFT').length;
    const underReview = programs.filter(p => p.status === 'UNDER_REVIEW').length;
    const approved = programs.filter(p => p.status === 'APPROVED').length;
    const rejected = programs.filter(p => p.status === 'REJECTED').length;
    const totalAudits = programs.reduce((sum, program) => sum + (program.audits?.length || 0), 0);
    const averageAuditsPerProgram = total > 0 ? (totalAudits / total).toFixed(1) : '0';

    return {
      total,
      draft,
      underReview,
      approved,
      rejected,
      totalAudits,
      averageAuditsPerProgram,
    };
  }, [programs]);
};

// ===== BACKWARD COMPATIBILITY =====
// Export the original hook name for backward compatibility
export const useAuditPrograms = useAuditProgramsWithOptions; 