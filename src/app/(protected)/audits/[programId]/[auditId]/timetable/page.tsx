"use client";

import { useState } from "react";
import { Loader2, ChevronDown, ChevronUp, FileText, Users, Building2, Calendar, Target, Search, Settings, Wrench, Eye, Bell, ArrowLeft, CheckCircle, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import useAuditTimetableData from "./useAuditTimetableData";
import MRReviewPanel from "./_components/MRReviewPanel";
import IntegratedTimetable from "./_components/IntegratedTimetable";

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
    params,
  } = useAuditTimetableData();

  const [showReferences, setShowReferences] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen bg-white">
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-gray-500">Loading audit timetable...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-white">
        <div className="text-center py-12">
          <h2 className="text-xl font-semibold text-red-600 mb-2">Error Loading Data</h2>
          <p className="text-gray-500">{error}</p>
        </div>
      </div>
    );
  }

  // Helper function to get organization name
  const getOrganizationName = () => {
    if (tenant?.name) return tenant.name;
    if (tenant?.organizationName) return tenant.organizationName;
    if (user?.tenantName) return user.tenantName;
    if (user?.tenantName) return user.tenantName;
    if (program?.organization?.name) return program.organization.name;
    if (program?.tenant?.name) return program.tenant.name;
    return "Not available";
  };

  // Helper function for date formatting
  const formatDate = (date: any) => {
    return typeof date === 'string' && date ? new Date(date).toLocaleDateString() : '';
  };

  const auditTypeStr = (audit?.type || '').replace(/_/g, " ").replace(/\b\w/g, (c: string) => c.toUpperCase()) || "Audit";
  const programTitle = program?.title || "";
  const auditPlanTitle = auditPlan?.title || `Audit Plan for the ${auditTypeStr} - ${programTitle}`;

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
          
        {/* MR Review Panel */}
        <MRReviewPanel
          isReview={isReview || false}
          isMR={isMR || false}
          auditPlan={auditPlan}
          submitting={submitting}
          declineModal={declineModal}
          declineReason={declineReason}
          setDeclineModal={setDeclineModal}
          setDeclineReason={setDeclineReason}
          onApprove={handleApprove}
          onDecline={handleDecline}
        />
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
        {auditPlan?.objectives && auditPlan.objectives.length > 0 && (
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
        {auditPlan?.scope && auditPlan.scope.length > 0 && (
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
        {auditPlan?.criteria && auditPlan.criteria.length > 0 && (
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
        {auditPlan?.methods && auditPlan.methods.length > 0 && (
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

        {/* Timetable Section */}
        <div className="mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-3">Timetable</h3>
          <IntegratedTimetable
          team={team}
          auditPlan={auditPlan}
          planId={auditPlan?.id}
          auditDates={auditDates}
          notificationDate={notificationDate}
          isReview={isReview}
          isMR={isMR}
          userId={user?.id}
          router={router}
          params={{
            programId: Array.isArray(params.programId) ? params.programId[0] : params.programId || '',
            auditId: Array.isArray(params.auditId) ? params.auditId[0] : params.auditId || '',
          }}
        />
        </div>

        {/* Notes */}
        {auditPlan?.notes && (
          <div className="mb-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Notes</h3>
            <div className="border-l-4 border-gray-600 pl-4">
              <p className="text-sm text-gray-700 whitespace-pre-wrap">{auditPlan.notes}</p>
            </div>
          </div>
        )}

        {/* Requirements */}
        {auditPlan?.requirements && (
          <div className="mb-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Requirements</h3>
            <div className="border-l-4 border-gray-600 pl-4">
              <p className="text-sm text-gray-700 whitespace-pre-wrap">{auditPlan.requirements}</p>
            </div>
          </div>
        )}

        {/* Review & Submit Button */}
        {auditPlan && auditPlan?.status === 'DRAFT' && (
          <div className="mb-8 text-center">
            <Button
              onClick={() => router.push(`/audits/${params.programId}/${params.auditId}/timetable/audit-plan-print?planId=${auditPlan.id}`)}
              className="bg-green-600 hover:bg-green-700 text-white px-8 py-3 font-semibold"
            >
              <Eye className="mr-2 h-4 w-4" />
              Review & Submit Plan
            </Button>
          </div>
        )}

        {/* Footer */}
        <div className="mt-12 pt-6 border-t border-gray-200">
          <div className="text-center text-sm text-gray-500">
            <p>Generated on {new Date().toLocaleDateString()}</p>
            <p>Audit Plan Status: {auditPlan?.status || 'Draft'}</p>
          </div>
        </div>
      </div>
    </div>
  );
} 