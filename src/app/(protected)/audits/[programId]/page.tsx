"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import AuditProgramDetailsClient from "./AuditProgramDetailsClient";
import { auditProgramService } from "@/api/auditProgramService";
import { useAuthStore } from "@/store/authStore";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertCircle, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { useAuditStore } from "@/store/auditStore";

export default function AuditProgramDetailsPage() {
  const params = useParams();
  const programId = params.programId as string;
  const { accessToken } = useAuthStore();
  const {
    program,
    isLoading,
    error,
    setProgram,
    setIsLoading,
    setError,
    clearAuditState
  } = useAuditStore();

  useEffect(() => {
    if (!programId || !accessToken) {
      setIsLoading(false);
      if (!accessToken) {
        setError("Authentication required");
      }
      return;
    }

    const fetchProgramDetails = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const response = await auditProgramService.getAuditProgramById(programId);
        setProgram(response.auditProgram);
      } catch (e) {
        setError((e as any).message || 'Failed to fetch audit program details');
        toast.error('Failed to load audit program details');
      } finally {
        setIsLoading(false);
      }
    };

    fetchProgramDetails();
    return () => clearAuditState();
  }, [programId, accessToken, setProgram, setIsLoading, setError, clearAuditState]);

  if (isLoading) {
    return (
      <div className="container mx-auto py-6">
        <Card>
          <CardContent className="flex items-center justify-center py-12">
            <div className="flex items-center space-x-2">
              <RefreshCw className="h-6 w-6 animate-spin" />
              <span>Loading audit program details...</span>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto py-6">
        <Card>
          <CardContent className="py-6">
            <div className="flex items-center space-x-2 text-red-600 mb-4">
              <AlertCircle className="h-5 w-5" />
              <h2 className="text-lg font-semibold">Failed to load audit program details</h2>
            </div>
            <p className="text-red-600 mb-4">{error}</p>
            <p className="text-sm text-gray-600 mb-4">Program ID: {programId}</p>
            <Button 
              onClick={() => window.location.reload()} 
              variant="outline"
              className="flex items-center space-x-2"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Retry</span>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!program) {
    return (
      <div className="container mx-auto py-6">
        <Card>
          <CardContent className="py-6">
            <div className="flex items-center space-x-2 text-blue-600 mb-4">
              <AlertCircle className="h-5 w-5" />
              <h2 className="text-lg font-semibold">No data available</h2>
            </div>
            <p className="text-blue-600">No audit program details found.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Defensive: Ensure audits is always an array
  const safeProgram = {
    ...program,
    audits: Array.isArray(program.audits) ? program.audits : [],
  };

  return <AuditProgramDetailsClient program={safeProgram} />;
}