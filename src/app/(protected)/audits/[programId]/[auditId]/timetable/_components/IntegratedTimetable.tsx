import React, { useState, useEffect } from 'react';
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
import { toast } from 'sonner';
import { useAuthStore } from '@/store/authStore';
import { updateAuditPlan, submitAuditPlanForApproval } from '@/api/auditService';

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

interface QuickAddFormProps {
  onSave: (activity: TimetableSlot) => void;
  onCancel: () => void;
  team: TeamMember[];
}

// Time picker component
const TimePicker: React.FC<TimePickerProps> = ({ value, onChange, placeholder, error, className = "" }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTime, setSearchTime] = useState('');
  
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

// Participants selector component
const ParticipantsSelector: React.FC<ParticipantsSelectorProps> = ({ team = [], selected = [], onChange, error }) => {
  const [isOpen, setIsOpen] = useState(false);

  const handleToggle = (value: string) => {
    const newSelected = selected.includes(value)
      ? selected.filter(item => item !== value)
      : [...selected, value];
    onChange(newSelected);
  };

  const handleSelectAll = () => {
    const allOptions = [
      ...team.map(member => member.user.id),
      'AUDITORS', 'STAFF', 'AUDITEE_MANAGEMENT', 'PROCESS_OWNER'
    ];
    onChange(allOptions);
  };

  const handleSelectNone = () => {
    onChange([]);
  };

  const getDisplayName = (participantId: string) => {
    if (['AUDITORS', 'STAFF', 'AUDITEE_MANAGEMENT', 'PROCESS_OWNER'].includes(participantId)) {
      return participantId.replace(/_/g, ' ');
    }
    
    const teamMember = team.find(member => member.user.id === participantId);
    if (teamMember) {
      return `${teamMember.user.firstName} ${teamMember.user.lastName}`;
    }
    
    return participantId;
  };

  const selectedDisplay = selected.length > 0 
    ? selected.slice(0, 2).map(getDisplayName).join(', ') + (selected.length > 2 ? ` +${selected.length - 2} more` : '')
    : 'Select participants...';

  const allOptions = [
    ...team.map(member => member.user.id),
    'AUDITORS', 'STAFF', 'AUDITEE_MANAGEMENT', 'PROCESS_OWNER'
  ];
  const isAllSelected = allOptions.length > 0 && selected.length === allOptions.length;
  const isPartiallySelected = selected.length > 0 && selected.length < allOptions.length;

  return (
    <div className="relative">
      <div 
        className={`flex items-center justify-between px-3 py-2 border rounded-lg cursor-pointer bg-white hover:bg-gray-50 ${error ? 'border-red-500' : 'border-gray-300'}`}
        onClick={() => setIsOpen(!isOpen)}
      >
        <span className={selected.length > 0 ? 'text-gray-900' : 'text-gray-500'}>
          {selectedDisplay}
        </span>
        <ChevronDown className={`h-4 w-4 text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </div>
      
      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg">
          <div className="p-3 border-b bg-gray-50">
            <div className="text-sm font-medium text-gray-700 mb-2">Select Participants</div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleSelectAll}
                className="text-xs h-7 px-2"
              >
                Select All
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleSelectNone}
                className="text-xs h-7 px-2"
              >
                Clear All
              </Button>
            </div>
          </div>
          
          <div className="max-h-64 overflow-y-auto">
            {/* Team Members Section */}
            {team.length > 0 && (
              <div className="p-3 border-b">
                <div className="text-xs font-medium text-gray-600 mb-2 uppercase tracking-wide">
                  Team Members ({team.length})
                </div>
                <div className="space-y-1">
                  {team.map((member) => (
                    <label key={member.user.id} className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selected.includes(member.user.id)}
                        onChange={() => handleToggle(member.user.id)}
                        className="rounded border-gray-300"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-gray-900">
                          {member.user.firstName} {member.user.lastName}
                        </div>
                        <div className="text-xs text-gray-500">
                          {member.role.replace(/_/g, ' ')}
                        </div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            )}
            
            {/* Role Groups Section */}
            <div className="p-3">
              <div className="text-xs font-medium text-gray-600 mb-2 uppercase tracking-wide">
                Role Groups
              </div>
              <div className="space-y-1">
                {['AUDITORS', 'STAFF', 'AUDITEE_MANAGEMENT', 'PROCESS_OWNER'].map((role) => (
                  <label key={role} className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selected.includes(role)}
                      onChange={() => handleToggle(role)}
                      className="rounded border-gray-300"
                    />
                    <div className="flex-1">
                      <div className="text-sm font-medium text-gray-900">
                        {role.replace(/_/g, ' ')}
                      </div>
                      <div className="text-xs text-gray-500">
                        All {role.replace(/_/g, ' ').toLowerCase()}
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          </div>
          
          {/* Summary Footer */}
          <div className="p-3 border-t bg-gray-50">
            <div className="text-xs text-gray-600">
              {selected.length} of {allOptions.length} selected
              {isAllSelected && <span className="text-green-600 ml-2">✓ All selected</span>}
              {isPartiallySelected && <span className="text-blue-600 ml-2">Partial selection</span>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Quick add form component
const QuickAddForm: React.FC<QuickAddFormProps> = ({ onSave, onCancel, team = [] }) => {
  const [formData, setFormData] = useState({
    from: '',
    to: '',
    activity: '',
    participants: [] as string[]
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.from) newErrors.from = 'Start time is required';
    if (!formData.to) newErrors.to = 'End time is required';
    if (!formData.activity.trim()) newErrors.activity = 'Activity description is required';
    if (formData.participants.length === 0) newErrors.participants = 'At least one participant is required';
    
    if (formData.from && formData.to && formData.from >= formData.to) {
      newErrors.to = 'End time must be after start time';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (validateForm()) {
      const newActivity: TimetableSlot = {
        id: Date.now().toString(),
        ...formData,
        activity: formData.activity.trim()
      };
      onSave(newActivity);
      setFormData({ from: '', to: '', activity: '', participants: [] });
      setErrors({});
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      handleSubmit();
    }
  };

  return (
    <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-6">
      <div className="flex items-center justify-between mb-4">
        <h4 className="text-lg font-semibold text-blue-900">Add New Activity</h4>
        <Button
          variant="ghost"
          size="sm"
          onClick={onCancel}
          className="text-blue-600 hover:text-blue-800"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div>
          <label className="block text-sm font-medium text-blue-900 mb-1">Start Time</label>
          <TimePicker
            value={formData.from}
            onChange={(value) => setFormData({ ...formData, from: value })}
            placeholder="Select start time"
            error={errors.from}
          />
          {errors.from && <p className="text-red-500 text-xs mt-1">{errors.from}</p>}
        </div>
        
        <div>
          <label className="block text-sm font-medium text-blue-900 mb-1">End Time</label>
          <TimePicker
            value={formData.to}
            onChange={(value) => setFormData({ ...formData, to: value })}
            placeholder="Select end time"
            error={errors.to}
          />
          {errors.to && <p className="text-red-500 text-xs mt-1">{errors.to}</p>}
        </div>
      </div>
      
      <div className="mb-4">
        <label className="block text-sm font-medium text-blue-900 mb-1">Activity Description</label>
        <Input
          value={formData.activity}
          onChange={(e) => setFormData({ ...formData, activity: e.target.value })}
          placeholder="Describe the activity..."
          onKeyDown={handleKeyDown}
          className={errors.activity ? 'border-red-500' : ''}
        />
        {errors.activity && <p className="text-red-500 text-xs mt-1">{errors.activity}</p>}
      </div>
      
      <div className="mb-4">
        <label className="block text-sm font-medium text-blue-900 mb-1">Participants</label>
        <ParticipantsSelector
          team={team}
          selected={formData.participants}
          onChange={(selected) => setFormData({ ...formData, participants: selected })}
          error={errors.participants}
        />
        {errors.participants && <p className="text-red-500 text-xs mt-1">{errors.participants}</p>}
      </div>
      
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button onClick={handleSubmit} className="bg-blue-600 hover:bg-blue-700">
          Add Activity
        </Button>
      </div>
    </div>
  );
};

interface IntegratedTimetableProps {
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

export default function IntegratedTimetable({ 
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
}: IntegratedTimetableProps) {
  const { accessToken } = useAuthStore();
  const [slots, setSlots] = useState<TimetableSlot[]>([]);
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notes, setNotes] = useState('');
  const [requirements, setRequirements] = useState('');

  // Load existing data
  useEffect(() => {
    if (auditPlan?.timetable) {
      setSlots(auditPlan.timetable);
    }
    if (auditPlan?.notes) {
      setNotes(auditPlan.notes);
    }
    if (auditPlan?.requirements) {
      setRequirements(auditPlan.requirements);
    }
  }, [auditPlan]);

  const handleAddActivity = (newActivity: TimetableSlot) => {
    setSlots([...slots, newActivity]);
    setAdding(false);
  };

  const handleDeleteActivity = (id: string) => {
    setSlots(slots.filter(slot => slot.id !== id));
  };

  const handleSavePlan = async () => {
    if (!auditPlan?.id || !accessToken) return;
    setSaving(true);
    try {
      // First save the plan
      await updateAuditPlan(
        auditPlan.id,
        {
          timetable: slots,
          notes,
          requirements,
        },
        accessToken
      );
      
      // If status is REJECTED, also resubmit for approval
      if (auditPlan.status === 'REJECTED') {
        await submitAuditPlanForApproval(auditPlan.id, accessToken);
        toast.success("Audit plan saved and resubmitted for approval!");
      } else {
        toast.success("Audit plan saved successfully!");
      }
      
      if (router) {
        router.refresh();
      }
    } catch (e: any) {
      toast.error(e?.message || "Failed to save audit plan");
    } finally {
      setSaving(false);
    }
  };

  const getParticipantDisplayName = (participantId: string) => {
    if (['AUDITORS', 'STAFF', 'AUDITEE_MANAGEMENT', 'PROCESS_OWNER'].includes(participantId)) {
      return participantId.replace(/_/g, ' ');
    }
    
    const teamMember = team.find(member => member.user.id === participantId);
    if (teamMember) {
      return `${teamMember.user.firstName} ${teamMember.user.lastName}`;
    }
    
    return participantId;
  };

  return (
    <div>
      {/* Add Activity Button - Show for DRAFT and REJECTED statuses */}
      {!isReview && (auditPlan?.status === 'DRAFT' || auditPlan?.status === 'REJECTED') && (
        <div className="mb-4">
          <Button
            onClick={() => setAdding(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            Add Activity
          </Button>
        </div>
      )}

      {/* Quick Add Form */}
      {adding && !isReview && (
        <QuickAddForm
          onSave={handleAddActivity}
          onCancel={() => setAdding(false)}
          team={team}
        />
      )}

      {/* Empty State */}
      {slots.length === 0 && !adding && (
        <div className="text-center py-8 text-gray-500 border-2 border-dashed border-gray-200 rounded-lg">
          <Activity className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p className="text-lg font-medium mb-2">No Activities Scheduled</p>
          <p className="text-sm">Start by adding activities to organize your audit timetable.</p>
        </div>
      )}

      {/* Activities Table */}
      {slots.length > 0 && (
        <div className="border border-gray-300 rounded-lg overflow-hidden mb-6">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left p-3 text-sm font-medium text-gray-900">No.</th>
                <th className="text-left p-3 text-sm font-medium text-gray-900">Time</th>
                <th className="text-left p-3 text-sm font-medium text-gray-900">Activity</th>
                <th className="text-left p-3 text-sm font-medium text-gray-900">Participants</th>
                {!isReview && (auditPlan?.status === 'DRAFT' || auditPlan?.status === 'REJECTED') && (
                  <th className="text-center p-3 text-sm font-medium text-gray-900">Actions</th>
                )}
              </tr>
            </thead>
            <tbody>
              {slots.map((slot, index) => (
                <tr key={slot.id} className="border-t border-gray-200 hover:bg-gray-50">
                  <td className="p-3 text-sm text-gray-700 text-center">
                    <div className="w-8 h-8 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-sm font-semibold mx-auto">
                      {index + 1}
                    </div>
                  </td>
                  <td className="p-3 text-sm text-gray-700">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-blue-600" />
                      <div>
                        <div className="font-semibold">{slot.from}</div>
                        <div className="text-gray-500">to {slot.to}</div>
                      </div>
                    </div>
                  </td>
                  <td className="p-3 text-sm text-gray-700 font-medium">
                    {slot.activity}
                  </td>
                  <td className="p-3 text-sm text-gray-700">
                    <div className="flex flex-wrap gap-1">
                      {slot.participants.slice(0, 3).map((participant) => (
                        <Badge 
                          key={participant} 
                          variant="outline" 
                          className="text-xs bg-white border-gray-200 text-gray-700"
                        >
                          {getParticipantDisplayName(participant)}
                        </Badge>
                      ))}
                      {slot.participants.length > 3 && (
                        <Badge 
                          variant="outline" 
                          className="text-xs bg-gray-100 border-gray-200 text-gray-600"
                        >
                          +{slot.participants.length - 3} more
                        </Badge>
                      )}
                    </div>
                  </td>
                  {!isReview && (auditPlan?.status === 'DRAFT' || auditPlan?.status === 'REJECTED') && (
                    <td className="p-3 text-center">
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => handleDeleteActivity(slot.id)}
                        className="text-red-500 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Notes and Requirements */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Notes</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Add any additional notes or special instructions..."
            className="w-full p-3 border border-gray-300 rounded-lg min-h-24 resize-y"
            maxLength={1000}
            readOnly={isReview}
          />
          <p className="text-xs text-gray-500 mt-1">{notes.length}/1000</p>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Requirements</label>
          <textarea
            value={requirements}
            onChange={(e) => setRequirements(e.target.value)}
            placeholder="List any specific requirements or preparations needed..."
            className="w-full p-3 border border-gray-300 rounded-lg min-h-24 resize-y"
            maxLength={1000}
            readOnly={isReview}
          />
          <p className="text-xs text-gray-500 mt-1">{requirements.length}/1000</p>
        </div>
      </div>

      {/* Save Button */}
      {!isReview && auditPlan?.id && (auditPlan?.status === 'DRAFT' || auditPlan?.status === 'REJECTED') && (
        <div className="flex justify-end">
          <Button
            onClick={handleSavePlan}
            disabled={saving}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            {saving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" />
                {auditPlan?.status === 'REJECTED' ? 'Save & Resubmit Plan' : 'Save Plan'}
              </>
            )}
          </Button>
        </div>
      )}
    </div>
  );
} 