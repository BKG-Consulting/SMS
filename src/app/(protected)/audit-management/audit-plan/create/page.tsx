"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { AuditPlanWizard } from "@/components/AuditPlan/AuditPlanWizard";
import { toast } from "sonner";
import { getAuditPlansByAudit } from '@/api/auditService';
import { useAuditPrograms } from "@/hooks/useAuditPrograms";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { ArrowLeft, FileText, AlertCircle } from "lucide-react";
import { usePermissionCheck } from "@/hooks/usePermissionCheck";

export default function CreateAuditPlanPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { accessToken, isAuthenticated } = useAuthStore();
  const { hasPermission } = usePermissionCheck();
  const { programs, loading: programsLoading } = useAuditPrograms();
  
  // Get pre-populated values from URL params
  const urlAuditId = searchParams.get('auditId');
  const urlProgramId = searchParams.get('programId');
  
  const [selectedProgramId, setSelectedProgramId] = useState<string>(urlProgramId || "");
  const [selectedAuditId, setSelectedAuditId] = useState<string>(urlAuditId || "");
  const [checkingPlan, setCheckingPlan] = useState(false);
  const [permissionsLoading, setPermissionsLoading] = useState(true);
  const [canCreateAuditPlan, setCanCreateAuditPlan] = useState(false);

  // Check permissions on mount
  useEffect(() => {
    const checkPermissions = async () => {
      try {
        const createPermission = await hasPermission('auditPlan:create');
        setCanCreateAuditPlan(createPermission);
      } catch (error) {
        console.error('Error checking permissions:', error);
        setCanCreateAuditPlan(false);
      } finally {
        setPermissionsLoading(false);
      }
    };

    checkPermissions();
  }, [hasPermission]);

  // Reset audit selection if program changes (only if not pre-populated)
  useEffect(() => {
    if (!urlAuditId) {
      setSelectedAuditId("");
    }
  }, [selectedProgramId, urlAuditId]);

  // Check for existing plan when audit is selected
  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/sign-in');
      return;
    }
    if (!selectedAuditId) return;
    setCheckingPlan(true);
    async function checkExistingPlan() {
      try {
        const plansRes = await getAuditPlansByAudit(selectedAuditId, accessToken || "");
        const existingPlan = plansRes?.auditPlans?.[0];
        if (existingPlan) {
          toast.info('An audit plan already exists for this audit. Redirecting to view existing plan.');
          router.replace(`/audit-management/audits/${selectedAuditId}/plan`);
        }
      } catch (e) {
        // ignore, allow creation if error
      } finally {
        setCheckingPlan(false);
      }
    }
    checkExistingPlan();
  }, [isAuthenticated, selectedAuditId, router, accessToken]);

  const handleComplete = (plan: any) => {
    toast.success('Audit plan created successfully!');
    const planId = plan?.id || plan?.auditPlan?.id;
    if (planId && selectedProgramId) {
      // Redirect to timetable page to create the timetable
      router.push(`/audits/${selectedProgramId}/${selectedAuditId}/timetable?planId=${planId}`);
    } else {
      router.push('/audit-management');
    }
  };

  const handleCancel = () => {
    router.back();
  };

  if (!isAuthenticated) return null;

  if (!permissionsLoading && !canCreateAuditPlan) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card>
          <CardContent className="p-8 text-center">
            <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Access Denied</h2>
            <p className="text-gray-600 mb-4">You don't have permission to create audit plans.</p>
            <Button onClick={() => router.back()}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Go Back
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Professional selection UI
  if (!selectedProgramId || !selectedAuditId) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          {/* Header */}
          <div className="mb-6">
            <Button 
              variant="outline" 
              onClick={() => router.back()}
              className="mb-4"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
            <h1 className="text-2xl font-bold text-gray-900">Create Audit Plan</h1>
            <p className="text-gray-600 mt-2">Select the audit program and audit to create a new audit plan.</p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Select Audit
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Program Selection */}
              <div className="space-y-2">
                <Label htmlFor="program">Audit Program *</Label>
                <Select value={selectedProgramId} onValueChange={setSelectedProgramId} disabled={programsLoading}>
                  <SelectTrigger>
                    <SelectValue placeholder={programsLoading ? "Loading programs..." : "Select an audit program"} />
                  </SelectTrigger>
                  <SelectContent>
                    {(programs || []).map((p: any) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Audit Selection */}
              {selectedProgramId && (
                <div className="space-y-2">
                  <Label htmlFor="audit">Audit *</Label>
                  <Select value={selectedAuditId} onValueChange={setSelectedAuditId} disabled={programsLoading}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select an audit" />
                    </SelectTrigger>
                    <SelectContent>
                      {(programs.find((p: any) => p.id === selectedProgramId)?.audits || []).map((a: any) => (
                        <SelectItem key={a.id} value={a.id}>
                          #{a.auditNo} - {a.type.replace(/_/g, ' ')}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* Loading State */}
              {checkingPlan && (
                <div className="flex items-center gap-2 text-blue-600">
                  <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                  <span>Checking for existing audit plan...</span>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Render the plan wizard once both are selected
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <Button 
          variant="outline" 
          onClick={() => router.back()}
          className="mb-4"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Selection
        </Button>
        <h1 className="text-2xl font-bold text-gray-900">Create Audit Plan</h1>
        <p className="text-gray-600 mt-2">
          Creating plan for Audit #{programs
            .find((p: any) => p.id === selectedProgramId)
            ?.audits?.find((a: any) => a.id === selectedAuditId)?.auditNo} 
          ({programs
            .find((p: any) => p.id === selectedProgramId)
            ?.audits?.find((a: any) => a.id === selectedAuditId)?.type.replace(/_/g, ' ')})
        </p>
      </div>
      
      <AuditPlanWizard
        auditId={selectedAuditId}
        programId={selectedProgramId}
        accessToken={accessToken || ""}
        onComplete={handleComplete}
        onCancel={handleCancel}
      />
    </div>
  );
} 