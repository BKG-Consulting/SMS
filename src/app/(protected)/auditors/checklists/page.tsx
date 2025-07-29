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

  // Access control: Check if user can create checklists
  const canCreateChecklist = () => {
    if (!user?.id) {
      console.log('[AuditorChecklistsPage] canCreateChecklist: No user ID');
      return false;
    }
    
    // Check if user has auditor role
    const userRoles = user?.roles?.map((r: any) => r.name) || [];
    const isAuditor = userRoles.includes('AUDITOR') || userRoles.includes('HOD AUDITOR');
    
    if (!isAuditor) {
      console.log('[AuditorChecklistsPage] canCreateChecklist: User is not an auditor', userRoles);
      return false;
    }
    
    // Check if user is a team member of this audit
    const isTeamMember = teamMembers.some((member: any) => member.userId === user.id);
    
    // Debug logging
    console.log('[AuditorChecklistsPage] canCreateChecklist debug:', {
      userId: user.id,
      userRoles,
      isAuditor,
      teamMembersCount: teamMembers.length,
      teamMemberIds: teamMembers.map((m: any) => m.userId),
      isTeamMember
    });
    
    // If we have team members data, check if user is a member
    if (teamMembers.length > 0) {
      return isTeamMember;
    }
    
    // If no team members data available, allow creation if user is an auditor
    // This handles cases where team data might not be loaded yet
    console.log('[AuditorChecklistsPage] canCreateChecklist: No team members data, allowing creation for auditor');
    return true;
  };

  // Access control: Check if user can edit a specific checklist
  const canEditChecklist = (checklist: any) => {
    if (!user?.id) return false;
    
    // Creator can always edit
    if (checklist.createdBy?.id === user.id) return true;
    
    // Check if user is an assignee
    return checklist.assignees?.some((assignee: any) => assignee.user?.id === user.id);
  };

  // Access control: Check if user can view a specific checklist
  const canViewChecklist = (checklist: any) => {
    if (!user?.id) return false;
    
    // Team members can view all checklists for transparency
    const isTeamMember = teamMembers.some((member: any) => member.userId === user.id);
    return isTeamMember;
  };

  // Filter checklists to show all checklists the user can view
  const accessibleChecklists = checklists.filter(canViewChecklist);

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
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
        <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
          {/* Header Section */}
          <div className="mb-8">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/60 dark:border-slate-800/60 shadow-sm overflow-hidden">
              <div className="bg-gradient-to-r from-[#00A79D] to-[#00B5A3] p-6 text-white">
                <div className="flex items-center gap-3">
                  <div className="bg-white/20 p-2 rounded-lg">
                    <ClipboardList className="h-6 w-6" />
                  </div>
                  <div>
                    <h1 className="text-2xl font-bold">{program.title || 'Audit Program'}</h1>
                    <p className="text-white/80">{auditType || 'Audit Type'}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Checklist Creation Form */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/60 dark:border-slate-800/60 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-200/60 dark:border-slate-800/60">
              <div className="flex items-center gap-2">
                <Target className="h-5 w-5 text-[#00A79D]" />
                <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                  {editingChecklist ? 'Edit Checklist' : 'Create New Checklist'}
                </h2>
              </div>
            </div>
            
            <div className="p-6 space-y-6">
              {/* Scope selection */}
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">
                  Select Departments/Scopes
                </label>
                <div className="flex flex-wrap gap-2">
                  {departmentOptions.map((scope: string, i: number) => (
                    <button
                      key={i}
                      type="button"
                      className={`px-4 py-2 rounded-lg border text-sm font-medium transition-all ${formData.department.split(',').includes(scope)
                        ? "bg-[#00A79D] text-white border-[#00A79D] shadow-sm"
                        : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700"}`}
                      onClick={(e) => setFormData((f: any) => ({ ...f, department: f.department.includes(scope) ? f.department.replace(scope, '').replace(/,\s*$/, '') : f.department + (f.department.endsWith(',') ? '' : ',') + scope }))}
                    >
                      {scope}
                    </button>
                  ))}
                </div>
              </div>
              
              {/* Member selection */}
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">
                  Select Team Members
                </label>
                <div className="flex flex-wrap gap-2">
                  {auditorOptions.map((m: any) => (
                    <button
                      key={m.userId || m.user?.id}
                      type="button"
                      className={`px-4 py-2 rounded-lg border text-sm font-medium transition-all ${formData.assigneeIds.includes(m.userId || m.user?.id)
                        ? m.userId === user?.id || m.user?.id === user?.id
                          ? "bg-green-100 dark:bg-green-900/20 text-green-700 dark:text-green-400 border-green-300 dark:border-green-700 cursor-not-allowed"
                          : "bg-[#00A79D] text-white border-[#00A79D] shadow-sm"
                        : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700"}`}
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
              
              {/* Checklist Items Table */}
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">
                  Checklist Items
                </label>
                <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
                  <table className="min-w-full">
                    <thead className="bg-slate-50 dark:bg-slate-800/50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">SN</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">Question/Checkpoint</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">Clause of Criteria Document</th>
                        <th className="px-4 py-3 text-right text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">Action</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-slate-900 divide-y divide-slate-200 dark:divide-slate-700">
                      {formData.items.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="text-center text-slate-400 dark:text-slate-500 py-8">No checklist items yet.</td>
                        </tr>
                      ) : (
                        formData.items.map((item: any, idx: number) => (
                          <tr key={item.id || idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                            <td className="px-4 py-3 text-sm text-slate-900 dark:text-slate-100">{idx + 1}</td>
                            <td className="px-4 py-3 text-sm text-slate-900 dark:text-slate-100">{item.title}</td>
                            <td className="px-4 py-3 text-sm text-slate-900 dark:text-slate-100">{item.clauseNumber}</td>
                            <td className="px-4 py-3 text-right">
                              <button
                                className="text-red-500 hover:text-red-700 text-sm font-medium"
                                onClick={(e) => setFormData((f: any) => ({ ...f, items: f.items.filter((i: any, iidx: number) => iidx !== idx) }))}
                              >
                                Delete
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                      {/* Add new row */}
                      <tr className="bg-slate-50 dark:bg-slate-800/50">
                        <td className="px-4 py-3 text-sm text-slate-400 dark:text-slate-500">{formData.items.length + 1}</td>
                        <td className="px-4 py-3">
                          <input
                            type="text"
                            className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                            placeholder="Enter question/checkpoint"
                            value={newItem.title}
                            onChange={(e) => setNewItem((ni: any) => ({ ...ni, title: e.target.value }))}
                          />
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="text"
                            className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                            placeholder="Enter clause of criteria document"
                            value={newItem.clauseNumber}
                            onChange={(e) => setNewItem((ni: any) => ({ ...ni, clauseNumber: e.target.value }))}
                          />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            className="text-[#00A79D] hover:text-[#00A79D]/80 text-sm font-medium disabled:opacity-50"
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
            </div>
            
            {/* Footer Actions */}
            <div className="px-6 py-4 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200/60 dark:border-slate-800/60 flex justify-between">
              <Button
                variant="outline"
                onClick={() => setShowForm(false)}
                className="border-slate-300 text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                Cancel
              </Button>
              <Button
                onClick={handleSaveChecklist}
                disabled={
                  loading ||
                  !auditId ||
                  !formData.department ||
                  formData.assigneeIds.length === 0 ||
                  formData.items.length === 0
                }
                className="bg-[#00A79D] hover:bg-[#00A79D]/90 text-white"
              >
                {loading ? "Saving..." : editingChecklist ? "Update Checklist" : "Save Checklist"}
              </Button>
            </div>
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
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      <div className="max-w-5xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          {/* Header Section */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/60 dark:border-slate-800/60 shadow-sm overflow-hidden">
            <div className="bg-gradient-to-r from-[#00A79D] to-[#00B5A3] p-6 text-white">
              <div className="flex items-center gap-3 mb-4">
                <div className="bg-white/20 p-2 rounded-lg">
                  <ClipboardList className="h-6 w-6" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold">Checklist Management</h1>
                  <p className="text-white/80">Create and manage checklists for this audit</p>
                </div>
              </div>
              
              <div className="flex items-center gap-6 text-sm">
                <div className="flex items-center gap-2">
                  <Target className="h-4 w-4 text-white/70" />
                  <span className="text-white/90">Program:</span>
                  <span className="font-medium">{program.title || 'Audit Program'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Search className="h-4 w-4 text-white/70" />
                  <span className="text-white/90">Type:</span>
                  <span className="font-medium">{auditType || 'Audit Type'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        {/* Checklists Table */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/60 dark:border-slate-800/60 shadow-sm overflow-hidden">
          <div className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                Audit Checklists ({accessibleChecklists.length})
              </h2>
              <div className="flex items-center gap-2">
                {canCreateChecklist() ? (
                  <Button 
                    size="sm" 
                    onClick={handleCreateChecklist}
                    className="bg-[#00A79D] hover:bg-[#00A79D]/90 text-white"
                  >
                    <ClipboardList className="h-4 w-4 mr-2" />
                    Create New Checklist
                  </Button>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-slate-500 dark:text-slate-400">
                      Need to create a checklist?
                    </span>
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={handleCreateChecklist}
                      className="border-slate-300 text-slate-700 hover:bg-slate-50"
                    >
                      <ClipboardList className="h-4 w-4 mr-2" />
                      Create Checklist
                    </Button>
                  </div>
                )}
              </div>
            </div>
            
            {/* Debug Info - Only show in development */}
            {process.env.NODE_ENV === 'development' && !canCreateChecklist() && (
              <div className="mb-4 p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                <div className="text-sm text-yellow-800 dark:text-yellow-200">
                  <strong>Debug Info:</strong> Create button not showing because:
                  <ul className="mt-1 ml-4 list-disc">
                    {!user?.id && <li>No user ID</li>}
                    {user?.id && !user?.roles?.some((r: any) => ['AUDITOR', 'HOD AUDITOR'].includes(r.name)) && (
                      <li>User is not an auditor (roles: {user?.roles?.map((r: any) => r.name).join(', ') || 'none'})</li>
                    )}
                    {user?.id && teamMembers.length > 0 && !teamMembers.some((m: any) => m.userId === user.id) && (
                      <li>User is not in team members list (user ID: {user.id}, team members: {teamMembers.map((m: any) => m.userId).join(', ')})</li>
                    )}
                    {user?.id && teamMembers.length === 0 && (
                      <li>No team members data loaded yet</li>
                    )}
                  </ul>
                </div>
              </div>
            )}
            
            {accessibleChecklists.length === 0 ? (
              <div className="text-center py-12">
                <ClipboardList className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">No Checklists Found</h3>
                <p className="text-gray-500 dark:text-gray-400 mb-4">
                  No checklists have been created for this audit yet. 
                  {!canCreateChecklist() && (
                    <span className="block mt-2 text-sm">
                      You can create checklists for departments you're auditing as per the audit timetable.
                    </span>
                  )}
                </p>
                <Button 
                  size="sm" 
                  onClick={handleCreateChecklist}
                  className="bg-[#00A79D] hover:bg-[#00A79D]/90 text-white"
                >
                  <ClipboardList className="h-4 w-4 mr-2" />
                  Create First Checklist
                </Button>
              </div>
            ) : (
              <div className="overflow-hidden border border-slate-200/60 dark:border-slate-800/60 rounded-xl">
                <table className="w-full text-sm bg-white dark:bg-slate-900">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200/60 dark:border-slate-700/60">
                      <th className="px-4 py-3 text-left font-medium text-slate-700 dark:text-slate-300">#</th>
                      <th className="px-4 py-3 text-left font-medium text-slate-700 dark:text-slate-300">Departments</th>
                      <th className="px-4 py-3 text-left font-medium text-slate-700 dark:text-slate-300">Assignees</th>
                      <th className="px-4 py-3 text-center font-medium text-slate-700 dark:text-slate-300">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {accessibleChecklists.map((checklist: any, idx: number) => {
                      const departments = checklist.department
                        ? checklist.department.split(',').map((d: string) => d.trim())
                        : [];
                      const assignees = checklist.assignees
                        ? checklist.assignees.map((a: any) => a.user)
                        : [];
                      return (
                        <tr key={checklist.id} className="border-b border-slate-200/60 dark:border-slate-700/60 hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors">
                          <td className="px-4 py-4 font-medium text-slate-900 dark:text-slate-100">{idx + 1}</td>
                          <td className="px-4 py-4">
                            <div className="flex flex-wrap gap-2">
                              {departments.map((dep: string) => (
                                <span key={dep} className="bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 px-2 py-1 rounded-full text-xs font-medium border border-blue-200 dark:border-blue-800">
                                  {dep}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="px-4 py-4">
                            <div className="flex flex-wrap gap-2">
                              {assignees.map((u: any) => (
                                <span key={u?.id || u?.email} className="bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2 py-1 rounded-full text-xs font-medium border border-slate-200 dark:border-slate-700">
                                  {u?.firstName} {u?.lastName}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="px-4 py-4 text-center">
                            {canEditChecklist(checklist) ? (
                              <Button 
                                size="sm" 
                                variant="outline" 
                                onClick={() => handleEditChecklist(checklist)}
                                className="border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                              >
                                Edit
                              </Button>
                            ) : (
                              <span className="text-xs text-slate-500 dark:text-slate-400">
                                View Only
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
} 