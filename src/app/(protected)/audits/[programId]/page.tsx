"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useParams } from "next/navigation";
import AuditProgramDetailsClient from "./AuditProgramDetailsClient";
import { auditProgramService } from "@/api/auditProgramService";
import { useAuthStore } from "@/store/authStore";
import { useAuditStore, useCurrentProgram, useCurrentProgramState } from "@/store/auditStore";
import { useAuditProgramById } from "@/hooks/useAuditPrograms";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertCircle, RefreshCw } from "lucide-react";
import { toast } from "sonner";

// ===== TYPES =====
interface AuditProgramDetailsPageProps {}

interface LoadingState {
  isLoading: boolean;
  message: string;
}

// ===== CONSTANTS =====
const STALE_MS = 2 * 60 * 1000; // 2 minutes

// ===== UTILITY FUNCTIONS =====
const isDataStale = (lastFetched: number | null): boolean => {
  if (!lastFetched) return true;
  return Date.now() - lastFetched > STALE_MS;
};

// ===== COMPONENTS =====
const LoadingComponent: React.FC<{ message: string }> = ({ message }) => (
  <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
      <Card className="border border-slate-200/60 shadow-sm bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-xl">
        <CardContent className="flex items-center justify-center py-16">
          <div className="flex items-center space-x-3">
            <div className="w-6 h-6 border-2 border-slate-300 border-t-[#00A79D] dark:border-slate-600 dark:border-t-[#00A79D] rounded-full animate-spin" />
            <span className="text-slate-600 dark:text-slate-400 font-medium">{message}</span>
            </div>
          </CardContent>
        </Card>
    </div>
      </div>
    );

const ErrorComponent: React.FC<{ error: string; programId: string; onRetry: () => void }> = ({ 
  error, 
  programId, 
  onRetry 
}) => (
  <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
      <Card className="border border-red-200/60 shadow-sm bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-xl">
        <CardContent className="py-8">
          <div className="flex items-center space-x-3 text-red-700 dark:text-red-400 mb-4">
            <div className="p-2 bg-red-50 dark:bg-red-900/30 rounded-lg">
              <AlertCircle className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-semibold">Failed to load audit program details</h2>
          </div>
          <p className="text-red-600 dark:text-red-400 mb-4">{error}</p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">Program ID: {programId}</p>
            <Button 
            onClick={onRetry} 
              variant="outline"
            className="border-red-200 text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950/30"
            >
            <RefreshCw className="h-4 w-4 mr-2" />
              <span>Retry</span>
            </Button>
          </CardContent>
        </Card>
    </div>
      </div>
    );

const NoDataComponent: React.FC<{ programId: string; onRetry: () => void }> = ({ 
  programId, 
  onRetry 
}) => (
  <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
      <Card className="border border-slate-200/60 shadow-sm bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-xl">
        <CardContent className="py-8">
          <div className="flex items-center space-x-3 text-slate-700 dark:text-slate-300 mb-4">
            <div className="p-2 bg-slate-100 dark:bg-slate-700/50 rounded-lg">
              <AlertCircle className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-semibold">No data available</h2>
          </div>
          <p className="text-slate-600 dark:text-slate-400">No audit program details found.</p>
          <p className="text-sm text-slate-500 dark:text-slate-500 mt-2">Program ID: {programId}</p>
            <Button 
            onClick={onRetry} 
              variant="outline"
            className="mt-4 border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              <span>Retry</span>
            </Button>
          </CardContent>
        </Card>
      </div>
  </div>
);

// ===== MAIN COMPONENT =====
export default function AuditProgramDetailsPage({}: AuditProgramDetailsPageProps) {
  const params = useParams();
  const programId = params.programId as string;
  const { accessToken } = useAuthStore();
  const [hydrated, setHydrated] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  // ===== CUSTOM HOOKS =====
  const { program, loading, error, lastFetched, fetchProgram, refreshProgram } = useAuditProgramById(programId, {
    autoFetch: true, // Let the hook handle fetching automatically
    cache: true
  });

  // ===== CALLBACKS =====
  const handleRetry = useCallback(() => {
    setRetryCount(prev => prev + 1);
    fetchProgram(); // Use the hook's fetch function
  }, [fetchProgram]);

  // ===== EFFECTS =====
  // Hydration effect
  useEffect(() => {
    setHydrated(true);
  }, []);

  // ===== RENDER LOGIC =====
  // Not hydrated yet
  if (!hydrated) {
    return <LoadingComponent message="Initializing..." />;
  }

  // Loading state
  if (loading) {
    return <LoadingComponent message="Loading audit program details..." />;
  }

  // Error state
  if (error) {
    return (
      <ErrorComponent 
        error={error} 
        programId={programId} 
        onRetry={handleRetry} 
      />
    );
  }

  // No data state
  if (!program) {
    return (
      <NoDataComponent 
        programId={programId} 
        onRetry={handleRetry} 
      />
    );
  }

  // Success state - render the client component
  return <AuditProgramDetailsClient program={program} />;
}