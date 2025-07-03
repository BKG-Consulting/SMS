"use client";

import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Users, Plus, Trash2, Save, X, Info, Check, Clock, Loader2 } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import NotesSection from "./NotesSection";
import RequirementsSection from "./RequirementsSection";
import { useAuthStore } from "@/store/authStore";
import { submitAuditPlanForApproval, createAuditPlan, updateAuditPlan, approveAuditPlan, rejectAuditPlan } from "@/api/auditService";
import { useParams, useRouter } from "next/navigation";

interface TeamMember {
  user: { id: string; firstName: string; lastName: string; email: string };
  role: string;
}

interface TimetableSlot {
  id: string;
  from: string;
  to: string;
  activity: string;
  participants: string[];
  isEditing?: boolean;
}

const STATIC_PARTICIPANT_OPTIONS = [
  { value: "ALL", label: "All" },
  { value: "AUDITORS", label: "Auditors" },
  { value: "AUDITEE_MANAGEMENT", label: "Auditee Management" },
  { value: "PROCESS_OWNER", label: "Process Owner" },
  { value: "STAFF", label: "Staff" },
];

function getStaticLabel(value: string) {
  const found = STATIC_PARTICIPANT_OPTIONS.find((opt) => opt.value === value);
  return found ? found.label : value;
}

function isStaticParticipant(value: string) {
  return STATIC_PARTICIPANT_OPTIONS.some((opt) => opt.value === value);
}

interface TimetableEditorProps {
  team: TeamMember[];
  auditPlan?: any;
  planId?: string;
  auditDates?: { from?: string; to?: string };
  notificationDate?: string | null;
  isReview?: boolean;
  isMR?: boolean;
  userId?: string;
  router?: any;
}

function TimetableEditor({ team, auditPlan, planId: initialPlanId, auditDates, notificationDate, isReview, isMR, userId, router }: TimetableEditorProps) {
  // --- State for edit mode ---
  const [slots, setSlots] = useState<TimetableSlot[]>([]);
  const [notes, setNotes] = useState("");
  const [requirements, setRequirements] = useState("");
  const [adding, setAdding] = useState(false);
  const [newSlot, setNewSlot] = useState<Omit<TimetableSlot, "id">>({ from: "", to: "", activity: "", participants: [] });
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const { accessToken } = useAuthStore();
  const [committing, setCommitting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [planId, setPlanId] = useState<string | undefined>(initialPlanId);
  const params = useParams();
  const initialized = useRef(false);

  // --- Sync state from auditPlan only once in edit mode ---
  useEffect(() => {
    if (!isReview && auditPlan && !initialized.current) {
      setSlots(Array.isArray(auditPlan.timetable) ? auditPlan.timetable : []);
      setNotes(auditPlan.notes || "");
      setRequirements(auditPlan.requirements || "");
      initialized.current = true;
    }
  }, [auditPlan, isReview]);

  // --- In review mode, always use auditPlan data directly ---
  const displaySlots = isReview ? (Array.isArray(auditPlan?.timetable) ? auditPlan.timetable : []) : slots;
  const displayNotes = isReview ? (auditPlan?.notes || "") : notes;
  const displayRequirements = isReview ? (auditPlan?.requirements || "") : requirements;

  // Determine if in review mode and can approve/decline
  const canReview = isReview && isMR && auditPlan?.status === "SUBMITTED";
  const isApproved = auditPlan?.status === 'APPROVED';

  const validateNewSlot = () => {
    const newErrors: { [key: string]: string } = {};
    if (!newSlot.from) newErrors.from = "Start time is required";
    if (!newSlot.to) newErrors.to = "End time is required";
    if (!newSlot.activity.trim()) newErrors.activity = "Activity is required";
    if (newSlot.participants.length === 0) newErrors.participants = "At least one participant is required";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleAddClick = () => {
    setAdding(true);
    setNewSlot({ from: "", to: "", activity: "", participants: [] });
    setErrors({});
  };

  const handleSave = () => {
    if (!validateNewSlot()) {
      toast.error("Please fill in all required fields");
      return;
    }
    setSlots([
      ...slots,
      {
        id: Math.random().toString(36).slice(2),
        ...newSlot,
      },
    ]);
    setAdding(false);
    setNewSlot({ from: "", to: "", activity: "", participants: [] });
    setErrors({});
    toast.success("Timetable slot added successfully");
  };

  const handleDelete = (id: string) => {
    setSlots(slots.filter((slot) => slot.id !== id));
    toast.success("Timetable slot deleted successfully");
  };

  const handleCancel = () => {
    setAdding(false);
    setNewSlot({ from: "", to: "", activity: "", participants: [] });
    setErrors({});
  };

  const handleParticipantChange = (value: string, checked: boolean) => {
    const updated = checked
      ? [...newSlot.participants, value]
      : newSlot.participants.filter((v) => v !== value);
    setNewSlot((s) => ({ ...s, participants: updated }));
    if (errors.participants && updated.length > 0) {
      setErrors((e) => ({ ...e, participants: "" }));
    }
  };

  // Save Plan handler
  const handleSavePlan = async () => {
    if (!accessToken) return;
    const auditId = Array.isArray(params.auditId) ? params.auditId[0] : (params.auditId ?? "") || "";
    setSaving(true);
    try {
      let plan;
      if (planId) {
        // Update existing plan
        plan = await updateAuditPlan(
          planId,
          {
            timetable: slots,
            notes,
            requirements,
          },
          accessToken
        );
      } else {
        // Create new plan (should be rare)
        plan = await createAuditPlan(
          auditId,
          {
            title: auditPlan?.title || "Audit Plan", // or compute as needed
            description: auditPlan?.description || "",
            objectives: auditPlan?.objectives || [],
            scope: auditPlan?.scope || [],
            criteria: auditPlan?.criteria || [],
            methods: auditPlan?.methods || [],
            notes,
            requirements,
            timetable: slots,
          },
          accessToken
        );
      }
      setSlots(plan.auditPlan?.timetable || []);
      setNotes(plan.auditPlan?.notes || "");
      setRequirements(plan.auditPlan?.requirements || "");
      setPlanId((plan.auditPlan || plan).id);
      toast.success("Audit plan saved successfully!");
    } catch (e: any) {
      toast.error(e?.message || "Failed to save audit plan");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm p-8 border border-gray-100 mb-12 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <h2 className="text-2xl font-semibold text-gray-800 flex items-center gap-3">
          <Users className="h-6 w-6 text-indigo-600" />
          Audit Timetable
        </h2>
        {/* Hide Add Slot button in review mode or if not editable */}
        {!canReview && (
          <Button
            onClick={handleAddClick}
            disabled={adding}
            className="bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-2 transition-colors px-4 py-2"
          >
            <Plus className="h-5 w-5" />
            Add Slot
          </Button>
        )}
      </div>

      {/* Timetable slots - render as read-only in review mode */}
      {displaySlots.length === 0 && !adding && (
        <div className="flex flex-col items-center justify-center py-16 text-gray-400 bg-gray-50 rounded-lg border border-gray-200">
          <Users className="h-16 w-16 mb-4 opacity-50" />
          <div className="text-lg font-medium mb-2">No Timetable Slots Yet</div>
          <div className="text-sm text-center max-w-md">
            Start by adding the first activity slot to organize your audit timetable.
          </div>
        </div>
      )}
      {/* Render slots as read-only in review mode */}
      {displaySlots.map((slot: TimetableSlot) => (
        <div key={slot.id} className="mb-4 p-4 rounded-lg border border-gray-200 bg-gray-50">
          <div className="flex items-center gap-4">
            <span className="font-semibold text-indigo-700">{slot.from} - {slot.to}</span>
            <span className="text-gray-700">{slot.activity}</span>
            <span className="text-gray-500 text-xs ml-auto">
              {slot.participants.map(getStaticLabel).join(", ")}
            </span>
            {/* Hide delete button in review mode */}
            {!isReview && (
              <Button variant="ghost" size="icon" onClick={() => handleDelete(slot.id)}>
                <Trash2 className="h-4 w-4 text-red-500" />
              </Button>
            )}
          </div>
        </div>
      ))}

      {/* Hide add/edit UI in review mode */}
      {!canReview && adding && (
        <div className="mb-6 p-4 rounded-lg border border-indigo-200 bg-indigo-50">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="flex flex-col gap-2">
              <label className="font-medium text-gray-700 flex items-center gap-2">
                From <span className="text-red-500">*</span>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info className="h-4 w-4 text-gray-400 cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent>Select the start time for this activity.</TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </label>
              <Input
                type="time"
                value={newSlot.from}
                onChange={(e) => {
                  setNewSlot((s) => ({ ...s, from: e.target.value }));
                  if (errors.from) setErrors((e) => ({ ...e, from: "" }));
                }}
                className={`w-32 ${errors.from ? "border-red-500" : ""}`}
                aria-invalid={!!errors.from}
                aria-describedby={errors.from ? "from-error" : undefined}
              />
              {errors.from && (
                <p id="from-error" className="text-red-500 text-sm">{errors.from}</p>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <label className="font-medium text-gray-700 flex items-center gap-2">
                To <span className="text-red-500">*</span>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info className="h-4 w-4 text-gray-400 cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent>Select the end time for this activity.</TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </label>
              <Input
                type="time"
                value={newSlot.to}
                onChange={(e) => {
                  setNewSlot((s) => ({ ...s, to: e.target.value }));
                  if (errors.to) setErrors((e) => ({ ...e, to: "" }));
                }}
                className={`w-32 ${errors.to ? "border-red-500" : ""}`}
                aria-invalid={!!errors.to}
                aria-describedby={errors.to ? "to-error" : undefined}
              />
              {errors.to && <p id="to-error" className="text-red-500 text-sm">{errors.to}</p>}
            </div>

            <div className="flex flex-col gap-2">
              <label className="font-medium text-gray-700 flex items-center gap-2">
                Activity <span className="text-red-500">*</span>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info className="h-4 w-4 text-gray-400 cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent>Describe the activity for this time slot.</TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </label>
              <Input
                placeholder="Enter activity description"
                value={newSlot.activity}
                onChange={(e) => {
                  setNewSlot((s) => ({ ...s, activity: e.target.value }));
                  if (errors.activity) setErrors((e) => ({ ...e, activity: "" }));
                }}
                className={`w-full ${errors.activity ? "border-red-500" : ""}`}
                maxLength={200}
                aria-invalid={!!errors.activity}
                aria-describedby={errors.activity ? "activity-error" : undefined}
              />
              <p className="text-sm text-gray-400">{newSlot.activity.length}/200 characters</p>
              {errors.activity && (
                <p id="activity-error" className="text-red-500 text-sm">{errors.activity}</p>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <label className="font-medium text-gray-700 flex items-center gap-2">
                Participants <span className="text-red-500">*</span>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info className="h-4 w-4 text-gray-400 cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent>Select participants or roles for this activity.</TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </label>
              <Select>
                <SelectTrigger
                  className={`w-full min-h-[40px] ${errors.participants ? "border-red-500" : ""}`}
                  aria-invalid={!!errors.participants}
                  aria-describedby={errors.participants ? "participants-error" : undefined}
                >
                  <SelectValue
                    placeholder={
                      newSlot.participants.length === 0
                        ? "Select participants"
                        : `${newSlot.participants.length} selected`
                    }
                  />
                </SelectTrigger>
                <SelectContent className="max-h-64 overflow-y-auto">
                  <div className="border-b border-gray-200 pb-2 mb-2">
                    <h4 className="text-sm font-medium text-gray-600 px-3 py-1">Roles & Groups</h4>
                    {STATIC_PARTICIPANT_OPTIONS.map((opt) => (
                      <div key={opt.value} className="flex items-center px-3 py-2 hover:bg-gray-100">
                        <Checkbox
                          id={`role-${opt.value}`}
                          checked={newSlot.participants.includes(opt.value)}
                          onCheckedChange={(checked) =>
                            handleParticipantChange(opt.value, checked as boolean)
                          }
                          className="mr-2"
                        />
                        <label
                          htmlFor={`role-${opt.value}`}
                          className="text-sm text-gray-700 cursor-pointer"
                        >
                          {opt.label}
                        </label>
                      </div>
                    ))}
                  </div>
                  <div>
                    <h4 className="text-sm font-medium text-gray-600 px-3 py-1">Team Members</h4>
                    {team.map((tm) => (
                      <div key={tm.user.id} className="flex items-center px-3 py-2 hover:bg-gray-100">
                        <Checkbox
                          id={`member-${tm.user.id}`}
                          checked={newSlot.participants.includes(tm.user.id)}
                          onCheckedChange={(checked) =>
                            handleParticipantChange(tm.user.id, checked as boolean)
                          }
                          className="mr-2"
                        />
                        <label
                          htmlFor={`member-${tm.user.id}`}
                          className="text-sm text-gray-700 cursor-pointer"
                        >
                          {tm.user.firstName} {tm.user.lastName}
                        </label>
                      </div>
                    ))}
                  </div>
                </SelectContent>
              </Select>
              <p className="text-sm text-gray-400 mt-1">
                Selected: {newSlot.participants.length} participant(s)
              </p>
              {errors.participants && (
                <p id="participants-error" className="text-red-500 text-sm">{errors.participants}</p>
              )}
            </div>
          </div>
          <div className="flex gap-4 mt-8 justify-end">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    onClick={handleCancel}
                    className="border-gray-300 hover:bg-gray-100 px-4 py-2"
                    aria-label="Cancel adding slot"
                  >
                    <X className="h-5 w-5 mr-2" />
                    Cancel
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Cancel</TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="default"
                    onClick={handleSave}
                    disabled={!(newSlot.from && newSlot.to && newSlot.activity && newSlot.participants.length)}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2"
                    aria-label="Save slot"
                  >
                    <Save className="h-5 w-5 mr-2" />
                    Save Slot
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Save slot</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        </div>
      )}

      <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-8">
        <NotesSection value={displayNotes} onChange={setNotes} maxLength={1000} />
        <RequirementsSection value={displayRequirements} onChange={setRequirements} maxLength={1000} />
      </div>

      {/* Render Save/Commit buttons only if not in review mode (not MR reviewing) and not approved */}
      {!canReview && !isApproved && (
        <div className="mt-8 flex justify-end gap-4">
          <Button
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 font-semibold"
            disabled={displaySlots.length === 0 || !displayNotes.trim() || !displayRequirements.trim() || saving}
            onClick={handleSavePlan}
          >
            {saving ? <Loader2 className="h-5 w-5 animate-spin mr-2" /> : null}
            Save Plan
          </Button>
          <Button
            className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 font-semibold"
            disabled={displaySlots.length === 0 || !displayNotes.trim() || !displayRequirements.trim() || !planId || committing}
            onClick={async () => {
              if (!planId || !accessToken) return;
              setCommitting(true);
              try {
                await submitAuditPlanForApproval(planId, accessToken);
                toast.success("Timetable committed for approval!");
              } catch (e: any) {
                toast.error(e?.message || "Failed to commit for approval");
              } finally {
                setCommitting(false);
              }
            }}
          >
            {committing ? <Loader2 className="h-5 w-5 animate-spin mr-2" /> : null}
            Commit for Approval
          </Button>
        </div>
      )}

      {/* Approve/Decline buttons for MR in review mode */}
      {canReview && (
        <div className="flex justify-end gap-4 mt-8">
          <Button
            variant="outline"
            onClick={async () => {
              if (!planId || !accessToken) return;
              try {
                await rejectAuditPlan(planId, accessToken, "");
                toast.success("Plan rejected");
                router.push("/mr");
              } catch (e: any) {
                toast.error(e?.message || "Failed to reject plan");
              }
            }}
          >
            Decline
          </Button>
          <Button
            className="bg-green-600 text-white"
            onClick={async () => {
              if (!planId || !accessToken) return;
              try {
                await approveAuditPlan(planId, accessToken);
                toast.success("Plan approved");
                router.push("/mr");
              } catch (e: any) {
                toast.error(e?.message || "Failed to approve plan");
              }
            }}
          >
            Approve
          </Button>
        </div>
      )}
    </div>
  );
}

export default TimetableEditor;