import { useCallback, useEffect, useState } from 'react';
import { useAuditPrograms } from './useAuditPrograms';
import { toast } from 'sonner';


interface AuditProgramWithAudits {
  id: string;
  title: string;
  status: string;
  audits: Array<{
    id: string;
    auditNo: number;
    type: string;
    managementReviewDate?: string;
    auditProgram: {
      id: string;
      title: string;
    };
    teamMembers: Array<{
      userId: string;
      role: string;
      user: {
        id: string;
        firstName: string;
        lastName: string;
      };
    }>;
  }>;
}

interface UseAuditProgramWithAuditsReturn {
  programs: AuditProgramWithAudits[];
  selectedProgram: AuditProgramWithAudits | null;
  selectedAudit: AuditProgramWithAudits['audits'][0] | null;
  loading: boolean;
  error: string | null;
  setSelectedProgramId: (id: string | null) => void;
  setSelectedAuditId: (id: string | null) => void;
  refreshData: () => Promise<void>;
  isTeamLeaderForSelectedAudit: boolean;
}

export const useAuditProgramWithAudits = (
  initialProgramId?: string,
  initialAuditId?: string
): UseAuditProgramWithAuditsReturn => {
  // Use the base hook with caching disabled to ensure fresh data
  const { 
    programs: rawPrograms, 
    loading: programsLoading, 
    error: programsError,
    refresh: refreshPrograms,
    clearCache
  } = useAuditPrograms({
    autoFetch: true,
    cache: false,
    includeAudits: true
  });

  // Local state
  const [selectedProgramId, setSelectedProgramId] = useState<string | null>(initialProgramId || null);
  const [selectedAuditId, setSelectedAuditId] = useState<string | null>(initialAuditId || null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Type-safe programs
  const programs = rawPrograms as AuditProgramWithAudits[];

  // Derived state
  const selectedProgram = selectedProgramId 
    ? programs.find(p => p.id === selectedProgramId) || null
    : null;

  const selectedAudit = selectedProgram && selectedAuditId
    ? selectedProgram.audits.find(a => a.id === selectedAuditId) || null
    : null;

  // Debug logging
  console.log('🔍 useAuditProgramWithAudits - Debug Info:', {
    selectedProgramId,
    selectedAuditId,
    selectedProgram: selectedProgram?.id,
    selectedAudit: selectedAudit?.id,
    programsCount: programs.length,
    auditsCount: selectedProgram?.audits?.length || 0
  });

  // Check if user is team leader for selected audit
  const isTeamLeaderForSelectedAudit = selectedAudit
    ? selectedAudit.teamMembers?.some(member => 
        member.role === 'TEAM_LEADER'
      ) || false
    : false;

  // Handle program selection
  const handleProgramSelection = useCallback((id: string | null) => {
    setSelectedProgramId(id);
    setSelectedAuditId(null); // Reset audit selection when program changes
  }, []);

  // Handle audit selection
  const handleAuditSelection = useCallback((id: string | null) => {
    setSelectedAuditId(id);
  }, []);

  // Refresh data
  const refreshData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      clearCache();
      await refreshPrograms();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to refresh data';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [clearCache, refreshPrograms]);

  // Initial data load
  useEffect(() => {
    setLoading(programsLoading);
    if (programsError) {
      setError(programsError);
    }
  }, [programsLoading, programsError]);

  // Validate selections when data changes
  useEffect(() => {
    if (!loading && programs.length > 0) {
      // Validate program selection
      if (selectedProgramId && !programs.some(p => p.id === selectedProgramId)) {
        handleProgramSelection(null);
        toast.warning('Selected program no longer exists');
      }

      // Validate audit selection
      if (selectedProgram && selectedAuditId && 
          !selectedProgram.audits.some(a => a.id === selectedAuditId)) {
        handleAuditSelection(null);
        toast.warning('Selected audit no longer exists');
      }
    }
  }, [loading, programs, selectedProgramId, selectedAuditId, selectedProgram]);

  return {
    programs,
    selectedProgram,
    selectedAudit,
    loading,
    error,
    setSelectedProgramId: handleProgramSelection,
    setSelectedAuditId: handleAuditSelection,
    refreshData,
    isTeamLeaderForSelectedAudit
  };
};