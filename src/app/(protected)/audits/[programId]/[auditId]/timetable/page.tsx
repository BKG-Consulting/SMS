"use client";

import { useEffect, useState } from "react";
import { useParams, useSearchParams, useRouter } from "next/navigation";
import { auditProgramService } from "@/api/auditProgramService";
import { getAuditPlansByAudit, fetchGeneralAuditNotificationDate } from "@/api/auditService";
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
  const isMR = user?.roles?.some((role: any) => role.name === "Principal");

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