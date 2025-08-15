import { useEffect, useState } from "react";
import { useParams, useSearchParams, useRouter } from "next/navigation";
import { auditProgramService } from "@/api/auditProgramService";
import { getAuditPlansByAudit, fetchGeneralAuditNotificationDate, approveAuditPlan, rejectAuditPlan } from "@/api/auditService";
import { useAuth } from "@/context/auth-context";
import { usePermissions } from "@/context/permission-context";
import { toast } from "sonner";

export default function useAuditTimetableData() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { token: accessToken, user } = useAuth();
  const { hasPermission } = usePermissions();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [audit, setAudit] = useState<any>(null);
  const [program, setProgram] = useState<any>(null);
  const [tenant, setTenant] = useState<any>(null);
  const [auditPlan, setAuditPlan] = useState<any>(null);
  const [notificationDate, setNotificationDate] = useState<string | null>(null);
  const [team, setTeam] = useState<any[]>([]);
  const [auditDates, setAuditDates] = useState<{ from?: string; to?: string }>({});
  const isReview = searchParams.get("review") === "1";
  const isMR = hasPermission('auditProgram:approve');
  const [reviewing, setReviewing] = useState(false);
  const [declineModal, setDeclineModal] = useState(false);
  const [declineReason, setDeclineReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const auditId = Array.isArray(params.auditId) ? params.auditId[0] : (params.auditId ?? "") || "";
        // 1. Fetch audit plan(s)
        const plansRes = await getAuditPlansByAudit(auditId, accessToken || "");
        // Plan selection logic
        const planIdParam = searchParams.get('planId');
        let plan = null;
        if (planIdParam) {
          plan = plansRes?.auditPlans?.find((p: any) => p.id === planIdParam) || null;
        } else {
          plan = plansRes?.auditPlans?.find((p: any) => p.status === 'APPROVED') || plansRes?.auditPlans?.[0] || null;
        }
        setAuditPlan(plan);
        // 2. Fetch audit (using plan.auditId if available, else params.auditId)
        let auditRes = null;
        if (plan && plan.auditId) {
          auditRes = await auditProgramService.getAuditById(plan.auditId);
        } else {
          auditRes = await auditProgramService.getAuditById(auditId);
        }
        setAudit(auditRes.audit);
        
        // Ensure team members have the correct structure for timetable
        const formattedTeam = auditRes.audit?.teamMembers?.map((member: any) => {
          // Handle different possible structures
          if (member.user) {
            return {
              user: {
                id: member.user.id || member.userId,
                firstName: member.user.firstName,
                lastName: member.user.lastName,
                email: member.user.email
              },
              role: member.role
            };
          } else {
            // If member is the user object directly
            return {
              user: {
                id: member.id || member.userId,
                firstName: member.firstName,
                lastName: member.lastName,
                email: member.email
              },
              role: member.role
            };
          }
        }) || [];
        
        setTeam(formattedTeam);
        setAuditDates({
          from: auditRes.audit?.auditDateFrom || undefined,
          to: auditRes.audit?.auditDateTo || undefined,
        });
        // 3. Fetch program and tenant
        if (auditRes.audit?.auditProgramId) {
          const programRes = await auditProgramService.getAuditProgramById(auditRes.audit.auditProgramId);
          console.log('Program response:', programRes);
          setProgram(programRes.auditProgram);
          
          // Debug tenant fetching
          console.log('programRes.auditProgram.tenant:', programRes.auditProgram.tenant);
          console.log('user from auth context:', user);
          
          // Set tenant with fallback to user's tenant if program tenant is missing
          const programTenant = programRes.auditProgram.tenant;
          
          // Create fallback tenant object from user's tenant info if program tenant is missing
          const userTenantFallback = user?.tenantName ? {
            id: user.tenantId,
            name: user.tenantName
          } : null;
          
          const fallbackTenant = programTenant || userTenantFallback;
          console.log('Setting tenant to:', fallbackTenant);
          setTenant(fallbackTenant);
        } else {
          // If no audit program ID, create tenant object from user's tenant info
          const userTenant = user?.tenantName ? {
            id: user.tenantId,
            name: user.tenantName
          } : null;
          console.log('No auditProgramId, using user tenant:', userTenant);
          setTenant(userTenant);
        }
        // 4. Fetch notification date
        const notifRes = await fetchGeneralAuditNotificationDate(auditId, accessToken || "").catch(() => ({ date: null }));
        setNotificationDate(notifRes.date ? new Date(notifRes.date).toLocaleDateString() : null);
      } catch (e: any) {
        setError(e && typeof e === 'object' && 'message' in e ? e.message : "Failed to load audit timetable data");
        toast.error(e && typeof e === 'object' && 'message' in e ? e.message : "Failed to load audit timetable data");
      } finally {
        setLoading(false);
      }
    };
    if (params.auditId && accessToken) fetchData();
  }, [params.auditId, accessToken, searchParams]);

  // Approve handler
  const handleApprove = async () => {
    if (!auditPlan?.id || !accessToken) return;
    setSubmitting(true);
    try {
      const result = await approveAuditPlan(auditPlan.id, accessToken);
      toast.success("Audit plan approved successfully.");
      setAuditPlan({ ...auditPlan, status: "APPROVED" });
      setReviewing(false);
      // Redirect to document view page if document info is returned
      if (result && result.document && result.document.id) {
        router.push(`/documents/${result.document.id}/view`);
      }
    } catch (e: any) {
      toast.error(e?.message || "Failed to approve audit plan");
    } finally {
      setSubmitting(false);
    }
  };

  // Decline handler
  const handleDecline = async () => {
    if (!auditPlan?.id || !accessToken) return;
    if (!declineReason.trim()) {
      toast.error("Please provide a reason for rejection.");
      return;
    }
    setSubmitting(true);
    try {
      await rejectAuditPlan(auditPlan.id, accessToken, declineReason);
      toast.success("Audit plan rejected.");
      setAuditPlan({ ...auditPlan, status: "REJECTED" });
      setDeclineModal(false);
      setReviewing(false);
      setDeclineReason("");
    } catch (e: any) {
      toast.error(e?.message || "Failed to reject audit plan");
    } finally {
      setSubmitting(false);
    }
  };

  return {
    loading,
    error,
    audit,
    program,
    tenant,
    auditPlan,
    notificationDate,
    team,
    auditDates,
    isReview,
    isMR,
    declineModal,
    setDeclineModal,
    declineReason,
    setDeclineReason,
    submitting,
    handleApprove,
    handleDecline,
    user,
    router,
    params,
  };
} 