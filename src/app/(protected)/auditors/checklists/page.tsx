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
import { getChecklistsByAudit, createChecklist, updateChecklist, getAuditById } from "@/api/auditService";
import { auditProgramService } from "@/api/auditProgramService";
import { Skeleton } from "@/components/ui/skeleton";

export default function AuditorChecklistsPage() {
  const overviewData = useAuditStore((s) => s.overviewData);
  const setOverviewData = useAuditStore((s) => s.setOverviewData);
  const { accessToken, user } = useAuthStore();
  const router = useRouter();
  const searchParams = useSearchParams();
  const auditId = searchParams.get("auditId");

  const [checklists, setChecklists] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState<any>({ title: "", description: "", type: "GENERAL", department: "", assigneeIds: user ? [user.id] : [], items: [] });
  const [editingChecklist, setEditingChecklist] = useState<any>(null);
  const [newItem, setNewItem] = useState({ title: '', clauseNumber: '' });
  const [error, setError] = useState<string | null>(null);
  const [auditDetails, setAuditDetails] = useState<any>(null);
  const [contextLoading, setContextLoading] = useState(false);
  const storeAudit = useAuditStore((s) => s.currentAudit);

  useEffect(() => {
    if (auditId && accessToken) {
      setLoading(true);
      getChecklistsByAudit(auditId, accessToken)
        .then((res) => setChecklists(res.checklists || []))
        .finally(() => setLoading(false));
    }
  }, [auditId, accessToken]);

  // Find the correct assignment from overviewData using auditId
  const assignment = overviewData?.auditAssignments?.find((a: any) => a.id === auditId || a.auditId === auditId);
  // Use audit context from store, assignment, or fallback
  const audit = storeAudit || assignment?.audit || auditDetails || {};
  const program = assignment?.program || audit.auditProgram || {};
  const teamMembers = assignment?.teamMembers || audit.teamMembers || [];
  const scopes = assignment?.scope || audit.scope || [];
  const auditType = audit.type ? audit.type.replace(/_/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase()) : '';

  // Only fetch audit details if not in store, not in assignment, and auditId is present
  useEffect(() => {
    if (!storeAudit && !assignment && auditId && accessToken) {
      setContextLoading(true);
      getAuditById(auditId, accessToken)
        .then((res: { message: string; audit: any }) => setAuditDetails(res.audit))
        .catch(() => setAuditDetails(null))
        .finally(() => setContextLoading(false));
    }
  }, [storeAudit, assignment, auditId, accessToken]);

  const handleCreateChecklist = () => {
    setFormData({ title: "", description: "", type: "GENERAL", department: "", assigneeIds: user ? [user.id] : [], items: [] });
    setEditingChecklist(null);
    setShowForm(true);
  };

  const handleEditChecklist = (checklist: any) => {
    setFormData({
      title: checklist.title,
      description: checklist.description,
      type: checklist.type,
      department: checklist.department,
      assigneeIds: checklist.assignees?.map((a: any) => a.userId) || [],
      items: checklist.items || [],
    });
    setEditingChecklist(checklist);
    setShowForm(true);
  };

  const handleSaveChecklist = async () => {
    if (!auditId || !accessToken) return;
    setLoading(true);
    try {
      // Clean up department string
      const cleanDepartment = formData.department
        .split(',')
        .map((d: string) => d.trim())
        .filter((d: string) => d)
        .join(', ');
      // Auto-generate title if empty
      const title = formData.title && formData.title.trim()
        ? formData.title.trim()
        : `Checklist for ${cleanDepartment || 'Audit'}`;
      // Auto-generate description
      const description = `${program.title || 'Audit Program'} - ${auditType || 'Audit Type'}`;
      // Remove 'id' from items
      const items = (formData.items || []).map(({ id, ...rest }: any) => rest);
      // Prepare payload
      const payload = {
        ...formData,
        title,
        description,
        department: cleanDepartment,
        items,
      };
      let response;
      if (editingChecklist) {
        // For upsert, pass auditId and include id in payload
        response = await updateChecklist(auditId, { ...payload, id: editingChecklist.id }, accessToken);
      } else {
        response = await createChecklist(auditId, payload, accessToken);
      }
      if (response && response.checklist) {
        setShowForm(false);
        setEditingChecklist(null);
        // Refresh list
        const res: any = await getChecklistsByAudit(auditId, accessToken);
        setChecklists(res.checklists || []);
        toast.success(editingChecklist ? "Checklist updated!" : "Checklist created!");
      }
    } catch (error: any) {
      setError(error.message || 'Failed to save checklist');
    } finally {
      setLoading(false);
    }
  };

  // Helper: get member object by ID
  const getMember = (id: string) => teamMembers.find((m: any) => m.userId === id);

  // Departments and assignees for table
  const departments = editingChecklist?.department
    ? editingChecklist.department.split(',').map((d: string) => d.trim())
    : scopes;
  const assignees = editingChecklist?.assignees
    ? editingChecklist.assignees.map((a: any) => a.user)
    : teamMembers.map((m: any) => m.user);

  // Always include current user in assigneeIds
  useEffect(() => {
    if (user && showForm && !formData.assigneeIds.includes(user.id)) {
      setFormData((f: any) => ({ ...f, assigneeIds: [user.id, ...f.assigneeIds] }));
    }
  }, [user, showForm]);

  // Use audit.scope and audit.teamMembers for checklist creation UI
  const departmentOptions = audit.scope || [];
  const auditorOptions = audit.teamMembers || [];

  // Table UI
  if (showForm) {
    return (
      <div className="min-h-screen bg-gray-50 py-10 px-4 sm:px-8">
        <div className="max-w-3xl mx-auto flex flex-col gap-8">
          {/* Header: Audit Program Title & Type */}
          <div className="flex flex-col gap-2 items-center text-center">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 flex items-center gap-2">
              <ClipboardList className="h-7 w-7 text-indigo-600" />
              {program.title || 'Audit Program'}
            </h1>
            {auditType && (
              <span className="text-lg text-gray-600 font-medium">{auditType}</span>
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
                {departmentOptions.map((scope: string, i: number) => (
                  <button
                    key={i}
                    type="button"
                    className={`px-3 py-1 rounded-full border text-sm font-medium transition-colors ${formData.department.split(',').includes(scope)
                      ? "bg-indigo-600 text-white border-indigo-600"
                      : "bg-white text-gray-700 border-gray-300 hover:bg-indigo-50"}`}
                    onClick={(e) => setFormData((f: any) => ({ ...f, department: f.department.includes(scope) ? f.department.replace(scope, '').replace(/,\s*$/, '') : f.department + (f.department.endsWith(',') ? '' : ',') + scope }))}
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
                {auditorOptions.map((m: any) => (
                  <button
                    key={m.userId || m.user?.id}
                    type="button"
                    className={`px-3 py-1 rounded-full border text-sm font-medium transition-colors ${formData.assigneeIds.includes(m.userId || m.user?.id)
                      ? m.userId === user?.id || m.user?.id === user?.id
                        ? "bg-green-100 text-green-700 border-green-400 cursor-not-allowed"
                        : "bg-indigo-600 text-white border-indigo-600"
                      : "bg-white text-gray-700 border-gray-300 hover:bg-indigo-50"}`}
                    onClick={(e) => setFormData((f: any) => ({ ...f, assigneeIds: f.assigneeIds.includes(m.userId || m.user?.id) ? f.assigneeIds.filter((id: any) => id !== (m.userId || m.user?.id)) : [...f.assigneeIds, m.userId || m.user?.id] }))}
                    disabled={m.userId === user?.id || m.user?.id === user?.id}
                    title={m.userId === user?.id || m.user?.id === user?.id ? "You are always included" : undefined}
                  >
                    {m.user?.firstName || m.firstName || ""} {m.user?.lastName || m.lastName || ""}
                    {(m.userId === user?.id || m.user?.id === user?.id) && <span className="ml-1 text-xs">(You)</span>}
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
                  {formData.items.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="text-center text-gray-400 py-6">No checklist items yet.</td>
                    </tr>
                  ) : (
                    formData.items.map((item: any, idx: number) => (
                      <tr key={item.id || idx} className="border-b">
                        <td className="px-3 py-2">{idx + 1}</td>
                        <td className="px-3 py-2">{item.title}</td>
                        <td className="px-3 py-2">{item.clauseNumber}</td>
                        <td className="px-3 py-2 text-right">
                          <button
                            className="text-red-500 hover:underline text-xs"
                            onClick={(e) => setFormData((f: any) => ({ ...f, items: f.items.filter((i: any, iidx: number) => iidx !== idx) }))}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                  {/* Add new row */}
                  <tr>
                    <td className="px-3 py-2 text-gray-400">{formData.items.length + 1}</td>
                    <td className="px-3 py-2">
                      <input
                        type="text"
                        className="w-full border rounded px-2 py-1 text-sm"
                        placeholder="Enter question/checkpoint"
                        value={newItem.title}
                        onChange={(e) => setNewItem((ni: any) => ({ ...ni, title: e.target.value }))}
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="text"
                        className="w-full border rounded px-2 py-1 text-sm"
                        placeholder="Enter clause of criteria document"
                        value={newItem.clauseNumber}
                        onChange={(e) => setNewItem((ni: any) => ({ ...ni, clauseNumber: e.target.value }))}
                      />
                    </td>
                    <td className="px-3 py-2 text-right">
                      <button
                        className="text-indigo-600 hover:underline text-xs font-semibold"
                        onClick={(e) => {
                          if (!newItem.title.trim()) return;
                          setFormData((f: any) => ({ ...f, items: [...f.items, { ...newItem, id: Date.now() }] }));
                          setNewItem({ title: '', clauseNumber: '' });
                        }}
                        disabled={!newItem.title.trim()}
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
                loading ||
                !auditId ||
                !formData.department ||
                formData.assigneeIds.length === 0 ||
                formData.items.length === 0
              }
              className="bg-indigo-600 text-white px-6 py-2 font-semibold rounded shadow hover:bg-indigo-700 transition-colors"
            >
              {loading ? "Saving..." : "Save Checklist"}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return <div className="flex items-center justify-center h-64">Loading checklists...</div>;
  }

  // Skeleton loader for context
  if (contextLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="max-w-2xl w-full mx-auto p-8">
          <Skeleton className="h-8 w-1/2 mb-4" />
          <Skeleton className="h-6 w-1/3 mb-2" />
          <Skeleton className="h-12 w-full mb-4" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  // Error display
  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
        <div className="bg-white p-8 rounded shadow text-center">
          <div className="text-red-600 font-bold mb-2">{error}</div>
          <Button onClick={() => setError(null)}>Dismiss</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4 sm:px-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6">
          <div className="font-bold text-2xl mb-1">My Checklists</div>
          <div className="text-gray-700 text-base mb-2">
            <span className="font-semibold">Audit Programme:</span> {program.title}<br />
            <span className="font-semibold">Audit Type:</span> {auditType}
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
            {checklists.map((checklist: any, idx: number) => {
              const departments = checklist.department
                ? checklist.department.split(',').map((d: string) => d.trim())
                : [];
              const assignees = checklist.assignees
                ? checklist.assignees.map((a: any) => a.user)
                : [];
              return (
                <tr key={checklist.id}>
                  <td className="p-4 border text-center font-semibold">{idx + 1}</td>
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
                        <span key={u?.id || u?.email} className="bg-gray-100 text-gray-800 px-2 py-1 rounded-full text-xs font-medium border border-gray-200">
                          {u?.firstName} {u?.lastName}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="p-4 border text-center">
                    <Button size="sm" variant="outline" onClick={() => handleEditChecklist(checklist)}>Edit</Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="mt-6 flex justify-end">
          <Button size="sm" variant="outline" onClick={handleCreateChecklist}>Create New Checklist</Button>
        </div>
      </div>
    </div>
  );
} 