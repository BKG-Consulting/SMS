"use client";

import { useEffect, useState, useMemo } from "react";
import { useParams, useSearchParams, useRouter } from "next/navigation";
import { auditProgramService } from "@/api/auditProgramService";
import { getAuditPlansByAudit, approveAuditPlan, rejectAuditPlan, submitAuditPlanForApproval } from "@/api/auditService";
import { useAuth } from "@/context/auth-context";
import { useAuthStore } from "@/store/authStore";
import { usePermissionAction } from "@/hooks/usePermissionAction";
import { Button } from "@/components/ui/button";
import { ArrowLeft, CheckCircle, XCircle, Calendar } from "lucide-react";
import { toast } from "sonner";

export default function AuditPlanViewPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user } = useAuth();
  const { accessToken } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [audit, setAudit] = useState<any>(null);
  const [program, setProgram] = useState<any>(null);
  const [auditPlan, setAuditPlan] = useState<any>(null);
  const [tenant, setTenant] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showDeclineModal, setShowDeclineModal] = useState(false);
  const [declineReason, setDeclineReason] = useState("");
  const [committing, setCommitting] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const auditId = Array.isArray(params.auditId) ? params.auditId[0] : (params.auditId ?? "") || "";
        const planId = searchParams.get('planId');
        
        // Fetch audit plan with access token
        const plansRes = await getAuditPlansByAudit(auditId, accessToken || "");
        console.log('Debug - All audit plans:', plansRes?.auditPlans);
        
        let plan = null;
        if (planId) {
          plan = plansRes?.auditPlans?.find((p: any) => p.id === planId) || null;
          console.log('Debug - Found plan by ID:', plan);
        } else {
          plan = plansRes?.auditPlans?.find((p: any) => p.status === 'APPROVED') || plansRes?.auditPlans?.[0] || null;
          console.log('Debug - Found plan by status/default:', plan);
        }
        setAuditPlan(plan);

        // Fetch audit
        let auditRes = null;
        if (plan && plan.auditId) {
          auditRes = await auditProgramService.getAuditById(plan.auditId);
        } else {
          auditRes = await auditProgramService.getAuditById(auditId);
        }
        setAudit(auditRes.audit);

        // Fetch program and tenant
        if (auditRes.audit?.auditProgramId) {
          const programRes = await auditProgramService.getAuditProgramById(auditRes.audit.auditProgramId);
          setProgram(programRes.auditProgram);
          setTenant(programRes.auditProgram.tenant);
        }
      } catch (e: any) {
        setError(e && typeof e === 'object' && 'message' in e ? e.message : "Failed to load audit plan data");
      } finally {
        setLoading(false);
      }
    };
    
    if (params.auditId && accessToken) fetchData();
  }, [params.auditId, searchParams, accessToken]);

  // Handle redirect when no audit plan exists
  useEffect(() => {
    if (!loading && !error && audit && !auditPlan) {
      const auditId = Array.isArray(params.auditId) ? params.auditId[0] : (params.auditId ?? "");
      const programId = Array.isArray(params.programId) ? params.programId[0] : (params.programId ?? "");
      router.push(`/audit-management/audit-plan/create?auditId=${auditId}&programId=${programId}`);
    }
  }, [loading, error, audit, auditPlan, params.auditId, params.programId, router]);

  // Handle redirect when audit plan exists but has no timetable
  useEffect(() => {
    if (!loading && !error && auditPlan) {
      console.log('Debug - Audit plan timetable:', auditPlan.timetable);
      console.log('Debug - Timetable length:', auditPlan.timetable?.length);
      
      if (!auditPlan.timetable || auditPlan.timetable.length === 0) {
        const auditId = Array.isArray(params.auditId) ? params.auditId[0] : (params.auditId ?? "");
        const programId = Array.isArray(params.programId) ? params.programId[0] : (params.programId ?? "");
        console.log('Debug - Redirecting to timetable page:', `/audits/${programId}/${auditId}/timetable?planId=${auditPlan.id}`);
        
        toast.error("Timetable is required. Please complete the timetable first.");
        setTimeout(() => {
          router.push(`/audits/${programId}/${auditId}/timetable?planId=${auditPlan.id}`);
        }, 1000);
      }
    }
  }, [loading, error, auditPlan, params.auditId, params.programId, router]);

  const getOrganizationName = () => {
    if (tenant?.name) return tenant.name;
    if (tenant?.organizationName) return tenant.organizationName;
    if (user?.tenantName) return user.tenantName;
    if (program?.organization?.name) return program.organization.name;
    if (program?.tenant?.name) return program.tenant.name;
    return "Organization";
  };

  const formatDate = (date: any) => {
    return typeof date === 'string' && date ? new Date(date).toLocaleDateString() : '';
  };

  // Function to resolve participant IDs to names
  const resolveParticipantNames = (participants: string[]) => {
    if (!participants || !Array.isArray(participants)) return '';
    
    return participants.map(participant => {
      // If it's a role (like AUDITORS, STAFF, etc.), return as is
      if (['AUDITORS', 'STAFF', 'AUDITEE_MANAGEMENT', 'PROCESS_OWNER'].includes(participant)) {
        return participant.replace(/_/g, ' ');
      }
      
      // If it's a user ID, try to find the user in team members
      if (audit?.teamMembers) {
        const teamMember = audit.teamMembers.find((member: any) => member.user?.id === participant);
        if (teamMember) {
          return `${teamMember.user.firstName} ${teamMember.user.lastName}`;
        }
      }
      
      // If not found, return the ID as fallback
      return participant;
    }).join(', ');
  };

  const handleApprove = async () => {
    if (!auditPlan?.id || !accessToken) return;
    
    await executeWithPermission(
      'auditPlan:approve',
      async () => {
        setSubmitting(true);
        try {
          await approveAuditPlan(auditPlan.id, accessToken);
          toast.success("Audit plan approved successfully.");
          setAuditPlan({ ...auditPlan, status: "APPROVED" });
        } catch (e: any) {
          toast.error(e?.message || "Failed to approve audit plan");
        } finally {
          setSubmitting(false);
        }
      },
      {
        permissionDeniedMessage: 'You don\'t have permission to approve audit plans.'
      }
    );
  };

  const handleDecline = async () => {
    if (!auditPlan?.id || !accessToken) return;
    if (!declineReason.trim()) {
      toast.error("Please provide a reason for rejection.");
      return;
    }
    
    await executeWithPermission(
      'auditPlan:decline',
      async () => {
        setSubmitting(true);
        try {
          await rejectAuditPlan(auditPlan.id, accessToken, declineReason);
          toast.success("Audit plan rejected.");
          setAuditPlan({ ...auditPlan, status: "REJECTED" });
          setShowDeclineModal(false);
          setDeclineReason("");
        } catch (e: any) {
          toast.error(e?.message || "Failed to reject audit plan");
        } finally {
          setSubmitting(false);
        }
      },
      {
        permissionDeniedMessage: 'You don\'t have permission to decline audit plans.'
      }
    );
  };

  // Check if user can approve/decline using permission system
  const { executeWithPermission } = usePermissionAction();
  const [canApprove, setCanApprove] = useState(false);
  const [canDecline, setCanDecline] = useState(false);
  const [permissionsLoading, setPermissionsLoading] = useState(true);
  const canSubmit = true; // allow the plan creator/team to submit; backend enforces timetable

  // Check permissions on mount
  useEffect(() => {
    const checkPermissions = async () => {
      try {
        // For now, we'll set permissions based on user roles
        // This should be replaced with proper permission checking when available
        setCanApprove(true); // TODO: Replace with actual permission check
        setCanDecline(true); // TODO: Replace with actual permission check
      } catch (error) {
        console.error('Error checking permissions:', error);
        setCanApprove(false);
        setCanDecline(false);
      } finally {
        setPermissionsLoading(false);
      }
    };

    checkPermissions();
  }, []);

  // Debug logging
  console.log('Debug - User:', user);
  console.log('Debug - User roles:', user?.userRoles);
  console.log('Debug - User dept roles:', user?.userDepartmentRoles);
  console.log('Debug - User defaultRole:', user?.defaultRole);
  console.log('Debug - User primaryRole:', user?.primaryRole);
  console.log('Debug - Audit plan status:', auditPlan?.status);
  console.log('Debug - Can approve:', canApprove);
  console.log('Debug - Should show buttons:', auditPlan?.status === 'SUBMITTED' && canApprove);

  if (loading) {
    return (
      <div className="min-h-screen bg-white p-8">
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-gray-500">Loading audit plan...</p>
        </div>
      </div>
    );
  }

  if (error || !audit) {
    return (
      <div className="min-h-screen bg-white p-8">
        <div className="text-center py-12">
          <h2 className="text-xl font-semibold text-red-600 mb-2">Error Loading Audit Plan</h2>
          <p className="text-gray-500">{error || 'Audit not found'}</p>
        </div>
      </div>
    );
  }

  // If no audit plan exists, redirect to plan creation page
  if (!auditPlan) {
    return (
      <div className="min-h-screen bg-white p-8">
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-gray-500">Redirecting to create audit plan...</p>
        </div>
      </div>
    );
  }

  // If audit plan exists but has no timetable, show a helpful message
  if (auditPlan && (!auditPlan.timetable || auditPlan.timetable.length === 0)) {
    const auditId = Array.isArray(params.auditId) ? params.auditId[0] : (params.auditId ?? "");
    const programId = Array.isArray(params.programId) ? params.programId[0] : (params.programId ?? "");
    
    return (
      <div className="min-h-screen bg-white p-8">
        <div className="max-w-2xl mx-auto text-center py-12">
          <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Calendar className="h-8 w-8 text-yellow-600" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Timetable Required</h2>
          <p className="text-gray-600 mb-6">
            This audit plan doesn't have a timetable yet. You need to complete the timetable before you can review and submit the plan.
          </p>
          <Button
            onClick={() => router.push(`/audits/${programId}/${auditId}/timetable?planId=${auditPlan.id}`)}
            className="bg-blue-600 hover:bg-blue-700"
          >
            Complete Timetable
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <div className="bg-gray-50 border-b p-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <Button
            variant="ghost"
            onClick={() => window.history.back()}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
          
          {/* Debug status display */}
          <div className="text-sm text-gray-500">
            Status: {auditPlan?.status} | Can Approve: {canApprove ? 'Yes' : 'No'}
          </div>
          
          {/* Submit for Approval (if DRAFT/REJECTED) */}
          {(auditPlan.status === 'DRAFT' || auditPlan.status === 'REJECTED') && canSubmit && (
            <div className="flex items-center gap-2">
              <Button
                onClick={async () => {
                  if (!auditPlan?.id || !accessToken) return;
                  setCommitting(true);
                  try {
                    await submitAuditPlanForApproval(auditPlan.id, accessToken);
                    toast.success('Plan submitted for approval');
                    setAuditPlan({ ...auditPlan, status: 'SUBMITTED' });
                  } catch (e: any) {
                    toast.error(e?.message || 'Failed to submit plan');
                  } finally {
                    setCommitting(false);
                  }
                }}
                disabled={committing}
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700"
              >
                {committing ? 'Submitting...' : 'Submit for Approval'}
              </Button>
            </div>
          )}


        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto p-8">
        {/* Organization Header */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            {getOrganizationName()}
          </h1>
        </div>

        {/* Title */}
        <div className="text-center mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-1">
            {program?.title || 'Audit Program'}
          </h2>
          <p className="text-lg text-gray-600">
            {audit.type} Audit
          </p>
        </div>

        {/* Audit Dates */}
        <div className="mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-3">Audit Period</h3>
          <div className="border-l-4 border-blue-600 pl-4">
            <p className="text-gray-700">
              <span className="font-medium">From:</span> {formatDate(audit.auditDateFrom)}
            </p>
            <p className="text-gray-700">
              <span className="font-medium">To:</span> {formatDate(audit.auditDateTo)}
            </p>
          </div>
        </div>

        {/* Objectives */}
        {auditPlan.objectives && auditPlan.objectives.length > 0 && (
          <div className="mb-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Objectives</h3>
            <div className="border-l-4 border-green-600 pl-4">
              <ol className="list-decimal list-inside space-y-1 text-gray-700">
                {auditPlan.objectives.map((objective: string, index: number) => (
                  <li key={index} className="text-sm">{objective}</li>
                ))}
              </ol>
            </div>
          </div>
        )}

        {/* Scope */}
        {auditPlan.scope && auditPlan.scope.length > 0 && (
          <div className="mb-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Scope</h3>
            <div className="border-l-4 border-purple-600 pl-4">
              <ol className="list-decimal list-inside space-y-1 text-gray-700">
                {auditPlan.scope.map((item: string, index: number) => (
                  <li key={index} className="text-sm">{item}</li>
                ))}
              </ol>
            </div>
          </div>
        )}

        {/* Criteria */}
        {auditPlan.criteria && auditPlan.criteria.length > 0 && (
          <div className="mb-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Criteria</h3>
            <div className="border-l-4 border-orange-600 pl-4">
              <ol className="list-decimal list-inside space-y-1 text-gray-700">
                {auditPlan.criteria.map((item: string, index: number) => (
                  <li key={index} className="text-sm">{item}</li>
                ))}
              </ol>
            </div>
          </div>
        )}

        {/* Methods */}
        {auditPlan.methods && auditPlan.methods.length > 0 && (
          <div className="mb-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Methods</h3>
            <div className="border-l-4 border-red-600 pl-4">
              <ol className="list-decimal list-inside space-y-1 text-gray-700">
                {auditPlan.methods.map((item: string, index: number) => (
                  <li key={index} className="text-sm">{item}</li>
                ))}
              </ol>
            </div>
          </div>
        )}

        {/* Audit Team */}
        {audit.teamMembers && audit.teamMembers.length > 0 && (
          <div className="mb-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Audit Team</h3>
            <div className="border-l-4 border-indigo-600 pl-4">
              <div className="space-y-2">
                {audit.teamMembers.map((member: any, index: number) => (
                  <div key={index} className="text-sm text-gray-700">
                    <span className="font-medium">
                      {member.user?.firstName} {member.user?.lastName}
                    </span>
                    <span className="text-gray-500 ml-2">({member.role?.replace(/_/g, ' ')})</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Timetable */}
        {auditPlan.timetable && auditPlan.timetable.length > 0 && (
          <div className="mb-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Timetable</h3>
            <div className="border border-gray-300">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left p-3 text-sm font-medium text-gray-900">No.</th>
                    <th className="text-left p-3 text-sm font-medium text-gray-900">Time</th>
                    <th className="text-left p-3 text-sm font-medium text-gray-900">Activity</th>
                    <th className="text-left p-3 text-sm font-medium text-gray-900">Participants</th>
                  </tr>
                </thead>
                <tbody>
                  {auditPlan.timetable.map((slot: any, index: number) => (
                    <tr key={slot.id} className="border-t border-gray-200">
                      <td className="p-3 text-sm text-gray-700">{index + 1}</td>
                      <td className="p-3 text-sm text-gray-700">
                        {slot.from} - {slot.to}
                      </td>
                      <td className="p-3 text-sm text-gray-700">{slot.activity}</td>
                      <td className="p-3 text-sm text-gray-700">
                        {resolveParticipantNames(slot.participants)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Notes */}
        {auditPlan.notes && (
          <div className="mb-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Notes</h3>
            <div className="border-l-4 border-gray-600 pl-4">
              <p className="text-sm text-gray-700 whitespace-pre-wrap">{auditPlan.notes}</p>
            </div>
          </div>
        )}

        {/* Requirements */}
        {auditPlan.requirements && (
          <div className="mb-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Requirements</h3>
            <div className="border-l-4 border-gray-600 pl-4">
              <p className="text-sm text-gray-700 whitespace-pre-wrap">{auditPlan.requirements}</p>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="mt-12 pt-6 border-t border-gray-200">
          <div className="text-center text-sm text-gray-500">
            <p>Generated on {new Date().toLocaleDateString()}</p>
            <p>Audit Plan Status: {auditPlan.status}</p>
          </div>
        </div>

        {/* Approval/Decline Actions - At the bottom */}
        {auditPlan.status === 'SUBMITTED' && (canApprove || canDecline) && (
          <div className="mt-8 pt-6 border-t border-gray-200">
            <div className="text-center">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Review Decision</h3>
              <div className="flex justify-center gap-4">
                {canDecline && (
                  <Button
                    onClick={() => setShowDeclineModal(true)}
                    variant="outline"
                    disabled={submitting}
                    className="flex items-center gap-2 text-red-600 border-red-200 hover:bg-red-50 px-8 py-3"
                  >
                    <XCircle className="h-5 w-5" />
                    Decline Plan
                  </Button>
                )}
                {canApprove && (
                  <Button
                    onClick={handleApprove}
                    disabled={submitting}
                    className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-8 py-3"
                  >
                    <CheckCircle className="h-5 w-5" />
                    {submitting ? "Approving..." : "Approve Plan"}
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Decline Modal */}
      {showDeclineModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Decline Audit Plan</h3>
            <textarea
              value={declineReason}
              onChange={(e) => setDeclineReason(e.target.value)}
              placeholder="Please provide a reason for rejection..."
              className="w-full p-3 border border-gray-300 rounded-md mb-4 h-32 resize-none"
            />
            <div className="flex gap-2 justify-end">
              <Button
                variant="outline"
                onClick={() => setShowDeclineModal(false)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button
                onClick={handleDecline}
                disabled={submitting || !declineReason.trim()}
                className="bg-red-600 hover:bg-red-700"
              >
                {submitting ? "Declining..." : "Decline"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
} 