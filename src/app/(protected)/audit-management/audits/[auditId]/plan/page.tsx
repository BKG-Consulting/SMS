"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { useAuth } from "@/context/auth-context";
import { AuditPlanWizard } from "@/components/AuditPlan/AuditPlanWizard";
import { toast } from "sonner";
import { getAuditPlansByAudit } from '@/api/auditService';
import { auditProgramService } from '@/api/auditProgramService';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, FileText, Calendar, Users, Target, CheckCircle } from "lucide-react";

export default function AuditPlanPage() {
  const router = useRouter();
  const params = useParams();
  const auditId = params.auditId as string;
  const { accessToken, isAuthenticated } = useAuthStore();
  const { user } = useAuth();
  const [checkingPlan, setCheckingPlan] = useState(false);
  const [existingPlan, setExistingPlan] = useState<any>(null);
  const [audit, setAudit] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Check if user has permission to create audit plans
  const canCreatePlan = user?.roles?.some((r: any) => 
    ['TEAM_LEADER', 'TEAM_MEMBER', 'AUDITOR', 'HOD_AUDITOR'].includes(r.name)
  ) || user?.defaultRole?.name === 'TEAM_LEADER' || 
     user?.defaultRole?.name === 'TEAM_MEMBER' || 
     user?.defaultRole?.name === 'AUDITOR' || 
     user?.defaultRole?.name === 'HOD_AUDITOR';

  // Load audit details and check for existing plan
  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/sign-in');
      return;
    }
    if (!auditId) return;
    
    setLoading(true);
    setError(null);
    async function loadAuditData() {
      try {
        // Fetch audit details
        const auditResponse = await auditProgramService.getAuditById(auditId);
        const auditData = auditResponse.audit;
        setAudit(auditData);

        // Check team membership after audit data is loaded
        const isTeamMemberForAudit = auditData?.teamMembers?.some((member: any) => 
          member.userId === user?.id && ['TEAM_LEADER', 'TEAM_MEMBER'].includes(member.role)
        ) || false;

        const isTeamLeaderForAudit = auditData?.teamMembers?.some((member: any) => 
          member.userId === user?.id && member.role === 'TEAM_LEADER'
        ) || false;

        // Debug logging
        console.log('Plan Page - User object:', user);
        console.log('Plan Page - User ID:', user?.id);
        console.log('Plan Page - Audit team members:', auditData?.teamMembers);
        console.log('Plan Page - Is team member for audit:', isTeamMemberForAudit);
        console.log('Plan Page - Is team leader for audit:', isTeamLeaderForAudit);

        // Check permissions after audit data is loaded
        if (!canCreatePlan && !isTeamMemberForAudit) {
          setError('You must be a team member to create an audit plan. Please contact your team leader or administrator.');
          setLoading(false);
          return;
        }

        // Check for existing plan
        const plansRes = await getAuditPlansByAudit(auditId, accessToken || "");
        const plan = plansRes?.auditPlans?.[0];
        if (plan) {
          setExistingPlan(plan);
          toast.info('An audit plan already exists for this audit.');
        }
      } catch (e: any) {
        console.error('Error loading audit data:', e);
        
        // Handle specific permission error
        if (e.message?.includes('team member') || e.message?.includes('permission')) {
          setError('You must be a team member to create an audit plan. Please contact your team leader or administrator.');
        } else {
          setError('Failed to load audit information. Please try again.');
        }
        toast.error('Failed to load audit information');
      } finally {
        setLoading(false);
        setCheckingPlan(false);
      }
    }
    loadAuditData();
  }, [isAuthenticated, auditId, router, accessToken, canCreatePlan, user]);

  const handleComplete = (plan: any) => {
    toast.success('Audit plan created successfully!');
    const planId = plan?.id || plan?.auditPlan?.id;
    if (planId && audit) {
      // Navigate to timetable with planId and audit context
      router.push(`/audits/${audit.auditProgramId}/${auditId}/timetable?planId=${planId}`);
    } else {
      router.push('/auditors');
    }
  };

  const handleCancel = () => {
    router.back();
  };

  const handleViewExistingPlan = () => {
    if (existingPlan && audit) {
      // Navigate to timetable with existing planId and audit context
      router.push(`/audits/${audit.auditProgramId}/${auditId}/timetable?planId=${existingPlan.id}`);
    }
  };

  if (!isAuthenticated) return null;

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center py-12">
          <div className="flex items-center gap-3">
            <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
            <span className="text-gray-600">Loading audit information...</span>
          </div>
        </div>
      </div>
    );
  }

  // Show error state
  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="mb-6">
            <Button
              variant="ghost"
              onClick={() => router.back()}
              className="mb-4"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
            <h1 className="text-2xl font-bold text-gray-900">Create Audit Plan</h1>
          </div>

          {/* Error Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-red-600">
                <CheckCircle className="h-5 w-5" />
                Access Restricted
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                      <span className="text-red-600 text-sm font-bold">!</span>
                    </div>
                    <div>
                      <h3 className="font-medium text-red-900 mb-2">Permission Required</h3>
                      <p className="text-red-700 text-sm leading-relaxed">
                        {error}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h4 className="font-medium text-blue-900 mb-2">What you can do:</h4>
                  <ul className="text-blue-700 text-sm space-y-1">
                    <li>• Contact your team leader to be added to the audit team</li>
                    <li>• Ask your administrator to assign you the appropriate role</li>
                    <li>• View existing audit plans if you have read access</li>
                  </ul>
                </div>

                <div className="flex gap-3">
                  <Button onClick={() => router.back()}>
                    Back to Audit
                  </Button>
                  <Button variant="outline" onClick={() => window.location.reload()}>
                    Try Again
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // If plan exists, show plan overview
  if (existingPlan) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="mb-6">
            <Button
              variant="ghost"
              onClick={() => router.back()}
              className="mb-4"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
            <h1 className="text-2xl font-bold text-gray-900">Audit Plan Overview</h1>
            <p className="text-gray-600 mt-2">An audit plan already exists for this audit</p>
          </div>

          {/* Plan Details */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                {existingPlan.title || 'Audit Plan'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <Calendar className="h-5 w-5 text-gray-500" />
                    <div>
                      <p className="font-medium">Status</p>
                      <p className="text-sm text-gray-600">{existingPlan.status || 'Draft'}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <Users className="h-5 w-5 text-gray-500" />
                    <div>
                      <p className="font-medium">Team Members</p>
                      <p className="text-sm text-gray-600">{existingPlan.teamMembers?.length || 0} members</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <Target className="h-5 w-5 text-gray-500" />
                    <div>
                      <p className="font-medium">Objectives</p>
                      <p className="text-sm text-gray-600">{existingPlan.objectives?.length || 0} objectives</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <CheckCircle className="h-5 w-5 text-gray-500" />
                    <div>
                      <p className="font-medium">Timetable</p>
                      <p className="text-sm text-gray-600">{existingPlan.timetable?.length || 0} activities</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex gap-3">
                <Button onClick={handleViewExistingPlan}>
                  View Timetable
                </Button>
                <Button variant="outline" onClick={handleCancel}>
                  Back to Audit
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Show plan creation wizard
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <Button
            variant="ghost"
            onClick={() => router.back()}
            className="mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <h1 className="text-2xl font-bold text-gray-900">Create Audit Plan</h1>
          <p className="text-gray-600 mt-2">Define the scope, objectives, and schedule for this audit</p>
        </div>

        {/* Plan Creation Wizard */}
        {audit && (
          <AuditPlanWizard
            auditId={auditId}
            programId={audit.auditProgramId}
            accessToken={accessToken || ""}
            onComplete={handleComplete}
            onCancel={handleCancel}
          />
        )}
      </div>
    </div>
  );
} 