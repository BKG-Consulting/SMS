"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  ArrowLeft, 
  Edit, 
  Trash2, 
  Users, 
  Calendar, 
  Target, 
  AlertTriangle,
  Loader2,
  CheckCircle
} from "lucide-react";
import { toast } from "sonner";
import { auditProgramService } from "@/api/auditProgramService";
import AuditDetailsForm from "./_components/AuditDetailsForm";
import TeamManagement from "./_components/TeamManagement";
import DateScheduling from "./_components/DateScheduling";
import { useAuditStore } from "@/store/auditStore";
import { useAuthStore } from "@/store/authStore";


interface AuditManagementClientProps {
  params: {
    programId: string;
    auditId: string;
  };
  initialAudit: any;
  initialProgram: any;
}

export default function AuditManagementClient({ params, initialAudit, initialProgram }: AuditManagementClientProps) {
  const router = useRouter();
  const {
    audit,
    program,
    isLoading,
    error,
    setAudit,
    setProgram,
    setIsLoading,
    setError,
    clearAuditState
  } = useAuditStore();
  const { user: currentUser } = useAuthStore();
  const [isDeleting, setIsDeleting] = useState(false);
  const [hasFetched, setHasFetched] = useState(false);

  // Hydrate zustand store on mount
  useEffect(() => {
    setAudit(initialAudit);
    setProgram(initialProgram);
    setIsLoading(false);
    setError(null);
    setHasFetched(true);
    return () => clearAuditState();
  }, [initialAudit, initialProgram, setAudit, setProgram, setIsLoading, setError, clearAuditState]);

  // Only used for refresh, not initial load
  const fetchData = useCallback(async () => {
    if (!params.auditId || !params.programId) {
      setIsLoading(false);
      setError('Missing audit or program ID.');
      setHasFetched(true);
      return;
    }
    setIsLoading(true);
    try {
      const auditUrl = `http://localhost:4000/api/audits/${params.auditId}`;
      const programUrl = `http://localhost:4000/api/audit-programs/${params.programId}`;
      const auditRes = await fetch(auditUrl, { credentials: 'include', headers: { 'Accept': 'application/json' } });
      const auditResponse = await auditRes.json();
      const programRes = await fetch(programUrl, { credentials: 'include', headers: { 'Accept': 'application/json' } });
      const programResponse = await programRes.json();
      setAudit(auditResponse.audit);
      setProgram(programResponse.auditProgram);
      setError(null);
    } catch (err) {
      setError('Failed to load audit data.');
      toast.error('Failed to load audit data.');
    } finally {
      setIsLoading(false);
      setHasFetched(true);
    }
  }, [params.auditId, params.programId, setAudit, setProgram, setIsLoading, setError]);

  const refreshData = async () => {
    toast.info("Refreshing data...");
    await fetchData();
  };

  const handleDeleteAudit = async () => {
    if (!audit || !confirm('Are you sure you want to delete this audit? This action cannot be undone.')) {
      return;
    }
    try {
      setIsDeleting(true);
      await auditProgramService.deleteAudit(audit.id);
      toast.success('Audit deleted successfully');
      router.push(`/audits/${program.id}`);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to delete audit');
    } finally {
      setIsDeleting(false);
    }
  };
  
  if (isLoading || !hasFetched) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-200px)]">
        <Loader2 className="h-12 w-12 animate-spin text-gray-500" />
        <span className="ml-4 text-lg text-gray-600">Loading Audit Details...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto py-6">
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center justify-center text-red-800 text-center">
              <AlertTriangle className="h-10 w-10 mb-2" />
              <h2 className="text-xl font-bold mb-1">Error Loading Audit</h2>
              <p className="mb-4">{error}</p>
              <Button
                variant="destructive"
                onClick={() => router.push(`/audits`)}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Audits List
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }
  
  if (!audit || !program) {
    // Debug: log missing data
    console.log('Audit or Program missing:', { audit, program });
    return (
      <div className="container mx-auto py-6">
        <Card className="border-yellow-200 bg-yellow-50">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center justify-center text-yellow-800 text-center">
              <AlertTriangle className="h-10 w-10 mb-2" />
              <h2 className="text-xl font-bold mb-1">Audit Data Not Found</h2>
              <p className="mb-4">Could not load the necessary audit or program information.</p>
              <Button
                onClick={() => router.push(`/audits`)}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Audits List
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const canEdit = program?.status === 'DRAFT';
  const canAppoint = program?.status === 'APPROVED';

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push(`/audits/${program.id}`)}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Program
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Audit #{audit.auditNo} - {audit.type.replace(/_/g, ' ')}
            </h1>
            <div className="flex items-center gap-2 mt-1">
              <Badge>{audit.status}</Badge>
              <span className="text-sm text-gray-500">
                Program: {program.title} ({program.status})
              </span>
            </div>
          </div>
        </div>
        
        {canEdit && (
          <div className="flex items-center gap-2">
            <Button
              variant="destructive"
              size="sm"
              onClick={handleDeleteAudit}
              disabled={isDeleting}
              className="flex items-center gap-2"
            >
              <Trash2 className="h-4 w-4" />
              {isDeleting ? 'Deleting...' : 'Delete Audit'}
            </Button>
          </div>
        )}
      </div>

       {!canEdit && !canAppoint && (
        <Card className="border-orange-200 bg-orange-50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-orange-800">
              <AlertTriangle className="h-4 w-4" />
              <span className="text-sm font-medium">
                This audit can no longer be edited because the program has been committed or is not in a state that allows for team appointments.
              </span>
            </div>
          </CardContent>
        </Card>
      )}
      
      {canAppoint && (
        <Card className="border-green-200 bg-green-50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-green-800">
              <CheckCircle className="h-4 w-4" />
              <span className="text-sm font-medium">
                This program has been approved. You can now appoint team leaders and members.
              </span>
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="details" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="details"><Target className="mr-2 h-4 w-4"/>Details</TabsTrigger>
          <TabsTrigger value="team"><Users className="mr-2 h-4 w-4"/>Team</TabsTrigger>
          <TabsTrigger value="schedule"><Calendar className="mr-2 h-4 w-4"/>Schedule</TabsTrigger>
        </TabsList>
        <TabsContent value="details" className="mt-6">
          <AuditDetailsForm 
            audit={audit}
            onSave={refreshData}
            canEdit={canEdit}
          />
        </TabsContent>
        <TabsContent value="team" className="mt-6">
          <TeamManagement 
            audit={audit}
            program={program}
            currentUser={currentUser}
            onUpdate={refreshData}
          />
        </TabsContent>
        <TabsContent value="schedule" className="mt-6">
          <DateScheduling 
            audit={audit}
            onUpdate={refreshData}
            canEdit={canEdit}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
