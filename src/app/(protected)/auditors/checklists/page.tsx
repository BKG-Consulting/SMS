'use client';
import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Users, ClipboardList, Target, Search, CheckCircle, Wrench } from "lucide-react";
import { useAuditStore } from "@/store/auditStore";
import { useAuthStore } from "@/store/authStore";
import { getAuditorDashboardData } from "@/app/(protected)/auditors/fetch";
import { createChecklistWithAssigneesAndItems, getChecklistById, updateChecklistWithAssigneesAndItems } from "@/api/auditService";
import { toast } from "sonner";
import { useRouter, useSearchParams } from "next/navigation";

export default function AuditorChecklistsPage() {
  const overviewData = useAuditStore((s) => s.overviewData);
  const setOverviewData = useAuditStore((s) => s.setOverviewData);
  const { accessToken } = useAuthStore();
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const auditAssignments = overviewData?.auditAssignments || [];

  // Checklist creation state
  const [selectedScopes, setSelectedScopes] = useState<string[]>([]);
  const [selectedMembers, setSelectedMembers] = useState<string[]>(user ? [user.id] : []); // always include self
  const [checklistRows, setChecklistRows] = useState<Array<{ sn: number; question: string; clause: string; id?: string }>>([]);
  const [newRow, setNewRow] = useState<{ question: string; clause: string }>({ question: "", clause: "" });

  const addChecklist = useAuditStore((s) => s.addChecklist);
  const router = useRouter();

  const searchParams = useSearchParams();
  const checklistId = searchParams.get("checklistId");
  const [viewChecklist, setViewChecklist] = useState<any>(null);
  const [viewLoading, setViewLoading] = useState(false);
  const [mode, setMode] = useState<'table' | 'form'>('table');
  const [editChecklist, setEditChecklist] = useState<any>(null);

  useEffect(() => {
    if (!overviewData && accessToken) {
      setLoading(true);
      getAuditorDashboardData(accessToken)
        .then((data) => {
          setOverviewData(data);
        })
        .finally(() => setLoading(false));
    }
  }, [overviewData, accessToken, setOverviewData]);

  useEffect(() => {
    if (checklistId && accessToken) {
      setViewLoading(true);
      getChecklistById(checklistId, accessToken)
        .then((res) => {
          setEditChecklist(res?.checklist || null);
          setMode('table');
        })
        .finally(() => setViewLoading(false));
    }
  }, [checklistId, accessToken]);

  // Use the first assigned audit for context (single audit context for now)
  const audit = auditAssignments[0]?.audit || {};
  const program = audit.auditProgram || {};
  const teamMembers = audit.teamMembers || [];
  const scopes = audit.scope || [];
  const auditType = audit.type ? audit.type.replace(/_/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase()) : '';

  // Derive planId from auditPlans
  const auditPlans = overviewData?.auditPlans || [];
  const currentAuditId = auditAssignments[0]?.audit?.id;
  const currentPlan = auditPlans.find((plan: any) => plan.auditId === currentAuditId);
  const planId = currentPlan?.id;
  console.log('Checklist page planId:', planId);

  // Helper: get member object by ID
  const getMember = (id: string) => teamMembers.find((m: any) => m.userId === id);

  // Checklist save state
  const [saving, setSaving] = useState(false);

  // Save Checklist handler
  const handleSaveChecklist = async () => {
    if (!planId && !editChecklist) {
      toast.error("No audit plan found for this audit. Cannot create checklist.");
      return;
    }
    if (selectedScopes.length === 0) {
      toast.error("Please select at least one department/scope.");
      return;
    }
    if (selectedMembers.length === 0) {
      toast.error("Please select at least one team member.");
      return;
    }
    if (checklistRows.length === 0) {
      toast.error("Please add at least one checklist item.");
      return;
    }
    setSaving(true);
    try {
      let response;
      if (editChecklist) {
        // Update existing checklist
        response = await updateChecklistWithAssigneesAndItems(
          editChecklist.id,
          {
            title: `Checklist for ${selectedScopes.join(", ")}`,
            description: `Checklist for departments: ${selectedScopes.join(", ")}`,
            type: "GENERAL",
            department: selectedScopes.join(", "),
            assigneeIds: selectedMembers,
            items: checklistRows.map((row, idx) => ({
              id: row.id, // include id if present for update
              title: row.question,
              clauseNumber: row.clause,
              order: idx + 1,
            })),
          },
          accessToken!
        );
      } else {
        // Create new checklist
        response = await createChecklistWithAssigneesAndItems(
          planId!,
          {
            title: `Checklist for ${selectedScopes.join(", ")}`,
            description: `Checklist for departments: ${selectedScopes.join(", ")}`,
            type: "GENERAL",
            department: selectedScopes.join(", "),
            assigneeIds: selectedMembers,
            items: checklistRows.map((row, idx) => ({
              title: row.question,
              clauseNumber: row.clause,
              order: idx + 1,
            })),
          },
          accessToken!
        );
      }
      if (response && response.checklist) {
        // Patch the checklist with auditPlan, audit, and auditProgram references for dashboard routing
        const patchedChecklist = {
          ...response.checklist,
          auditPlan: {
            ...currentPlan,
            audit: audit,
            auditProgram: program,
          },
        };
        addChecklist(patchedChecklist);
      }
      toast.success(editChecklist ? "Checklist updated successfully!" : "Checklist created successfully!");
      router.push("/auditors");
      // Reset form
      setSelectedScopes([]);
      setSelectedMembers(user ? [user.id] : []);
      setChecklistRows([]);
      setNewRow({ question: "", clause: "" });
    } catch (e: any) {
      toast.error(e?.message || (editChecklist ? "Failed to update checklist" : "Failed to create checklist"));
    } finally {
      setSaving(false);
    }
  };

  // Handlers
  const handleScopeToggle = (scope: string) => {
    setSelectedScopes((prev) =>
      prev.includes(scope) ? prev.filter((s) => s !== scope) : [...prev, scope]
    );
  };
  const handleMemberToggle = (id: string) => {
    if (id === user?.id) return; // cannot remove self
    setSelectedMembers((prev) =>
      prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id]
    );
  };
  const handleAddRow = () => {
    if (!newRow.question.trim()) return;
    setChecklistRows((rows) => [
      ...rows,
      { sn: rows.length + 1, question: newRow.question, clause: newRow.clause },
    ]);
    setNewRow({ question: "", clause: "" });
  };
  const handleDeleteRow = (sn: number) => {
    setChecklistRows((rows) => rows.filter((row) => row.sn !== sn).map((row, i) => ({ ...row, sn: i + 1 })));
  };

  // Extract audit program and type
  const auditProgram = editChecklist?.auditPlan?.audit?.auditProgram?.title || program.title || '-';
  // Try to extract audit type from auditPlan.title (e.g. 'Audit Plan for the FIRST INTERNAL - ...')
  let auditTypeDisplay = editChecklist?.auditPlan?.title || '';
  if (auditTypeDisplay.startsWith('Audit Plan for the ')) {
    auditTypeDisplay = auditTypeDisplay.replace('Audit Plan for the ', '').split(' - ')[0];
  } else if (!auditTypeDisplay) {
    auditTypeDisplay = audit.type || '-';
  }

  // Departments and assignees for table
  const departments = editChecklist?.department
    ? editChecklist.department.split(',').map((d: string) => d.trim())
    : scopes;
  const assignees = editChecklist?.assignees
    ? editChecklist.assignees.map((a: any) => a.user)
    : teamMembers.map((m: any) => m.user);

  // 1. Add the handler with explicit types
  const handleOpenChecklist = (checklist: any) => {
    setSelectedScopes(
      checklist.department
        ? (checklist.department.split(',').map((d: any) => d.trim()))
        : []
    );
    setSelectedMembers(
      checklist.assignees
        ? (checklist.assignees.map((a: any) => a.user.id))
        : user ? [user.id] : []
    );
    setChecklistRows(
      checklist.items
        ? (checklist.items.map((item: any, idx: number) => ({
            sn: idx + 1,
            question: item.title,
            clause: item.clauseNumber,
            id: item.id,
          })))
        : []
    );
    setMode('form');
  };

  // Table UI
  if (mode === 'table') {
    return (
      <div className="min-h-screen bg-gray-50 py-10 px-4 sm:px-8">
        <div className="max-w-4xl mx-auto">
          <div className="mb-6">
            <div className="font-bold text-2xl mb-1">My Checklist</div>
            <div className="text-gray-700 text-base mb-2">
              <span className="font-semibold">Audit Programme:</span> {auditProgram}<br />
              <span className="font-semibold">Audit Type:</span> {auditTypeDisplay}
            </div>
          </div>
          <table className="w-full border text-sm bg-white rounded-lg shadow">
            <thead>
              <tr className="bg-gray-100">
                <th className="p-4 border text-center">#</th>
                <th className="p-4 border text-left">Departments</th>
                <th className="p-4 border text-left">Assignees</th>
                <th className="p-4 border text-center">Action</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="p-4 border text-center font-semibold">1</td>
                <td className="p-4 border">
                  <div className="flex flex-wrap gap-2">
                    {departments.map((dep: string) => (
                      <span key={dep} className="bg-indigo-50 text-indigo-700 px-2 py-1 rounded-full text-xs font-medium border border-indigo-100">
                        {dep}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="p-4 border">
                  <div className="flex flex-wrap gap-2">
                    {assignees.map((u: any) => (
                      <span key={u.id || u.email} className="bg-gray-100 text-gray-800 px-2 py-1 rounded-full text-xs font-medium border border-gray-200">
                        {u.firstName} {u.lastName}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="p-4 border text-center">
                  {editChecklist ? (
                    <Button size="sm" onClick={() => handleOpenChecklist(editChecklist)}>Open</Button>
                  ) : (
                    <Button size="sm" variant="outline" onClick={() => setMode('form')}>Create</Button>
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // Checklist Form UI (create or edit)
  // Use editChecklist for pre-filled data if present, otherwise empty for create
  // ... render the checklist form here, using editChecklist for initial values if present ...

  if (viewLoading) {
    return <div className="flex items-center justify-center h-64">Loading checklist...</div>;
  }
  if (checklistId && viewChecklist) {
    // VIEW MODE: Render checklist in read-only mode
    return (
      <div className="min-h-screen bg-gray-50 py-10 px-4 sm:px-8">
        <div className="max-w-3xl mx-auto flex flex-col gap-8">
          <div className="flex flex-col gap-2 items-center text-center">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 flex items-center gap-2">
              <ClipboardList className="h-7 w-7 text-indigo-600" />
              {viewChecklist.title || 'Checklist'}
            </h1>
            <span className="text-lg text-gray-600 font-medium">{viewChecklist.type}</span>
            <span className="text-md text-gray-500">{viewChecklist.department}</span>
          </div>
          <div className="mt-6">
            <div className="font-semibold text-gray-700 mb-2 flex items-center gap-2">
              <Target className="h-5 w-5 text-indigo-500" /> Checklist Items
            </div>
            <div className="mb-4">
              <div className="text-sm font-medium text-gray-600 mb-1">Items</div>
              <table className="w-full border text-sm">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="p-2 border">SN</th>
                    <th className="p-2 border">Question</th>
                    <th className="p-2 border">Clause</th>
                  </tr>
                </thead>
                <tbody>
                  {viewChecklist.items?.map((item: any, idx: number) => (
                    <tr key={item.id}>
                      <td className="p-2 border text-center">{idx + 1}</td>
                      <td className="p-2 border">{item.title}</td>
                      <td className="p-2 border">{item.clauseNumber}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mb-4">
              <div className="text-sm font-medium text-gray-600 mb-1">Assignees</div>
              <div className="flex flex-wrap gap-2">
                {viewChecklist.assignees?.map((a: any) => (
                  <Badge key={a.userId} variant="outline">
                    {a.user?.firstName} {a.user?.lastName}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4 sm:px-8">
      <div className="max-w-3xl mx-auto flex flex-col gap-8">
        {/* Header: Audit Program Title & Type */}
        <div className="flex flex-col gap-2 items-center text-center">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 flex items-center gap-2">
            <ClipboardList className="h-7 w-7 text-indigo-600" />
            {program.title || 'Audit Program'}
          </h1>
          {auditTypeDisplay && (
            <span className="text-lg text-gray-600 font-medium">{auditTypeDisplay}</span>
          )}
        </div>

        {/* Checklist Creation UI */}
        <div className="mt-6">
          <div className="font-semibold text-gray-700 mb-2 flex items-center gap-2">
            <Target className="h-5 w-5 text-indigo-500" /> Create Checklist
          </div>
          {/* Scope selection */}
          <div className="mb-4">
            <div className="text-sm font-medium text-gray-600 mb-1">Select Departments/Scopes</div>
            <div className="flex flex-wrap gap-2">
              {scopes.map((scope: string, i: number) => (
                <button
                  key={i}
                  type="button"
                  className={`px-3 py-1 rounded-full border text-sm font-medium transition-colors ${selectedScopes.includes(scope)
                    ? "bg-indigo-600 text-white border-indigo-600"
                    : "bg-white text-gray-700 border-gray-300 hover:bg-indigo-50"}`}
                  onClick={() => handleScopeToggle(scope)}
                >
                  {scope}
                </button>
              ))}
            </div>
          </div>
          {/* Member selection */}
          <div className="mb-4">
            <div className="text-sm font-medium text-gray-600 mb-1">Select Auditors</div>
            <div className="flex flex-wrap gap-2">
              {teamMembers.map((m: any) => (
                <button
                  key={m.userId}
                  type="button"
                  className={`px-3 py-1 rounded-full border text-sm font-medium transition-colors ${selectedMembers.includes(m.userId)
                    ? m.userId === user?.id
                      ? "bg-green-100 text-green-700 border-green-400 cursor-not-allowed"
                      : "bg-indigo-600 text-white border-indigo-600"
                    : "bg-white text-gray-700 border-gray-300 hover:bg-indigo-50"}`}
                  onClick={() => handleMemberToggle(m.userId)}
                  disabled={m.userId === user?.id}
                  title={m.userId === user?.id ? "You are always included" : undefined}
                >
                  {m.user?.firstName || ""} {m.user?.lastName || ""}
                  {m.userId === user?.id && <span className="ml-1 text-xs">(You)</span>}
                </button>
              ))}
            </div>
          </div>
          {/* Checklist Table */}
          <div className="bg-white border border-gray-100 rounded-xl shadow-sm p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="font-semibold text-gray-700 flex items-center gap-2">
                <ClipboardList className="h-5 w-5 text-indigo-500" /> Checklist Items
              </div>
            </div>
            <table className="min-w-full text-sm">
              <thead>
                <tr className="bg-gray-50">
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">SN</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Question/Checkpoint</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Clause of Criteria Document</th>
                  <th className="px-3 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {checklistRows.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="text-center text-gray-400 py-6">No checklist items yet.</td>
                  </tr>
                ) : (
                  checklistRows.map((row) => (
                    <tr key={row.sn} className="border-b">
                      <td className="px-3 py-2">{row.sn}</td>
                      <td className="px-3 py-2">{row.question}</td>
                      <td className="px-3 py-2">{row.clause}</td>
                      <td className="px-3 py-2 text-right">
                        <button
                          className="text-red-500 hover:underline text-xs"
                          onClick={() => handleDeleteRow(row.sn)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))
                )}
                {/* Add new row */}
                <tr>
                  <td className="px-3 py-2 text-gray-400">{checklistRows.length + 1}</td>
                  <td className="px-3 py-2">
                    <input
                      type="text"
                      className="w-full border rounded px-2 py-1 text-sm"
                      placeholder="Enter question/checkpoint"
                      value={newRow.question}
                      onChange={(e) => setNewRow((r) => ({ ...r, question: e.target.value }))}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="text"
                      className="w-full border rounded px-2 py-1 text-sm"
                      placeholder="Enter clause of criteria document"
                      value={newRow.clause}
                      onChange={(e) => setNewRow((r) => ({ ...r, clause: e.target.value }))}
                    />
                  </td>
                  <td className="px-3 py-2 text-right">
                    <button
                      className="text-indigo-600 hover:underline text-xs font-semibold"
                      onClick={handleAddRow}
                      disabled={!newRow.question.trim()}
                    >
                      Add
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        {/* Save Checklist Button */}
        <div className="mt-6 flex justify-end">
          <Button
            onClick={handleSaveChecklist}
            disabled={
              saving ||
              !planId ||
              selectedScopes.length === 0 ||
              selectedMembers.length === 0 ||
              checklistRows.length === 0
            }
            className="bg-indigo-600 text-white px-6 py-2 font-semibold rounded shadow hover:bg-indigo-700 transition-colors"
          >
            {saving ? "Saving..." : "Save Checklist"}
          </Button>
        </div>
      </div>
    </div>
  );
} 