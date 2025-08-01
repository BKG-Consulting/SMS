import { useState, useEffect } from 'react';
import { useAuthStore } from '@/store/authStore';
import { getAllAuditReports, generateAuditReport, AuditReport } from '@/api/auditReportService';
import { toast } from 'sonner';

export const useAuditReports = () => {
  const { accessToken } = useAuthStore();
  const [reports, setReports] = useState<AuditReport[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadReports = async () => {
    if (!accessToken) return;
    
    setLoading(true);
    setError(null);
    try {
      const response = await getAllAuditReports(accessToken);
      setReports(response.reports);
    } catch (err: any) {
      console.error('Error loading audit reports:', err);
      setError(err.message || 'Failed to load audit reports');
      toast.error('Failed to load audit reports');
    } finally {
      setLoading(false);
    }
  };

  const generateReport = async (auditId: string) => {
    if (!accessToken) {
      toast.error('You are not authenticated');
      return null;
    }

    try {
      const response = await generateAuditReport(auditId, accessToken);
      if (response.document) {
        toast.success('Audit report generated successfully! You will be redirected to manage the document.');
        // Refresh the reports list
        await loadReports();
        return response.document;
      }
    } catch (err: any) {
      console.error('Error generating audit report:', err);
      toast.error(err.message || 'Failed to generate audit report');
      throw err;
    }
  };

  const refresh = () => {
    loadReports();
  };

  // Load reports on mount
  useEffect(() => {
    loadReports();
  }, [accessToken]);

  return {
    reports,
    loading,
    error,
    generateReport,
    refresh,
    loadReports
  };
}; 