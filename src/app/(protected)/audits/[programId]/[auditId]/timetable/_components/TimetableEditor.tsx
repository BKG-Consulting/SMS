  // Handler for resubmitting a rejected plan

  // Handler for resubmitting a rejected plan
// (Move this inside ImprovedTimetableEditor below, after other handlers)
// Add missing interfaces and TimePicker component
interface TimePickerProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string;
  className?: string;
}

interface QuickAddFormProps {
  onSave: (activity: TimetableSlot) => void;
  onCancel: () => void;
  team: TeamMember[];
}

// Time picker component with better UX
const TimePicker: React.FC<TimePickerProps> = ({ value, onChange, placeholder, error, className = "" }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTime, setSearchTime] = useState('');
  // Generate time options (every 15 minutes)
  const timeOptions: string[] = [];
  for (let hour = 0; hour < 24; hour++) {
    for (let minute = 0; minute < 60; minute += 15) {
      const timeString = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
      timeOptions.push(timeString);
    }
  }
  const filteredOptions = timeOptions.filter(time => 
    time.includes(searchTime) || time.replace(':', '').includes(searchTime.replace(':', ''))
  );
  return (
    <div className="relative">
      <div 
        className={`flex items-center justify-between px-3 py-2 border rounded-lg cursor-pointer bg-white hover:bg-gray-50 ${error ? 'border-red-500' : 'border-gray-300'} ${className}`}
        onClick={() => setIsOpen(!isOpen)}
      >
        <span className={value ? 'text-gray-900' : 'text-gray-500'}>
          {value || placeholder}
        </span>
        <Clock className="h-4 w-4 text-gray-400" />
      </div>
      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg">
          <div className="p-2 border-b">
            <Input
              placeholder="Search time or type (e.g., 930, 14:30)"
              value={searchTime}
              onChange={(e) => setSearchTime(e.target.value)}
              className="h-8"
              autoFocus
            />
          </div>
          <div className="max-h-48 overflow-y-auto">
            {filteredOptions.slice(0, 20).map((time) => (
              <button
                key={time}
                className="w-full px-3 py-2 text-left hover:bg-gray-100 flex items-center justify-between"
                onClick={() => {
                  onChange(time);
                  setIsOpen(false);
                  setSearchTime('');
                }}
              >
                <span>{time}</span>
                {value === time && <Check className="h-4 w-4 text-green-600" />}
              </button>
            ))}
            {filteredOptions.length === 0 && (
              <div className="px-3 py-2 text-gray-500">No matching times</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
import React, { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { 
  Plus, 
  Trash2, 
  Save, 
  X, 
  Info, 
  Clock, 
  Loader2, 
  Calendar, 
  Activity,
  ChevronDown,
  ChevronUp,
  Check,
  Search,
  Users
} from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { useAuthStore } from '@/store/authStore';
import { submitAuditPlanForApproval, updateAuditPlan } from '@/api/auditService';
import { toast } from 'react-hot-toast';

// Type/interface declarations (restore if missing)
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
}

interface TimePickerProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string;
  className?: string;
}

interface ParticipantsSelectorProps {
  team: TeamMember[];
  selected: string[];
  onChange: (selected: string[]) => void;
  error?: string;
}

interface FloatingAddButtonProps {
  onClick: () => void;
  disabled?: boolean;
}



// Improved participants selector
const ParticipantsSelector: React.FC<ParticipantsSelectorProps> = ({ team = [], selected = [], onChange, error }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  
  const STATIC_PARTICIPANT_OPTIONS = [
    { value: "ALL", label: "All" },
    { value: "AUDITORS", label: "Auditors" },
    { value: "AUDITEE_MANAGEMENT", label: "Auditee Management" },
    { value: "PROCESS_OWNER", label: "Process Owner" },
    { value: "STAFF", label: "Staff" },
  ];
  
  const allOptions = [
    ...STATIC_PARTICIPANT_OPTIONS,
    ...team.map(tm => ({
      value: tm.user.id,
      label: `${tm.user.firstName} ${tm.user.lastName}`,
      type: 'person'
    }))
  ];
  
  const filteredOptions = allOptions.filter(option =>
    option.label.toLowerCase().includes(search.toLowerCase())
  );
  
  const handleToggle = (value: string) => {
    const newSelected = selected.includes(value)
      ? selected.filter(v => v !== value)
      : [...selected, value];
    onChange(newSelected);
  };
  
  const selectedLabels = selected.map(value => {
    const option = allOptions.find(opt => opt.value === value);
    return option ? option.label : value;
  });
  
  return (
    <div className="relative">
      <div 
        className={`flex items-center justify-between px-3 py-2 border rounded-lg cursor-pointer bg-white hover:bg-gray-50 min-h-[40px] ${error ? 'border-red-500' : 'border-gray-300'}`}
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className="flex-1 flex flex-wrap gap-1">
          {selected.length === 0 ? (
            <span className="text-gray-500">Select participants</span>
          ) : selected.length <= 3 ? (
            selectedLabels.map((label, index) => (
              <Badge key={index} variant="secondary" className="text-xs">
                {label}
              </Badge>
            ))
          ) : (
            <span className="text-gray-900">{selected.length} participants selected</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-gray-400" />
          {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </div>
      </div>
      
      {isOpen && (
        <div className="absolute z-50 w-full bottom-full mb-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-96">
          <div className="p-3 border-b">
            <div className="relative">
              <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search participants..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 h-8"
                autoFocus
              />
            </div>
          </div>
          
          {/* Team Members Section - Show First */}
          {filteredOptions.some(opt => 'type' in opt && opt.type === 'person') && (
            <div className="p-3 border-b bg-blue-50">
              <div className="text-xs font-medium text-blue-700 mb-2">TEAM MEMBERS</div>
              <div className="max-h-32 overflow-y-auto">
                {filteredOptions.filter(opt => 'type' in opt && opt.type === 'person').map((option) => (
                  <label
                    key={option.value}
                    className="flex items-center px-2 py-1 hover:bg-blue-100 rounded cursor-pointer"
                  >
                    <Checkbox
                      checked={selected.includes(option.value)}
                      onChange={() => handleToggle(option.value)}
                      className="mr-2"
                    />
                    <span className="text-sm text-blue-900">{option.label}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
          
          {/* Roles & Groups Section */}
          <div className="max-h-48 overflow-y-auto">
            <div className="p-3">
              <div className="text-xs font-medium text-gray-500 mb-2">ROLES & GROUPS</div>
              {filteredOptions.filter(opt => !('type' in opt) || opt.type !== 'person').map((option) => (
                <label
                  key={option.value}
                  className="flex items-center px-2 py-2 hover:bg-gray-50 rounded cursor-pointer"
                >
                  <Checkbox
                    checked={selected.includes(option.value)}
                    onChange={() => handleToggle(option.value)}
                    className="mr-3"
                  />
                  <span className="text-sm">{option.label}</span>
                </label>
              ))}
            </div>
          </div>
          
          <div className="p-2 border-t bg-gray-50 flex justify-between items-center">
            <span className="text-xs text-gray-500">{selected.length} selected</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsOpen(false)}
              className="h-6 text-xs"
            >
              Done
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

// Floating Add Button
const FloatingAddButton: React.FC<FloatingAddButtonProps> = ({ onClick, disabled }) => (
  <div className="fixed bottom-8 right-8 z-40">
    <Button
      onClick={onClick}
      disabled={disabled}
      className="h-14 w-14 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-center"
    >
      <Plus className="h-6 w-6" />
    </Button>
  </div>
);

// Quick add form that appears inline
const QuickAddForm: React.FC<QuickAddFormProps> = ({ onSave, onCancel, team = [] }) => {
  const [formData, setFormData] = useState({
    from: '',
    to: '',
    activity: '',
    participants: [] as string[]
  });
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const formRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    if (formRef.current) {
      formRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, []);
  
  const validateForm = () => {
    const newErrors: { [key: string]: string } = {};
    if (!formData.from) newErrors.from = "Start time is required";
    if (!formData.to) newErrors.to = "End time is required";
    if (!formData.activity.trim()) newErrors.activity = "Activity is required";
    if (formData.participants.length === 0) newErrors.participants = "At least one participant is required";
    
    // Validate time order
    if (formData.from && formData.to && formData.from >= formData.to) {
      newErrors.to = "End time must be after start time";
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };
  
  const handleSubmit = () => {
    if (validateForm()) {
      onSave({
        id: Math.random().toString(36).slice(2),
        ...formData
      });
    }
  };
  
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onCancel();
    }
  };
  
  return (
    <div ref={formRef} className="mb-6 p-6 rounded-xl border-2 border-indigo-200 bg-gradient-to-r from-indigo-50 to-blue-50 animate-in slide-in-from-top duration-300" onKeyDown={handleKeyDown}>
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-indigo-900 mb-1">Add New Activity</h3>
        <p className="text-sm text-indigo-700">Define the activity details and participants</p>
      </div>
      
      <div className="space-y-4">
        {/* Time inputs in a row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="font-medium text-gray-700 text-sm">
              Start Time <span className="text-red-500">*</span>
            </label>
            <TimePicker
              value={formData.from}
              onChange={(value) => {
                setFormData(prev => ({ ...prev, from: value }));
                if (errors.from) setErrors(prev => ({ ...prev, from: '' }));
              }}
              placeholder="Select start time"
              error={errors.from}
            />
            {errors.from && <p className="text-red-500 text-xs">{errors.from}</p>}
          </div>
          
          <div className="space-y-2">
            <label className="font-medium text-gray-700 text-sm">
              End Time <span className="text-red-500">*</span>
            </label>
            <TimePicker
              value={formData.to}
              onChange={(value) => {
                setFormData(prev => ({ ...prev, to: value }));
                if (errors.to) setErrors(prev => ({ ...prev, to: '' }));
              }}
              placeholder="Select end time"
              error={errors.to}
            />
            {errors.to && <p className="text-red-500 text-xs">{errors.to}</p>}
          </div>
        </div>
        
        {/* Activity input */}
        <div className="space-y-2">
          <label className="font-medium text-gray-700 text-sm">
            Activity Description <span className="text-red-500">*</span>
          </label>
          <Input
            placeholder="e.g., Opening meeting, Document review, Process walkthrough"
            value={formData.activity}
            onChange={(e) => {
              setFormData(prev => ({ ...prev, activity: e.target.value }));
              if (errors.activity) setErrors(prev => ({ ...prev, activity: '' }));
            }}
            className={errors.activity ? 'border-red-500' : ''}
            maxLength={200}
          />
          <div className="flex justify-between items-center">
            {errors.activity && <p className="text-red-500 text-xs">{errors.activity}</p>}
            <p className="text-xs text-gray-500 ml-auto">{formData.activity.length}/200</p>
          </div>
        </div>
        
        {/* Participants selector */}
        <div className="space-y-2">
          <label className="font-medium text-gray-700 text-sm">
            Participants <span className="text-red-500">*</span>
          </label>
          <ParticipantsSelector
            team={team}
            selected={formData.participants}
            onChange={(participants) => {
              setFormData(prev => ({ ...prev, participants }));
              if (errors.participants) setErrors(prev => ({ ...prev, participants: '' }));
            }}
            error={errors.participants}
          />
          {errors.participants && <p className="text-red-500 text-xs">{errors.participants}</p>}
        </div>
      </div>
      
      {/* Action buttons */}
      <div className="flex gap-3 mt-6 justify-end">
        <Button
          variant="outline"
          onClick={onCancel}
          className="px-6"
        >
          <X className="h-4 w-4 mr-2" />
          Cancel
        </Button>
        <Button
          onClick={handleSubmit}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-6"
        >
          <Save className="h-4 w-4 mr-2" />
          Add Activity
        </Button>
      </div>
    </div>
  );
};

// Main component
interface ImprovedTimetableEditorProps {
  team: TeamMember[];
  auditPlan?: any;
  planId?: string;
  auditDates?: { from?: string; to?: string };
  notificationDate?: string | null;
  isReview?: boolean;
  isMR?: boolean;
  userId?: string;
  router?: any;
  params?: { programId: string; auditId: string };
}

function ImprovedTimetableEditor({ 
  team, 
  auditPlan, 
  planId: initialPlanId, 
  auditDates, 
  notificationDate, 
  isReview, 
  isMR, 
  userId, 
  router,
  params,
}: ImprovedTimetableEditorProps) {
  const [slots, setSlots] = useState<TimetableSlot[]>([]);
  const [adding, setAdding] = useState(false);
  const [notes, setNotes] = useState('');
  const [requirements, setRequirements] = useState('');
  const [committing, setCommitting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [planId, setPlanId] = useState<string | undefined>(initialPlanId);
  const initialized = useRef(false);
  const { accessToken } = useAuthStore();

  // --- Sync state from auditPlan only once in edit mode ---
  useEffect(() => {
    if (!isReview && auditPlan && !initialized.current) {
      setSlots(Array.isArray(auditPlan.timetable) ? auditPlan.timetable : []);
      setNotes(auditPlan.notes || "");
      setRequirements(auditPlan.requirements || "");
      initialized.current = true;
    }
  }, [auditPlan, isReview]);

  // --- Sync state from auditPlan in review mode ---
  useEffect(() => {
    if (isReview && auditPlan) {
      setSlots(Array.isArray(auditPlan.timetable) ? auditPlan.timetable : []);
      setNotes(auditPlan.notes || "");
      setRequirements(auditPlan.requirements || "");
    }
  }, [auditPlan, isReview]);
  
  const handleAddActivity = (newActivity: TimetableSlot) => {
    setSlots(prev => [...prev, newActivity]);
    setAdding(false);
  };
  
  const handleDeleteActivity = (id: string) => {
    setSlots(prev => prev.filter(slot => slot.id !== id));
  };

  const handleSavePlan = async () => {
    if (!auditPlan?.id || !accessToken) return;
    
    setSaving(true);
    try {
      const plan = await updateAuditPlan(
        auditPlan.id,
        {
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
      setSlots(plan.auditPlan?.timetable || []);
      setNotes(plan.auditPlan?.notes || "");
      setRequirements(plan.auditPlan?.requirements || "");
      setPlanId((plan.auditPlan || plan).id);
      toast.success("Audit plan saved successfully!");
      
      // If timetable is complete, automatically redirect to print page for review and submission
      if (slots.length > 0 && router && params) {
        const auditId = params.auditId;
        const programId = params.programId;
        const planId = (plan.auditPlan || plan).id;
        toast.success("Timetable complete! Redirecting to review and submit for approval.");
        setTimeout(() => {
          router.push(`/audits/${programId}/${auditId}/timetable/audit-plan-print?planId=${planId}`);
        }, 1500);
      }
    } catch (e: any) {
      toast.error(e?.message || "Failed to save audit plan");
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitForApproval = async () => {
    if (!planId || !accessToken) return;
    setCommitting(true);
    try {
      await submitAuditPlanForApproval(planId, accessToken);
      toast.success("Audit plan submitted for approval!");
      
      // Automatically route to audit plan view page
      if (router && params) {
        const auditId = params.auditId;
        const programId = params.programId;
        router.push(`/audits/${programId}/${auditId}/timetable/audit-plan-print?planId=${planId}`);
      }
    } catch (e: any) {
      toast.error(e?.message || "Failed to submit audit plan");
    } finally {
      setCommitting(false);
    }
  };
  
  const getParticipantDisplayName = (participantId: string) => {
    const STATIC_OPTIONS = [
      { value: "ALL", label: "All" },
      { value: "AUDITORS", label: "Auditors" },
      { value: "AUDITEE_MANAGEMENT", label: "Auditee Management" },
      { value: "PROCESS_OWNER", label: "Process Owner" },
      { value: "STAFF", label: "Staff" },
    ];
    const staticOption = STATIC_OPTIONS.find(opt => opt.value === participantId);
    if (staticOption) return staticOption.label;
    const teamMember = team.find(tm => tm.user.id === participantId);
    if (teamMember) return `${teamMember.user.firstName} ${teamMember.user.lastName}`;
    return participantId;
  };

  // Handler for resubmitting a rejected plan
  const handleResubmit = async () => {
    if (!auditPlan?.id || !accessToken) return;
    setSaving(true);
    try {
      // Save changes first
      await updateAuditPlan(
        auditPlan.id,
        {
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
      // Then resubmit
      await submitAuditPlanForApproval(auditPlan.id, accessToken);
      toast.success("Audit plan resubmitted for approval!");
      if (router) {
        router.refresh();
      }
    } catch (e: any) {
      toast.error(e?.message || "Failed to resubmit audit plan");
    } finally {
      setSaving(false);
    }
  };
  
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden min-h-screen">
      {/* Header */}
      <div className="flex items-center justify-between p-6 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
            <Calendar className="h-5 w-5 text-blue-600" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Audit Timetable</h2>
            <p className="text-sm text-gray-500">
              {slots.length > 0 ? `${slots.length} activities scheduled` : 'No activities scheduled yet'}
            </p>
          </div>
        </div>
        
        {/* Timetable completion indicator */}
        {slots.length > 0 && (
          <div className="flex items-center gap-2 px-3 py-1 bg-green-50 border border-green-200 rounded-full">
            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
            <span className="text-sm font-medium text-green-700">Timetable Complete</span>
          </div>
        )}
        
        <div className="flex items-center gap-2">
          {!isReview && (
            <div className="md:flex items-center gap-3">
              {auditPlan?.status && auditPlan?.status !== 'DRAFT' && (
                <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                  <Check className="h-3 w-3 mr-1" />
                  {auditPlan.status === 'SUBMITTED' ? 'Submitted' : 'Saved'}
                </Badge>
              )}
              <Button
                onClick={() => setAdding(true)}
                disabled={adding || (auditPlan?.status && auditPlan?.status !== 'DRAFT')}
                className="bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Plus className="h-5 w-5" />
                Add Activity
              </Button>
            </div>
          )}
        </div>
      </div>
      
      <div className="p-8 pb-24">
        {/* Quick add form */}
        {adding && !isReview && (
          <QuickAddForm
            onSave={handleAddActivity}
            onCancel={() => setAdding(false)}
            team={team}
          />
        )}
        
        {/* Empty state */}
        {slots.length === 0 && !adding && (
          <div className="flex flex-col items-center justify-center py-16 text-gray-400 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
            <div className="p-4 bg-gray-100 rounded-full mb-4">
              <Activity className="h-12 w-12 opacity-50" />
            </div>
            <div className="text-xl font-semibold mb-2">No Activities Scheduled</div>
            <div className="text-sm text-center max-w-md mb-6">
              Start by adding the first activity to organize your audit timetable and ensure all participants are properly coordinated.
            </div>
            {!isReview && (
              <Button
                onClick={() => setAdding(true)}
                className="bg-indigo-600 hover:bg-indigo-700 text-white"
              >
                <Plus className="h-5 w-5 mr-2" />
                Add First Activity
              </Button>
            )}
          </div>
        )}
        
        {/* Activity slots - Tabular format */}
        {slots.length > 0 && (
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden print:border-0 print:shadow-none">
            {/* Table Header */}
            <div className="bg-gradient-to-r from-indigo-50 to-blue-50 border-b border-gray-200 print:bg-gray-100">
              <div className="grid grid-cols-12 gap-4 px-6 py-4 font-semibold text-gray-700 text-sm">
                <div className="col-span-1 text-center">#</div>
                <div className="col-span-2">Time</div>
                <div className="col-span-5">Activity</div>
                <div className="col-span-3">Participants</div>
                {!isReview && <div className="col-span-1 text-center">Actions</div>}
              </div>
            </div>
            
            {/* Table Body */}
            <div className="divide-y divide-gray-100">
              {slots.map((slot, index) => (
                <div key={slot.id} className="hover:bg-gray-50 transition-colors duration-150 print:hover:bg-transparent">
                  <div className="grid grid-cols-12 gap-4 px-6 py-4 items-center">
                    {/* Activity Number */}
                    <div className="col-span-1 text-center">
                      <div className="w-8 h-8 bg-indigo-100 text-indigo-700 rounded-full flex items-center justify-center text-sm font-semibold print:bg-gray-200">
                        {index + 1}
                      </div>
                    </div>
                    
                    {/* Time */}
                    <div className="col-span-2">
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-indigo-600 print:text-gray-600" />
                        <div className="text-sm font-medium text-gray-900">
                          <div className="font-semibold">{slot.from}</div>
                          <div className="text-gray-500">to {slot.to}</div>
                        </div>
                      </div>
                    </div>
                    
                    {/* Activity Description */}
                    <div className="col-span-5">
                      <div className="text-sm text-gray-900 font-medium leading-relaxed">
                        {slot.activity}
                      </div>
                    </div>
                    
                    {/* Participants */}
                    <div className="col-span-3">
                      <div className="flex flex-wrap gap-1">
                        {slot.participants.slice(0, 3).map((participant) => (
                          <Badge 
                            key={participant} 
                            variant="outline" 
                            className="text-xs bg-white border-gray-200 text-gray-700 print:bg-gray-100 print:border-gray-300"
                          >
                            {getParticipantDisplayName(participant)}
                          </Badge>
                        ))}
                        {slot.participants.length > 3 && (
                          <Badge 
                            variant="outline" 
                            className="text-xs bg-gray-100 border-gray-200 text-gray-600 print:bg-gray-200"
                          >
                            +{slot.participants.length - 3} more
                          </Badge>
                        )}
                      </div>
                    </div>
                    
                    {/* Actions */}
                    {!isReview && auditPlan?.status === 'DRAFT' && (
                      <div className="col-span-1 text-center">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          onClick={() => handleDeleteActivity(slot.id)}
                          className="text-red-500 hover:text-red-700 hover:bg-red-50 rounded-full shrink-0 print:hidden"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                    {!isReview && auditPlan?.status && auditPlan?.status !== 'DRAFT' && (
                      <div className="col-span-1 text-center">
                        <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center print:hidden">
                          <Check className="h-3 w-3 text-green-600" />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
            
            {/* Table Footer */}
            <div className="bg-gray-50 border-t border-gray-200 px-6 py-3 print:bg-gray-100">
              <div className="flex justify-between items-center text-sm text-gray-600">
                <span>Total Activities: {slots.length}</span>
                <span className="print:hidden">
                  {slots.length > 0 && (
                    <span className="text-indigo-600 font-medium">
                      Schedule ready for review
                    </span>
                  )}
                </span>
              </div>
            </div>
          </div>
        )}
        
        {/* Notes and Requirements sections */}
        {slots.length > 0 && (
          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-2">
              <label className="font-medium text-gray-700">Notes</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add any additional notes or special instructions..."
                className="w-full p-4 border border-gray-300 rounded-lg min-h-32 resize-y"
                maxLength={1000}
                readOnly={isReview}
              />
              <p className="text-xs text-gray-500">{notes.length}/1000</p>
            </div>
            <div className="space-y-2">
              <label className="font-medium text-gray-700">Requirements</label>
              <textarea
                value={requirements}
                onChange={(e) => setRequirements(e.target.value)}
                placeholder="List any specific requirements or preparations needed..."
                className="w-full p-4 border border-gray-300 rounded-lg min-h-32 resize-y"
                maxLength={1000}
                readOnly={isReview}
              />
              <p className="text-xs text-gray-500">{requirements.length}/1000</p>
            </div>
          </div>
        )}
        
        {/* Action buttons and status banners */}
        {!isReview && slots.length > 0 && (
          <div className="mt-8 pt-6 border-t border-gray-200">
            {/* Show Save/Submit for DRAFT, Save/Resubmit for REJECTED */}
            {(auditPlan?.status === 'DRAFT' || auditPlan?.status === 'REJECTED') && (
              <div className="flex justify-end gap-4">
                <Button
                  onClick={handleSavePlan}
                  disabled={saving}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 font-semibold"
                >
                  {saving ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" />
                      Save Plan
                    </>
                  )}
                </Button>
                {auditPlan?.status === 'DRAFT' && (
                  <Button
                    onClick={handleSubmitForApproval}
                    disabled={committing || slots.length === 0}
                    className="bg-green-600 hover:bg-green-700 text-white px-8 py-3 font-semibold"
                  >
                    {committing ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      <>
                        <Calendar className="mr-2 h-4 w-4" />
                        Commit for Approval
                      </>
                    )}
                  </Button>
                )}
                {auditPlan?.status === 'REJECTED' && (
                  <Button
                    onClick={handleResubmit}
                    disabled={saving || committing || slots.length === 0}
                    className="bg-green-600 hover:bg-green-700 text-white px-8 py-3 font-semibold"
                  >
                    {saving || committing ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Resubmitting...
                      </>
                    ) : (
                      <>
                        <Calendar className="mr-2 h-4 w-4" />
                        Resubmit for Approval
                      </>
                    )}
                  </Button>
                )}
              </div>
            )}
            {/* Show status banner only for SUBMITTED or APPROVED */}
            {(auditPlan?.status === 'SUBMITTED' || auditPlan?.status === 'APPROVED') && (
              <div className="flex justify-center">
                <div className="bg-green-50 border border-green-200 rounded-lg px-6 py-4 flex items-center gap-3">
                  <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                    <Check className="h-5 w-5 text-green-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-green-900">
                      {auditPlan.status === 'SUBMITTED' ? 'Plan Submitted for Approval' : 'Plan Approved'}
                    </h3>
                    <p className="text-sm text-green-700">
                      {auditPlan.status === 'SUBMITTED' ? 'Your audit plan has been submitted and is awaiting approval.' :
                       'Your audit plan has been approved and is ready for execution.'}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      
      {/* Floating add button for mobile/better accessibility */}
      {!isReview && (
        <FloatingAddButton 
          onClick={() => setAdding(true)}
          disabled={adding}
        />
      )}
    </div>
  );
}

export default ImprovedTimetableEditor;