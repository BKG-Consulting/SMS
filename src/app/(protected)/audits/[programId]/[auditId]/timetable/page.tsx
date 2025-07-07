"use client";

import { useEffect, useState } from "react";
import { useParams, useSearchParams, useRouter } from "next/navigation";
import { auditProgramService } from "@/api/auditProgramService";
import { getAuditPlansByAudit, fetchGeneralAuditNotificationDate, approveAuditPlan, rejectAuditPlan } from "@/api/auditService";
import { useAuthStore } from "@/store/authStore";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import AuditHeader from "./_components/AuditHeader";
import AuditTeam from "./_components/AuditTeam";
import TimetableEditor from "./_components/TimetableEditor";
import PlanReferencePanel from "./_components/PlanReferencePanel";

export default function AuditTimetablePage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { accessToken, user } = useAuthStore();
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
  const isMR = user?.roles?.some((role: any) => role.name === "MR");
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
        setTeam(auditRes.audit?.teamMembers || []);
        setAuditDates({
          from: auditRes.audit?.auditDateFrom || undefined,
          to: auditRes.audit?.auditDateTo || undefined,
        });
        // 3. Fetch program and tenant
        if (auditRes.audit?.auditProgramId) {
          const programRes = await auditProgramService.getAuditProgramById(auditRes.audit.auditProgramId);
          setProgram(programRes.auditProgram);
          setTenant(programRes.auditProgram.tenant);
        }
        // 4. Fetch notification date
        const notifRes = await fetchGeneralAuditNotificationDate(auditId, accessToken || "");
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
      await approveAuditPlan(auditPlan.id, accessToken);
      toast.success("Audit plan approved successfully.");
      setAuditPlan({ ...auditPlan, status: "APPROVED" });
      setReviewing(false);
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

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-200px)] bg-gray-50">
        <Loader2 className="h-12 w-12 animate-spin text-indigo-600" />
        <span className="ml-4 text-lg font-medium text-gray-600">Loading Audit Timetable Information...</span>
      </div>
    );
  }
  if (error) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-200px)] bg-gray-50">
        <span className="text-lg font-medium text-red-500">{error}</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        {/* MR Review Panel */}
        {isReview && isMR && auditPlan?.status === "SUBMITTED" && (
          <div className="bg-white border border-blue-200 rounded-lg p-6 mb-8 shadow flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="text-lg font-semibold text-blue-700 mb-1">Audit Plan Review Required</div>
              <div className="text-gray-700 text-sm mb-2">Please review the audit plan and timetable below. Approve if everything is in order, or decline with a reason.</div>
            </div>
            <div className="flex gap-2">
              <button
                className="bg-green-600 hover:bg-green-700 text-white font-semibold px-4 py-2 rounded disabled:opacity-60"
                onClick={handleApprove}
                disabled={submitting}
              >
                {submitting ? "Approving..." : "Approve"}
              </button>
              <button
                className="bg-red-600 hover:bg-red-700 text-white font-semibold px-4 py-2 rounded disabled:opacity-60"
                onClick={() => setDeclineModal(true)}
                disabled={submitting}
              >
                Decline
              </button>
            </div>
          </div>
        )}
        {/* Decline Reason Modal (simple version) */}
        {declineModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-30">
            <div className="bg-white rounded-lg shadow-lg p-6 w-full max-w-md">
              <div className="font-semibold text-lg mb-2">Decline Audit Plan</div>
              <div className="mb-2 text-gray-700">Please provide a reason for declining this audit plan:</div>
              <textarea
                className="w-full border rounded p-2 mb-4"
                rows={3}
                value={declineReason}
                onChange={e => setDeclineReason(e.target.value)}
                disabled={submitting}
              />
              <div className="flex gap-2 justify-end">
                <button
                  className="px-4 py-2 rounded bg-gray-200 hover:bg-gray-300"
                  onClick={() => { setDeclineModal(false); setDeclineReason(""); }}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  className="px-4 py-2 rounded bg-red-600 text-white hover:bg-red-700 disabled:opacity-60"
                  onClick={handleDecline}
                  disabled={submitting}
                >
                  {submitting ? "Submitting..." : "Submit"}
                </button>
              </div>
            </div>
          </div>
        )}
        <AuditHeader tenant={tenant} program={program} auditPlan={auditPlan} notificationDate={notificationDate} audit={audit} />
        <AuditTeam team={team} />
        <PlanReferencePanel
          objectives={
            auditPlan?.objectives && auditPlan.objectives.length > 0
              ? auditPlan.objectives
              : audit?.objectives ?? []
          }
          scope={
            auditPlan?.scope && auditPlan.scope.length > 0
              ? auditPlan.scope
              : audit?.scope ?? []
          }
          criteria={
            auditPlan?.criteria && auditPlan.criteria.length > 0
              ? auditPlan.criteria
              : audit?.criteria ?? []
          }
          methods={
            auditPlan?.methods && auditPlan.methods.length > 0
              ? auditPlan.methods
              : audit?.methods ?? []
          }
        />
        <TimetableEditor
          team={team}
          auditPlan={auditPlan}
          planId={auditPlan?.id}
          auditDates={auditDates}
          notificationDate={notificationDate}
          isReview={isReview}
          isMR={isMR}
          userId={user?.userId}
          router={router}
        />
      </div>
    </div>
  );
} 