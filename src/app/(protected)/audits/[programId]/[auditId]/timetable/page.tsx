"use client";

import { useState } from "react";
import { Loader2, ChevronDown, ChevronUp, FileText, Users, Building2, Calendar, Target, Search, Settings, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import useAuditTimetableData from "./useAuditTimetableData";
import MRReviewPanel from "./_components/MRReviewPanel";
import TimetableEditor from "./_components/TimetableEditor";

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

  const [showReferences, setShowReferences] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <Card className="w-full">
            <CardContent className="flex flex-col items-center justify-center py-16">
              <div className="relative">
                <div className="w-16 h-16 border-4 border-slate-200 border-t-blue-600 rounded-full animate-spin"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <Calendar className="h-8 w-8 text-blue-600" />
                </div>
              </div>
              <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mt-6 mb-2">Loading Audit Timetable</h2>
              <p className="text-slate-600 dark:text-slate-400 text-center max-w-md">
                Please wait while we load the audit timetable information...
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <Card className="w-full">
            <CardContent className="flex flex-col items-center justify-center py-16">
              <div className="w-16 h-16 bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center mb-6">
                <FileText className="h-8 w-8 text-red-600 dark:text-red-400" />
              </div>
              <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mb-2">Error Loading Data</h2>
              <p className="text-slate-600 dark:text-slate-400 mb-6 text-center max-w-md">{error}</p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Helper function to get organization name
  const getOrganizationName = () => {
    if (tenant?.name) return tenant.name;
    if (tenant?.organizationName) return tenant.organizationName;
    if (user?.tenantName) return user.tenantName;
    if (user?.tenant?.name) return user.tenant.name;
    if (user?.tenant?.organizationName) return user.tenant.organizationName;
    if (user?.organization?.name) return user.organization.name;
    if (user?.company?.name) return user.company.name;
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
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* MR Review Panel */}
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

        {/* Compact Header */}
        <Card className="border border-slate-200/60 shadow-sm bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm mb-6">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                  Audit Timetable
                </CardTitle>
                <p className="text-slate-600 dark:text-slate-400 mt-1">
                  {auditPlanTitle}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-xs">
                  {auditTypeStr}
                </Badge>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowReferences(!showReferences)}
                  className="flex items-center gap-2 border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {showReferences ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  {showReferences ? 'Hide' : 'Show'} References
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <Building2 className="h-3 w-3" />
                  Organization
                </div>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  {getOrganizationName()}
                </p>
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <FileText className="h-3 w-3" />
                  Program
                </div>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  {programTitle}
                </p>
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <Calendar className="h-3 w-3" />
                  Audit Dates
                </div>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  {audit?.auditDateFrom ? `${formatDate(audit.auditDateFrom)}${audit?.auditDateTo ? ` - ${formatDate(audit.auditDateTo)}` : ''}` : 'Not set'}
                </p>
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <Users className="h-3 w-3" />
                  Team Size
                </div>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  {team?.length || 0} members
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Collapsible Reference Sections */}
        <Collapsible open={showReferences} onOpenChange={setShowReferences}>
          <CollapsibleContent className="space-y-4 mb-6">
            {/* Audit Plan Reference */}
            <Card className="border border-slate-200/60 shadow-sm bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <FileText className="h-5 w-5 text-blue-600" />
                  Audit Plan Reference
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Objectives */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                      <Target className="h-4 w-4 text-blue-600" />
                      Objectives
                    </div>
                    <div className="pl-6">
                      {auditPlan?.objectives && auditPlan.objectives.length > 0 ? (
                        <ul className="list-disc list-inside text-sm text-slate-600 dark:text-slate-400 space-y-1">
                          {auditPlan.objectives.map((objective: string, index: number) => (
                            <li key={index}>{objective}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-sm text-slate-400 italic">No objectives defined</p>
                      )}
                    </div>
                  </div>

                  {/* Scope */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                      <Search className="h-4 w-4 text-blue-600" />
                      Scope
                    </div>
                    <div className="pl-6">
                      {auditPlan?.scope && auditPlan.scope.length > 0 ? (
                        <ul className="list-disc list-inside text-sm text-slate-600 dark:text-slate-400 space-y-1">
                          {auditPlan.scope.map((item: string, index: number) => (
                            <li key={index}>{item}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-sm text-slate-400 italic">No scope defined</p>
                      )}
                    </div>
                  </div>

                  {/* Criteria */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                      <Settings className="h-4 w-4 text-blue-600" />
                      Criteria
                    </div>
                    <div className="pl-6">
                      {auditPlan?.criteria && auditPlan.criteria.length > 0 ? (
                        <ul className="list-disc list-inside text-sm text-slate-600 dark:text-slate-400 space-y-1">
                          {auditPlan.criteria.map((item: string, index: number) => (
                            <li key={index}>{item}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-sm text-slate-400 italic">No criteria defined</p>
                      )}
                    </div>
                  </div>

                  {/* Methods */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                      <Wrench className="h-4 w-4 text-blue-600" />
                      Methods
                    </div>
                    <div className="pl-6">
                      {auditPlan?.methods && auditPlan.methods.length > 0 ? (
                        <ul className="list-disc list-inside text-sm text-slate-600 dark:text-slate-400 space-y-1">
                          {auditPlan.methods.map((item: string, index: number) => (
                            <li key={index}>{item}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-sm text-slate-400 italic">No methods defined</p>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Audit Team */}
            <Card className="border border-slate-200/60 shadow-sm bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <Users className="h-5 w-5 text-blue-600" />
                  Audit Team
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {team?.map((member: any, index: number) => (
                    <div key={index} className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
                      <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
                        <span className="text-white text-sm font-medium">
                          {member.user?.firstName?.[0]}{member.user?.lastName?.[0]}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {member.user?.firstName} {member.user?.lastName}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {member.role?.replace(/_/g, ' ')}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </CollapsibleContent>
        </Collapsible>

        {/* Main Timetable Editor */}
        <Card className="border border-slate-200/60 shadow-sm bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
          <CardHeader className="pb-4">
            <CardTitle className="text-xl font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Calendar className="h-5 w-5 text-blue-600" />
              Timetable
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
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
          </CardContent>
        </Card>
      </div>
    </div>
  );
} 