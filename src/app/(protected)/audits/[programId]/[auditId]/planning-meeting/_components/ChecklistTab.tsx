"use client";

import { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Plus, Trash2, Edit2, Save } from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { createChecklistWithAssigneesAndItems, getUserChecklists } from "@/api/auditService";

interface ChecklistTabProps {
  meeting: any;
  audit: any;
}

interface ChecklistSlot {
  sn: number;
  question: string;
  clause: string;
  scope: string[];
  teamMembers: string[];
}

export default function ChecklistTab({ meeting, audit }: ChecklistTabProps) {
  const { user, accessToken } = useAuthStore();
  // Prefetch data
  const scopeOptions: string[] = audit?.scope || [];
  // Program title: try audit.auditProgram.title, then meeting.auditProgram?.title, then meeting.program?.title
  let programTitle = audit?.auditProgram?.title || meeting?.auditProgram?.title || meeting?.program?.title || "-";

  // Team members: prefer audit.teamMembers, then meeting.audit?.teamMembers, then meeting.teamMembers, then meeting.attendances[].user
  let teamMembersRaw = audit?.teamMembers;
  if (!teamMembersRaw || teamMembersRaw.length === 0) {
    teamMembersRaw = meeting?.audit?.teamMembers;
  }
  if (!teamMembersRaw || teamMembersRaw.length === 0) {
    teamMembersRaw = meeting?.teamMembers;
  }
  // Fallback: use meeting.attendances[].user
  if ((!teamMembersRaw || teamMembersRaw.length === 0) && Array.isArray(meeting?.attendances)) {
    // Get unique users by id
    const seen = new Set();
    teamMembersRaw = meeting.attendances
      .map((a: any) => a.user)
      .filter((u: any) => u && u.id && !seen.has(u.id) && seen.add(u.id));
  }
  const teamMemberOptions: { id: string; name: string }[] =
    (teamMembersRaw || []).map((tm: any) => {
      const user = tm.user || tm;
      return user && user.id && user.firstName && user.lastName
        ? { id: user.id, name: user.firstName + " " + user.lastName }
        : null;
    }).filter(Boolean) || [];
  const criteriaOptions: string[] = audit?.criteria || [];

  // State for checklist meta
  const [selectedScope, setSelectedScope] = useState<string[]>([]);
  const [selectedTeamMembers, setSelectedTeamMembers] = useState<string[]>(user ? [user.id] : []);

  // State for slots
  const [slots, setSlots] = useState<ChecklistSlot[]>([]);
  const [question, setQuestion] = useState("");
  const [clause, setClause] = useState("");
  const [editingIndex, setEditingIndex] = useState<number | null>(null);

  // Checklist fetch state
  const [existingChecklist, setExistingChecklist] = useState<any>(null);
  const [loadingChecklist, setLoadingChecklist] = useState(false);

  // DEBUG: Print audit, meeting, and resolved team members
  // Remove this after debugging
  // eslint-disable-next-line no-console
  console.log("[ChecklistTab] audit:", audit);
  // eslint-disable-next-line no-console
  console.log("[ChecklistTab] meeting:", meeting);
  // eslint-disable-next-line no-console
  console.log("[ChecklistTab] teamMembersRaw:", teamMembersRaw);
  // eslint-disable-next-line no-console
  console.log("[ChecklistTab] teamMemberOptions:", teamMemberOptions);

  // Compute assigned scopes and members (excluding the slot being edited)
  const assignedScopes = new Set<string>();
  const assignedMembers = new Set<string>();
  slots.forEach((slot, idx) => {
    if (editingIndex !== null && idx === editingIndex) return; // skip current edit slot
    slot.scope.forEach((s) => assignedScopes.add(s));
    slot.teamMembers.forEach((m) => assignedMembers.add(m));
  });

  // Fetch checklist for current user/plan/scope on mount or when scope/team changes
  useEffect(() => {
    if (!user || !audit?.id || !accessToken) return;
    setLoadingChecklist(true);
    getUserChecklists(user.id, { planId: audit.id, department: selectedScope[0] }, accessToken)
      .then((data) => {
        setExistingChecklist(data?.checklists?.[0] || null);
      })
      .catch(() => setExistingChecklist(null))
      .finally(() => setLoadingChecklist(false));
  }, [user, audit?.id, selectedScope, accessToken]);

  // Handlers
  const handleAddSlot = () => {
    if (!question.trim() || !clause.trim() || selectedScope.length === 0 || selectedTeamMembers.length === 0) {
      toast.error("Please fill all fields and select scope/team members.");
      return;
    }
    if (editingIndex !== null) {
      // Edit existing
      setSlots((prev) =>
        prev.map((slot, idx) =>
          idx === editingIndex
            ? { ...slot, question, clause, scope: selectedScope, teamMembers: selectedTeamMembers }
            : slot
        )
      );
      setEditingIndex(null);
      toast.success("Checklist slot updated.");
    } else {
      setSlots((prev) => [
        ...prev,
        {
          sn: prev.length + 1,
          question,
          clause,
          scope: selectedScope,
          teamMembers: selectedTeamMembers,
        },
      ]);
      toast.success("Checklist slot added.");
    }
    setQuestion("");
    setClause("");
    setSelectedScope([]);
    setSelectedTeamMembers([]);
  };

  const handleEditSlot = (idx: number) => {
    const slot = slots[idx];
    setQuestion(slot.question);
    setClause(slot.clause);
    setSelectedScope(slot.scope);
    setSelectedTeamMembers(slot.teamMembers);
    setEditingIndex(idx);
  };

  const handleDeleteSlot = (idx: number) => {
    setSlots((prev) => prev.filter((_, i) => i !== idx).map((slot, i) => ({ ...slot, sn: i + 1 })));
    toast.success("Checklist slot deleted.");
    if (editingIndex === idx) {
      setEditingIndex(null);
      setQuestion("");
      setClause("");
      setSelectedScope([]);
      setSelectedTeamMembers([]);
    }
  };

  const handleSubmitChecklist = async () => {
    if (!user || !accessToken) return;
    if (slots.length === 0 || selectedTeamMembers.length === 0 || selectedScope.length === 0) {
      toast.error("Please fill all required fields and add at least one slot.");
      return;
    }
    const assigneeIds = Array.from(new Set([user.id, ...selectedTeamMembers]));
    try {
      await createChecklistWithAssigneesAndItems(
        audit.id,
        {
          title: `Checklist for ${selectedScope.join(", ")}`,
          type: "DURING_AUDIT",
          department: selectedScope[0],
          assigneeIds,
          items: slots.map((slot) => ({
            title: slot.question,
            description: slot.question,
            clauseNumber: slot.clause,
            isRequired: true,
            order: slot.sn,
          })),
        },
        accessToken
      );
      toast.success("Checklist created successfully!");
      setSlots([]);
      setSelectedScope([]);
      setSelectedTeamMembers([user.id]);
      // Optionally refetch checklist
    } catch (e: any) {
      toast.error(e.message || "Failed to create checklist");
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Audit Checklist</CardTitle>
        <div className="text-sm text-gray-500 mt-2">
          <span className="font-semibold">Audit Type:</span> {audit?.type?.replace(/_/g, " ") || "-"} | <span className="font-semibold">Program:</span> {programTitle}
        </div>
      </CardHeader>
      <CardContent>
        {/* Scope and Team Members Selection */}
        <div className="mb-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block font-medium mb-1">Scope/Departments <span className="text-red-500">*</span></label>
            <div className="flex flex-wrap gap-2">
              {scopeOptions.map((scope) => {
                const isAssigned = assignedScopes.has(scope);
                const isSelected = selectedScope.includes(scope);
                return (
                  <span key={scope} className="relative">
                    <Badge
                      variant={isSelected ? "default" : "outline"}
                      className={`cursor-pointer select-none transition-opacity ${isAssigned && !isSelected ? "opacity-50 pointer-events-none" : ""}`}
                      onClick={() => {
                        if (isAssigned && !isSelected) return;
                        setSelectedScope((prev) =>
                          prev.includes(scope)
                            ? prev.filter((s) => s !== scope)
                            : [...prev, scope]
                        );
                      }}
                    >
                      {scope}
                    </Badge>
                    {isAssigned && !isSelected && (
                      <span className="absolute -top-5 left-0 text-xs text-gray-400 whitespace-nowrap">Assigned</span>
                    )}
                  </span>
                );
              })}
            </div>
          </div>
          <div>
            <label className="block font-medium mb-1">Responsible Team Members <span className="text-red-500">*</span></label>
            <div className="flex flex-wrap gap-2">
              {teamMemberOptions.length === 0 ? (
                <span className="text-red-500 text-xs">No team members found for this audit.</span>
              ) : (
                teamMemberOptions.map((tm) => {
                  const isAssigned = assignedMembers.has(tm.id);
                  const isSelected = selectedTeamMembers.includes(tm.id);
                  return (
                    <span key={tm.id} className="relative">
                      <Badge
                        variant={isSelected ? "default" : "outline"}
                        className={`cursor-pointer select-none transition-opacity ${isAssigned && !isSelected ? "opacity-50 pointer-events-none" : ""}`}
                        onClick={() => {
                          if (tm.id === user.id) return; // Prevent removing self
                          setSelectedTeamMembers((prev) =>
                            prev.includes(tm.id)
                              ? prev.filter((id) => id !== tm.id)
                              : [...prev, tm.id]
                          );
                        }}
                      >
                        {tm.name}
                      </Badge>
                      {isAssigned && !isSelected && (
                        <span className="absolute -top-5 left-0 text-xs text-gray-400 whitespace-nowrap">Assigned</span>
                      )}
                    </span>
                  );
                })
              )}
            </div>
          </div>
        </div>
        {/* Checklist Slot Form */}
        <div className="mb-8 grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
          <div>
            <label className="block font-medium mb-1">Question / Checkpoint <span className="text-red-500">*</span></label>
            <Textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Enter checklist question or checkpoint"
              className="w-full"
              maxLength={300}
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Clause of Criteria Document <span className="text-red-500">*</span></label>
            <Input
              value={clause}
              onChange={(e) => setClause(e.target.value)}
              placeholder="e.g. Clause 5.1, 5.2, etc."
              className="w-full"
              list="criteria-list"
            />
            <datalist id="criteria-list">
              {criteriaOptions.map((c, i) => (
                <option key={i} value={c} />
              ))}
            </datalist>
          </div>
          <div className="flex gap-2">
            <Button className="bg-indigo-600 text-white px-6 py-2 font-semibold" onClick={handleAddSlot}>
              {editingIndex !== null ? <Save className="h-4 w-4 mr-2" /> : <Plus className="h-4 w-4 mr-2" />}
              {editingIndex !== null ? "Save" : "Add"}
            </Button>
            {editingIndex !== null && (
              <Button variant="outline" onClick={() => {
                setEditingIndex(null);
                setQuestion("");
                setClause("");
                setSelectedScope([]);
                setSelectedTeamMembers([]);
              }}>
                Cancel
              </Button>
            )}
          </div>
        </div>
        {/* Checklist Slots Table */}
        <div className="overflow-x-auto">
          <table className="min-w-full border text-sm rounded-lg">
            <thead className="bg-gray-100">
              <tr>
                <th className="px-3 py-2 text-left">SN</th>
                <th className="px-3 py-2 text-left">Question/Checkpoint</th>
                <th className="px-3 py-2 text-left">Clause</th>
                <th className="px-3 py-2 text-left">Scope</th>
                <th className="px-3 py-2 text-left">Team Members</th>
                <th className="px-3 py-2 text-left">Actions</th>
              </tr>
            </thead>
            <tbody>
              {slots.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center text-gray-400 py-6">No checklist slots added yet.</td>
                </tr>
              ) : (
                slots.map((slot, idx) => (
                  <tr key={idx} className="border-b">
                    <td className="px-3 py-2 font-semibold">{slot.sn}</td>
                    <td className="px-3 py-2">{slot.question}</td>
                    <td className="px-3 py-2">{slot.clause}</td>
                    <td className="px-3 py-2">
                      {slot.scope.map((s) => (
                        <Badge key={s} variant="outline" className="mr-1">{s}</Badge>
                      ))}
                    </td>
                    <td className="px-3 py-2">
                      {slot.teamMembers.map((id) => {
                        const tm = teamMemberOptions.find((t) => t.id === id);
                        return tm ? <Badge key={id} variant="outline" className="mr-1">{tm.name}</Badge> : null;
                      })}
                    </td>
                    <td className="px-3 py-2 flex gap-2">
                      <Button size="icon" variant="ghost" onClick={() => handleEditSlot(idx)}><Edit2 className="h-4 w-4 text-blue-500" /></Button>
                      <Button size="icon" variant="ghost" onClick={() => handleDeleteSlot(idx)}><Trash2 className="h-4 w-4 text-red-500" /></Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Button className="mt-6 bg-green-600 text-white" onClick={handleSubmitChecklist} disabled={slots.length === 0 || loadingChecklist}>
          Submit Checklist
        </Button>
      </CardContent>
    </Card>
  );
} 