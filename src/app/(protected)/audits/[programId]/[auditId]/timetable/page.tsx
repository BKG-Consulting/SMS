"use client";

import { Loader2 } from "lucide-react";
import useAuditTimetableData from "./useAuditTimetableData";
import MRReviewPanel from "./_components/MRReviewPanel";
import AuditHeader from "./_components/AuditHeader";
import AuditTeam from "./_components/AuditTeam";
import TimetableEditor from "./_components/TimetableEditor";
import PlanReferencePanel from "./_components/PlanReferencePanel";

export default function AuditTimetablePage() {
  const {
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
  } = useAuditTimetableData();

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
        <MRReviewPanel
          isReview={isReview}
          isMR={isMR}
          auditPlan={auditPlan}
          submitting={submitting}
          declineModal={declineModal}
          declineReason={declineReason}
          setDeclineModal={setDeclineModal}
          setDeclineReason={setDeclineReason}
          onApprove={handleApprove}
          onDecline={handleDecline}
        />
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