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

export default function AuditProgramDetailsPage() {
  const params = useParams();
  const programId = params.programId as string;
  const { accessToken } = useAuthStore();
  
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!programId || !accessToken) {
      setLoading(false);
      if (!accessToken) {
        setError("Authentication required");
      }
      return;
    }

    const fetchProgramDetails = async () => {
      try {
        setLoading(true);
        setError(null);
        
        console.log('Fetching program details for ID:', programId);
        console.log('Token available:', !!accessToken);
        
        const response = await auditProgramService.getAuditProgramById(programId);
        console.log('API Response:', response);
        
        setData(response);
      } catch (e) {
        console.error('Error fetching program details:', e);
        setError((e as any).message || 'Failed to fetch audit program details');
        toast.error('Failed to load audit program details');
      } finally {
        setLoading(false);
      }
    };

    fetchProgramDetails();
  }, [programId, accessToken]);

  if (loading) {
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
  
  if (!data) {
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
  
  const { auditProgram } = data;

  if (!auditProgram) {
    console.error('No auditProgram in response:', data);
    return (
      <div className="container mx-auto py-6">
        <Card>
          <CardContent className="py-6">
            <div className="flex items-center space-x-2 text-yellow-600 mb-4">
              <AlertCircle className="h-5 w-5" />
              <h2 className="text-lg font-semibold">Audit program not found</h2>
            </div>
            <p className="text-yellow-600 mb-4">The requested audit program could not be found.</p>
            <p className="text-sm text-gray-600">Program ID: {programId}</p>
            <Button 
              onClick={() => window.history.back()} 
              variant="outline"
            >
              Go Back
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Defensive: Ensure audits is always an array
  const safeProgram = {
    ...auditProgram,
    audits: Array.isArray(auditProgram.audits) ? auditProgram.audits : [],
  };

  // Log the fetched data for debugging
  console.log('Fetched program details:', safeProgram);

  return <AuditProgramDetailsClient program={safeProgram} />;
}