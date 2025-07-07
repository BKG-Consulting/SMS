import { useCallback, useEffect, useRef } from 'react';
import { useAuditStore, isCacheValid, selectPrograms, selectProgramsLoading, selectProgramsError } from '@/store/auditStore';
import { auditProgramService, CreateAuditProgramData } from '@/api/auditProgramService';
import { useAuthStore } from '@/store/authStore';
import { toast } from 'sonner';

export const useAuditPrograms = () => {
  const { accessToken, user } = useAuthStore();
  const {
    programs,
    programsLastFetched,
    programsLoading,
    programsError,
    setPrograms,
    addProgram,
    updateProgram,
    removeProgram,
    setProgramsLoading,
    setProgramsError,
    setActionState,
    clearActionState,
    invalidateProgramsCache
  } = useAuditStore();

  // Use ref to track if we're currently fetching to prevent multiple simultaneous requests
  const isFetchingRef = useRef(false);

  // Fetch programs with caching
  const fetchPrograms = useCallback(async (force = false) => {
    if (!accessToken || isFetchingRef.current) return;

    const cacheValid = isCacheValid(programsLastFetched);
    if (!force && cacheValid) {
      console.debug('[useAuditPrograms] Using cached programs');
      return;
    }

    try {
      isFetchingRef.current = true;
      setProgramsLoading(true);
      setProgramsError(null);
      
      const response = await auditProgramService.getAuditPrograms({
        includeAudits: true,
        includeCreator: true
      });
      
      setPrograms(response.auditPrograms);
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || "Failed to fetch audit programs";
      setProgramsError(errorMessage);
      toast.error(errorMessage);
      console.error('Error fetching audit programs:', error);
    } finally {
      setProgramsLoading(false);
      isFetchingRef.current = false;
    }
  }, [accessToken, programsLastFetched, setPrograms, setProgramsLoading, setProgramsError]);

  // Create new audit program with optimistic update
  const createProgram = useCallback(async (data: CreateAuditProgramData) => {
    if (!accessToken || !user?.tenantId) {
      throw new Error("Authentication required");
    }

    const actionId = `create-program-${Date.now()}`;
    
    try {
      setActionState(actionId, { loading: true, action: 'create' });
      
      // Optimistic update
      const optimisticProgram = {
        id: `temp-${Date.now()}`,
        title: data.title,
        objectives: data.objectives,
        status: 'DRAFT' as const,
        tenantId: user.tenantId,
        createdById: user.id,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        createdBy: {
          id: user.id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email
        },
        audits: []
      };
      
      addProgram(optimisticProgram);
      
      // Actual API call
      const response = await auditProgramService.createAuditProgram(data);
      
      // Replace optimistic with real data
      updateProgram(response.auditProgram);
      
      console.debug('[useAuditPrograms] Program created and updated in store:', response.auditProgram);
      
      setActionState(actionId, { loading: false, success: 'Program created successfully', action: 'create' });
      toast.success('Audit program created successfully!');
      
      return response.auditProgram;
    } catch (error: any) {
      // Revert optimistic update
      removeProgram(`temp-${Date.now()}`);
      
      const errorMessage = error.response?.data?.message || "Failed to create audit program";
      setActionState(actionId, { loading: false, error: errorMessage, action: 'create' });
      toast.error(errorMessage);
      throw error;
    } finally {
      // Clear action state after a delay
      setTimeout(() => clearActionState(actionId), 3000);
    }
  }, [accessToken, user, addProgram, updateProgram, removeProgram, setActionState, clearActionState]);

  // Commit program for approval
  const commitProgram = useCallback(async (programId: string) => {
    if (!accessToken) return;

    const actionId = `commit-program-${programId}`;
    
    try {
      setActionState(actionId, { loading: true, action: 'commit' });
      
      // Optimistic update
      const currentProgram = programs.find(p => p.id === programId);
      if (currentProgram) {
        updateProgram({ ...currentProgram, status: 'UNDER_REVIEW' });
      }
      
      await auditProgramService.commitAuditProgram(programId);
      
      setActionState(actionId, { loading: false, success: 'Program committed for approval', action: 'commit' });
      toast.success('Audit program committed for approval');
      
      // Invalidate cache to get fresh data
      invalidateProgramsCache();
    } catch (error: any) {
      // Revert optimistic update
      const currentProgram = programs.find(p => p.id === programId);
      if (currentProgram) {
        updateProgram({ ...currentProgram, status: 'DRAFT' });
      }
      
      const errorMessage = error.response?.data?.message || "Failed to commit audit program";
      setActionState(actionId, { loading: false, error: errorMessage, action: 'commit' });
      toast.error(errorMessage);
      throw error;
    } finally {
      setTimeout(() => clearActionState(actionId), 3000);
    }
  }, [accessToken, programs, updateProgram, setActionState, clearActionState, invalidateProgramsCache]);

  // Approve program
  const approveProgram = useCallback(async (programId: string, approvalComment?: string) => {
    if (!accessToken) return;

    const actionId = `approve-program-${programId}`;
    
    try {
      setActionState(actionId, { loading: true, action: 'approve' });
      
      // Optimistic update
      const currentProgram = programs.find(p => p.id === programId);
      if (currentProgram) {
        updateProgram({ 
          ...currentProgram, 
          status: 'APPROVED',
          approvalComment,
          approvedAt: new Date().toISOString()
        });
      }
      
      await auditProgramService.approveAuditProgram(programId, approvalComment);
      
      setActionState(actionId, { loading: false, success: 'Program approved successfully', action: 'approve' });
      toast.success('Audit program approved successfully');
      
      invalidateProgramsCache();
    } catch (error: any) {
      // Revert optimistic update
      const currentProgram = programs.find(p => p.id === programId);
      if (currentProgram) {
        updateProgram({ ...currentProgram, status: 'UNDER_REVIEW' });
      }
      
      const errorMessage = error.response?.data?.message || "Failed to approve audit program";
      setActionState(actionId, { loading: false, error: errorMessage, action: 'approve' });
      toast.error(errorMessage);
      throw error;
    } finally {
      setTimeout(() => clearActionState(actionId), 3000);
    }
  }, [accessToken, programs, updateProgram, setActionState, clearActionState, invalidateProgramsCache]);

  // Reject program
  const rejectProgram = useCallback(async (programId: string, rejectionComment: string) => {
    if (!accessToken) return;

    const actionId = `reject-program-${programId}`;
    
    try {
      setActionState(actionId, { loading: true, action: 'reject' });
      
      // Optimistic update
      const currentProgram = programs.find(p => p.id === programId);
      if (currentProgram) {
        updateProgram({ 
          ...currentProgram, 
          status: 'REJECTED',
          approvalComment: rejectionComment,
          approvedAt: new Date().toISOString()
        });
      }
      
      await auditProgramService.rejectAuditProgram(programId, rejectionComment);
      
      setActionState(actionId, { loading: false, success: 'Program rejected', action: 'reject' });
      toast.success('Audit program rejected');
      
      invalidateProgramsCache();
    } catch (error: any) {
      // Revert optimistic update
      const currentProgram = programs.find(p => p.id === programId);
      if (currentProgram) {
        updateProgram({ ...currentProgram, status: 'UNDER_REVIEW' });
      }
      
      const errorMessage = error.response?.data?.message || "Failed to reject audit program";
      setActionState(actionId, { loading: false, error: errorMessage, action: 'reject' });
      toast.error(errorMessage);
      throw error;
    } finally {
      setTimeout(() => clearActionState(actionId), 3000);
    }
  }, [accessToken, programs, updateProgram, setActionState, clearActionState, invalidateProgramsCache]);

  // Delete program
  const deleteProgram = useCallback(async (programId: string) => {
    if (!accessToken) return;

    const actionId = `delete-program-${programId}`;
    
    try {
      setActionState(actionId, { loading: true, action: 'delete' });
      
      // Optimistic update
      const currentProgram = programs.find(p => p.id === programId);
      if (currentProgram) {
        removeProgram(programId);
      }
      
      // TODO: Implement delete API call
      // await auditProgramService.deleteAuditProgram(programId);
      
      setActionState(actionId, { loading: false, success: 'Program deleted successfully', action: 'delete' });
      toast.success('Audit program deleted successfully');
    } catch (error: any) {
      // Revert optimistic update
      const currentProgram = programs.find(p => p.id === programId);
      if (currentProgram) {
        addProgram(currentProgram);
      }
      
      const errorMessage = error.response?.data?.message || "Failed to delete audit program";
      setActionState(actionId, { loading: false, error: errorMessage, action: 'delete' });
      toast.error(errorMessage);
      throw error;
    } finally {
      setTimeout(() => clearActionState(actionId), 3000);
    }
  }, [accessToken, programs, removeProgram, addProgram, setActionState, clearActionState]);

  // Auto-fetch on mount
  useEffect(() => {
    if (accessToken) {
      const doFetch = async () => {
        if (isFetchingRef.current) return;

        const cacheValid = isCacheValid(programsLastFetched);
        if (cacheValid) {
          console.debug('[useAuditPrograms] Using cached programs');
          return;
        }

        try {
          isFetchingRef.current = true;
          setProgramsLoading(true);
          setProgramsError(null);
          
          const response = await auditProgramService.getAuditPrograms({
            includeAudits: true,
            includeCreator: true
          });
          
          setPrograms(response.auditPrograms);
        } catch (error: any) {
          const errorMessage = error.response?.data?.message || "Failed to fetch audit programs";
          setProgramsError(errorMessage);
          toast.error(errorMessage);
          console.error('Error fetching audit programs:', error);
        } finally {
          setProgramsLoading(false);
          isFetchingRef.current = false;
        }
      };

      doFetch();
    }
  }, [accessToken, programsLastFetched, setPrograms, setProgramsLoading, setProgramsError]);

  return {
    programs,
    loading: programsLoading,
    error: programsError,
    fetchPrograms,
    createProgram,
    commitProgram,
    approveProgram,
    rejectProgram,
    deleteProgram,
    refresh: () => fetchPrograms(true)
  };
}; 