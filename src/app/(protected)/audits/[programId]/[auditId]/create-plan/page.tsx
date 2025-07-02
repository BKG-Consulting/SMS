"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { toast } from "sonner";
import { createAuditPlan, fetchGeneralAuditNotificationDate } from "@/api/auditService";
import { auditProgramService } from "@/api/auditProgramService";
import { Loader2, Calendar, Users, Target, User, Info } from "lucide-react";
import { useAuthStore } from "@/store/authStore";

function getInitials(name: any) {
  if (!name) return "?";
  const parts = name.split(" ");
  if (parts.length === 1) return parts[0][0];
  return parts[0][0] + parts[1][0];
}

function safeDateString(date: any) {
  return typeof date === 'string' && date ? new Date(date).toLocaleDateString() : '';
}

export default function CreateAuditPlanPage() {
  const router = useRouter();
  const params = useParams();
  const { accessToken } = useAuthStore();
  const [audit, setAudit] = useState<any>(null);
  const [program, setProgram] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    description: "",
    objectives: "",
    scope: "",
    criteria: "",
    methods: ""
  });
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [notificationDate, setNotificationDate] = useState<string | null>(null);
  const [notificationDateLoading, setNotificationDateLoading] = useState(false);

  useEffect(() => {
    const fetchAudit = async () => {
      try {
        setLoading(true);
        const auditId = Array.isArray(params.auditId) ? params.auditId[0] : (params.auditId ?? "") || "";
        const res = await auditProgramService.getAuditById(auditId);
        setAudit(res.audit);
        setForm(f => ({
          ...f,
          description: "",
          objectives: (res.audit?.objectives || []).join("\n"),
          scope: (res.audit?.scope || []).join("\n"),
          criteria: (res.audit?.criteria || []).join("\n"),
          methods: (res.audit?.methods || []).join("\n"),
        }));
        if (res.audit?.auditProgramId) {
          const programRes = await auditProgramService.getAuditProgramById(res.audit.auditProgramId);
          setProgram(programRes.auditProgram);
        }
      } catch (e: any) {
        toast.error(e && typeof e === 'object' && 'message' in e ? e.message : "Failed to load audit info");
      } finally {
        setLoading(false);
      }
    };
    if (params.auditId) fetchAudit();
  }, [params.auditId]);

  useEffect(() => {
    if (program && program.title) {
      setForm(f => ({ ...f, description: program.title ?? "" }));
    }
  }, [program]);

  useEffect(() => {
    async function getNotificationDate() {
      if (!audit || !accessToken) return;
      setNotificationDateLoading(true);
      try {
        const res = await fetchGeneralAuditNotificationDate(audit.id, accessToken);
        setNotificationDate(res.date ? new Date(res.date).toLocaleDateString() : null);
      } catch (e) {
        setNotificationDate(null);
      } finally {
        setNotificationDateLoading(false);
      }
    }
    if (audit && audit.id && accessToken) getNotificationDate();
  }, [audit, accessToken]);

  const handleChange = (e: any) => {
    const { name, value } = e.target;
    setForm(f => ({ ...f, [name]: value }));
    // Clear error for the field when user starts typing
    if (errors[name]) {
      setErrors(e => ({ ...e, [name]: "" }));
    }
  };

  const validateForm = () => {
    const newErrors: { [key: string]: string } = {};
    if (!form.description.trim()) newErrors.description = "Description is required";
    if (!form.objectives.trim()) newErrors.objectives = "At least one objective is required";
    if (!form.scope.trim()) newErrors.scope = "At least one scope item is required";
    if (!form.criteria.trim()) newErrors.criteria = "At least one criterion is required";
    if (!form.methods.trim()) newErrors.methods = "At least one method is required";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: any) => {
    e.preventDefault();
    if (!validateForm()) {
      toast.error("Please fill in all required fields");
      return;
    }
    setSaving(true);
    try {
      const auditId = Array.isArray(params.auditId) ? params.auditId[0] : (params.auditId ?? "") || "";
      await createAuditPlan(
        auditId,
        {
          title: "",
          description: form.description,
          objectives: (form.objectives || "").split("\n").map((s: string) => s.trim()).filter(Boolean),
          scope: (form.scope || "").split("\n").map((s: string) => s.trim()).filter(Boolean),
          criteria: (form.criteria || "").split("\n").map((s: string) => s.trim()).filter(Boolean),
          methods: (form.methods || "").split("\n").map((s: string) => s.trim()).filter(Boolean),
        },
        accessToken ?? ""
      );
      toast.success("Audit plan created successfully");
      router.push('/auditors');
    } catch (e: any) {
      toast.error(e && typeof e === 'object' && 'message' in e ? e.message : "Failed to create audit plan");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-200px)] bg-gray-50">
        <Loader2 className="h-12 w-12 animate-spin text-indigo-600" />
        <span className="ml-4 text-lg font-medium text-gray-600">Loading Audit Information...</span>
      </div>
    );
  }

  const teamLeader = audit?.teamMembers?.find((tm: any) => tm.role === "TEAM_LEADER");
  const teamMembers = audit?.teamMembers?.filter((tm: any) => tm.role === "TEAM_MEMBER") || [];
  const auditDateFromStr = safeDateString(audit?.auditDateFrom ?? undefined);
  const auditDateToValue = typeof audit?.auditDateTo === 'string' && audit.auditDateTo ? audit.auditDateTo : undefined;
  const auditDateToStr = auditDateToValue ? `- ${safeDateString(auditDateToValue)}` : '';

  // Compute audit plan title for header
  const auditTypeStr = audit?.type ? audit.type.replace(/_/g, " ").replace(/\b\w/g, (c: string) => c.toUpperCase()) : "Audit";
  const programTitle = program?.title || "";
  const auditPlanTitle = `Audit Plan for the ${auditTypeStr} - ${programTitle}`;

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      {/* Header Section */}
      <div className="max-w-4xl mx-auto mb-12">
        <div className="bg-white rounded-2xl shadow-sm p-8 border border-gray-100">
          <div className="flex items-center gap-4">
            <Target className="h-12 w-12 text-indigo-600" />
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{auditPlanTitle}</h1>
              <div className="mt-2 flex flex-wrap gap-4 text-sm font-medium text-gray-600">
                <span className="flex items-center gap-2">
                  <Badge className="bg-indigo-100 text-indigo-700 font-semibold px-3 py-1 rounded-full">
                    {audit?.type ? audit.type.replace(/_/g, " ") : "N/A"}
                  </Badge>
                  <span>Audit No: <span className="font-bold">{audit?.auditNo ?? "N/A"}</span></span>
                </span>
                {audit?.auditDateFrom && (
                  <span className="flex items-center gap-2">
                    <Calendar className="h-5 w-5 text-indigo-500" />
                    {auditDateFromStr} {auditDateToStr}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Team Section */}
      <div className="max-w-4xl mx-auto mb-12">
        <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <Users className="h-6 w-6 text-indigo-600" /> Audit Team
        </h2>
        <div className="bg-white rounded-2xl shadow-sm p-6 border border-gray-100">
          <div className="flex flex-wrap gap-6">
            <div className="flex flex-col items-center min-w-[160px]">
              <div className="bg-indigo-100 rounded-full w-14 h-14 flex items-center justify-center text-2xl font-bold text-indigo-700 mb-2">
                {teamLeader ? getInitials(`${teamLeader.user?.firstName ?? ""} ${teamLeader.user?.lastName ?? ""}`) : <User className="h-8 w-8 text-indigo-400" />}
              </div>
              <div className="font-semibold text-indigo-800">{teamLeader?.user?.firstName ?? ""} {teamLeader?.user?.lastName ?? ""}</div>
              <div className="text-xs text-gray-500">{teamLeader?.user?.email ?? "N/A"}</div>
              <Badge className="mt-2 bg-indigo-50 text-indigo-700">Team Leader</Badge>
            </div>
            <div className="flex-1 flex flex-wrap gap-6">
              {teamMembers.length > 0 ? teamMembers.map((tm: any) => (
                <div key={tm.user?.id} className="flex flex-col items-center min-w-[120px]">
                  <div className="bg-gray-100 rounded-full w-12 h-12 flex items-center justify-center text-lg font-bold text-gray-600 mb-2">
                    {getInitials(`${tm.user?.firstName ?? ""} ${tm.user?.lastName ?? ""}`)}
                  </div>
                  <div className="font-medium text-gray-800 text-sm">{tm.user?.firstName ?? ""} {tm.user?.lastName ?? ""}</div>
                  <div className="text-xs text-gray-500">{tm.user?.email ?? "N/A"}</div>
                  <Badge className="mt-2 bg-gray-50 text-gray-600">Team Member</Badge>
                </div>
              )) : (
                <div className="text-gray-400 italic flex items-center h-full">No team members assigned</div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Form Section */}
      <form onSubmit={handleSubmit} className="max-w-4xl mx-auto">
        <div className="bg-white rounded-2xl shadow-sm p-8 border border-gray-100 mb-24">
          <h2 className="text-xl font-semibold text-gray-800 mb-6">Create Audit Plan</h2>
          <div className="space-y-6">
            {/* Notification Date (read-only) */}
            <div>
              <label className="block font-medium text-gray-700 mb-2">
                Notification Date
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info className="h-4 w-4 inline-block ml-2 text-gray-400 cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent>
                      This is the date when the audit notification was sent.
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </label>
              <Input
                name="notificationDate"
                value={notificationDateLoading ? "Loading..." : (notificationDate ?? "Not available")}
                readOnly
                className="w-full bg-gray-100 cursor-not-allowed"
              />
            </div>

            {/* Audit Dates (read-only) */}
            <div>
              <label className="block font-medium text-gray-700 mb-2">
                Audit Dates
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info className="h-4 w-4 inline-block ml-2 text-gray-400 cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent>
                      The scheduled dates for this audit (from - to).
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </label>
              <Input
                name="auditDates"
                value={
                  audit?.auditDateFrom
                    ? `${safeDateString(audit.auditDateFrom)}${audit?.auditDateTo ? ` - ${safeDateString(audit.auditDateTo)}` : ''}`
                    : 'Not available'
                }
                readOnly
                className="w-full bg-gray-100 cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block font-medium text-gray-700 mb-2">
                Objectives <span className="text-red-500">*</span>
                <span className="text-xs text-gray-400 ml-2">(one per line)</span>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info className="h-4 w-4 inline-block ml-2 text-gray-400 cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent>
                      List the objectives of the audit, one per line. Example: "Ensure compliance with standards."
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </label>
              <Textarea
                name="objectives"
                value={form.objectives ?? ""}
                onChange={handleChange}
                rows={4}
                className={`w-full ${errors.objectives ? 'border-red-500' : ''}`}
                placeholder="Objective 1\nObjective 2"
                maxLength={1000}
                aria-invalid={!!errors.objectives}
                aria-describedby={errors.objectives ? "objectives-error" : undefined}
              />
              <p className="text-sm text-gray-400 mt-1">{form.objectives.length}/1000 characters</p>
              {errors.objectives && <p id="objectives-error" className="text-red-500 text-sm mt-1">{errors.objectives}</p>}
            </div>

            <div>
              <label className="block font-medium text-gray-700 mb-2">
                Scope <span className="text-red-500">*</span>
                <span className="text-xs text-gray-400 ml-2">(one per line)</span>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info className="h-4 w-4 inline-block ml-2 text-gray-400 cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent>
                      Define the scope of the audit, one item per line. Example: "Financial records review."
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </label>
              <Textarea
                name="scope"
                value={form.scope ?? ""}
                onChange={handleChange}
                rows={4}
                className={`w-full ${errors.scope ? 'border-red-500' : ''}`}
                placeholder="Scope item 1\nScope item 2"
                maxLength={1000}
                aria-invalid={!!errors.scope}
                aria-describedby={errors.scope ? "scope-error" : undefined}
              />
              <p className="text-sm text-gray-400 mt-1">{form.scope.length}/1000 characters</p>
              {errors.scope && <p id="scope-error" className="text-red-500 text-sm mt-1">{errors.scope}</p>}
            </div>

            <div>
              <label className="block font-medium text-gray-700 mb-2">
                Criteria <span className="text-red-500">*</span>
                <span className="text-xs text-gray-400 ml-2">(one per line)</span>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info className="h-4 w-4 inline-block ml-2 text-gray-400 cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent>
                      Specify the criteria for the audit, one per line. Example: "ISO 9001 standards."
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </label>
              <Textarea
                name="criteria"
                value={form.criteria ?? ""}
                onChange={handleChange}
                rows={4}
                className={`w-full ${errors.criteria ? 'border-red-500' : ''}`}
                placeholder="Criteria 1\nCriteria 2"
                maxLength={1000}
                aria-invalid={!!errors.criteria}
                aria-describedby={errors.criteria ? "criteria-error" : undefined}
              />
              <p className="text-sm text-gray-400 mt-1">{form.criteria.length}/1000 characters</p>
              {errors.criteria && <p id="criteria-error" className="text-red-500 text-sm mt-1">{errors.criteria}</p>}
            </div>

            <div>
              <label className="block font-medium text-gray-700 mb-2">
                Methods <span className="text-red-500">*</span>
                <span className="text-xs text-gray-400 ml-2">(one per line)</span>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info className="h-4 w-4 inline-block ml-2 text-gray-400 cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent>
                      List the methods to be used in the audit, one per line. Example: "Document review."
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </label>
              <Textarea
                name="methods"
                value={form.methods ?? ""}
                onChange={handleChange}
                rows={4}
                className={`w-full ${errors.methods ? 'border-red-500' : ''}`}
                placeholder="Method 1\nMethod 2"
                maxLength={1000}
                aria-invalid={!!errors.methods}
                aria-describedby={errors.methods ? "methods-error" : undefined}
              />
              <p className="text-sm text-gray-400 mt-1">{form.methods.length}/1000 characters</p>
              {errors.methods && <p id="methods-error" className="text-red-500 text-sm mt-1">{errors.methods}</p>}
            </div>
          </div>
        </div>

        {/* Sticky Footer */}
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 py-4 px-4 sm:px-6 lg:px-8 z-50 shadow-lg">
          <div className="max-w-4xl mx-auto flex justify-end gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
              disabled={saving}
              className="px-6 py-2"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={saving}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2"
            >
              {saving ? <Loader2 className="h-5 w-5 animate-spin mr-2" /> : null}
              Save Audit Plan
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}