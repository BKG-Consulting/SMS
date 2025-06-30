"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { createAuditPlan } from "@/api/auditService";
import { auditProgramService } from "@/api/auditProgramService";
import { Loader2, Calendar, Users, Target, User } from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { Button } from "@/components/ui/button";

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
    title: "",
    description: "",
    objectives: "",
    scope: "",
    criteria: "",
    methods: ""
  });

  useEffect(() => {
    const fetchAudit = async () => {
      try {
        setLoading(true);
        const auditId = Array.isArray(params.auditId) ? params.auditId[0] : (params.auditId ?? "") || "";
        const res = await auditProgramService.getAuditById(auditId);
        setAudit(res.audit);
        setForm(f => ({
          ...f,
          title: `Audit Plan for #${res.audit?.auditNo ?? ''}`,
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

  const handleChange = (e: any) => {
    const { name, value } = e.target;
    setForm(f => ({ ...f, [name]: value }));
  };

  const handleSubmit = async (e: any) => {
    e.preventDefault();
    setSaving(true);
    try {
      const auditId = Array.isArray(params.auditId) ? params.auditId[0] : (params.auditId ?? "") || "";
      await createAuditPlan(
        auditId,
        {
          ...form,
          objectives: (form.objectives || "").split("\n").map((s: string) => s.trim()).filter(Boolean),
          scope: (form.scope || "").split("\n").map((s: string) => s.trim()).filter(Boolean),
          criteria: (form.criteria || "").split("\n").map((s: string) => s.trim()).filter(Boolean),
          methods: (form.methods || "").split("\n").map((s: string) => s.trim()).filter(Boolean),
        },
        accessToken
      );
      toast.success("Audit plan created");
      const programId = Array.isArray(params.programId) ? params.programId[0] : (params.programId ?? "") || "";
      router.push(`/audits/${String(programId)}/${String(auditId)}/execution`);
    } catch (e: any) {
      toast.error(e && typeof e === 'object' && 'message' in e ? e.message : "Failed to create audit plan");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-200px)]">
        <Loader2 className="h-12 w-12 animate-spin text-gray-500" />
        <span className="ml-4 text-lg text-gray-600">Loading Audit Info...</span>
      </div>
    );
  }

  // Team leader and members
  const teamLeader = audit?.teamMembers?.find((tm: any) => tm.role === "TEAM_LEADER");
  const teamMembers = audit?.teamMembers?.filter((tm: any) => tm.role === "TEAM_MEMBER") || [];

  const auditDateFromStr = safeDateString(audit?.auditDateFrom ?? undefined);
  const auditDateToValue = typeof audit?.auditDateTo === 'string' && audit.auditDateTo ? audit.auditDateTo : undefined;
  const auditDateToStr = auditDateToValue ? `- ${safeDateString(auditDateToValue)}` : '';

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      {/* Header */}
      <div className="w-full py-8 px-6 mb-10">
        <div className="max-w-4xl mx-auto flex flex-col gap-6">
          <div className="flex items-center gap-4">
            <Target className="h-10 w-10 text-indigo-600" />
            <div>
              <h1 className="text-2xl md:text-3xl font-bold mb-1 text-gray-900">{program?.title ?? ""}</h1>
              <div className="flex flex-wrap gap-4 text-base font-medium text-gray-700">
                <span className="flex items-center gap-2">
                  <Badge className="bg-indigo-100 text-indigo-700 font-semibold px-3 py-1 rounded-full">
                    {audit?.type ? audit.type.replace(/_/g, " ") : ""}
                  </Badge>
                  <span className="ml-2">Audit No: <span className="font-bold">{audit?.auditNo ?? ""}</span></span>
                </span>
                {audit?.auditDateFrom && (
                  <span className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-indigo-500" />
                    {auditDateFromStr} {auditDateToStr}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Team Section */}
      <div className="max-w-4xl mx-auto mb-10 px-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-3 flex items-center gap-2">
          <Users className="h-5 w-5 text-indigo-600" /> Audit Team
        </h2>
        <div className="flex flex-wrap gap-6 bg-white rounded-xl shadow p-6 border border-gray-100">
          {/* Team Leader */}
          <div className="flex flex-col items-center min-w-[160px]">
            <div className="bg-indigo-100 rounded-full w-14 h-14 flex items-center justify-center text-2xl font-bold text-indigo-700 mb-2">
              {teamLeader ? getInitials(`${teamLeader.user?.firstName ?? ""} ${teamLeader.user?.lastName ?? ""}`) : <User className="h-8 w-8 text-indigo-400" />}
            </div>
            <div className="font-semibold text-indigo-800">{teamLeader?.user?.firstName ?? ""} {teamLeader?.user?.lastName ?? ""}</div>
            <div className="text-xs text-gray-500">{teamLeader?.user?.email ?? ""}</div>
            <Badge className="mt-2" variant="outline">Team Leader</Badge>
          </div>
          {/* Team Members */}
          <div className="flex-1 flex flex-wrap gap-6">
            {teamMembers.length > 0 ? teamMembers.map((tm: any) => (
              <div key={tm.user?.id} className="flex flex-col items-center min-w-[120px]">
                <div className="bg-gray-100 rounded-full w-12 h-12 flex items-center justify-center text-lg font-bold text-gray-600 mb-1">
                  {getInitials(`${tm.user?.firstName ?? ""} ${tm.user?.lastName ?? ""}`)}
                </div>
                <div className="font-medium text-gray-800 text-sm">{tm.user?.firstName ?? ""} {tm.user?.lastName ?? ""}</div>
                <div className="text-xs text-gray-500">{tm.user?.email ?? ""}</div>
                <Badge className="mt-1" variant="secondary">Team Member</Badge>
              </div>
            )) : (
              <div className="text-gray-400 italic flex items-center h-full">No team members assigned</div>
            )}
          </div>
        </div>
      </div>

      {/* Editable Plan Section */}
      <form onSubmit={handleSubmit} className="max-w-4xl mx-auto px-6">
        <div className="flex flex-col">
        
          <Input name="title" value={form.title ?? ""} onChange={handleChange} required className="mb-8" />

          <label className="block font-medium mb-2">Plan Description</label>
          <Textarea name="description" value={form.description ?? ""} onChange={handleChange} rows={2} className="mb-8" />

          <label className="block font-medium mb-2">Objectives <span className="text-xs text-gray-400">(one per line)</span></label>
          <Textarea name="objectives" value={form.objectives ?? ""} onChange={handleChange} rows={4} className="mb-8" placeholder="Objective 1\nObjective 2" />

          <label className="block font-medium mb-2">Scope <span className="text-xs text-gray-400">(one per line)</span></label>
          <Textarea name="scope" value={form.scope ?? ""} onChange={handleChange} rows={4} className="mb-8" placeholder="Area 1\nArea 2" />

          <label className="block font-medium mb-2">Criteria <span className="text-xs text-gray-400">(one per line)</span></label>
          <Textarea name="criteria" value={form.criteria ?? ""} onChange={handleChange} rows={4} className="mb-8" placeholder="Criteria 1\nCriteria 2" />

          <label className="block font-medium mb-2">Methods <span className="text-xs text-gray-400">(one per line)</span></label>
          <Textarea name="methods" value={form.methods ?? ""} onChange={handleChange} rows={4} className="mb-8" placeholder="Method 1\nMethod 2" />
        </div>
        {/* Sticky Footer Actions */}
        <div className="fixed bottom-0 left-0 w-full bg-white border-t border-gray-200 py-4 px-6 flex justify-end gap-4 z-50 shadow-lg max-w-4xl mx-auto" style={{right: 0, margin: '0 auto'}}>
          <Button type="button" variant="outline" onClick={() => router.back()} disabled={saving}>Cancel</Button>
          <Button type="submit" disabled={saving} className="bg-indigo-600 hover:bg-indigo-700 text-white">
            {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
            Save Audit Plan
          </Button>
        </div>
      </form>
    </div>
  );
} 