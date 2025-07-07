import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Calendar, 
  Plus, 
  X, 
  Edit2,
  CheckCircle,
  AlertCircle,
  Clock
} from 'lucide-react';
import { useAuditPlanStore } from '@/store/auditPlanStore';

interface TimetableItem {
  id: string;
  activity: string;
  startDate: string;
  endDate: string;
  responsible: string;
  notes?: string;
}

export const AuditPlanSchedule: React.FC = () => {
  const { formData, updateFormData } = useAuditPlanStore();
  const [newItem, setNewItem] = useState<Partial<TimetableItem>>({
    activity: '',
    startDate: '',
    endDate: '',
    responsible: '',
    notes: ''
  });
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editValue, setEditValue] = useState<Partial<TimetableItem>>({});

  const timetable = formData.timetable || [];

  const handleAddItem = () => {
    if (newItem.activity && newItem.startDate && newItem.endDate && newItem.responsible) {
      const item: TimetableItem = {
        id: Date.now().toString(),
        activity: newItem.activity,
        startDate: newItem.startDate,
        endDate: newItem.endDate,
        responsible: newItem.responsible,
        notes: newItem.notes || ''
      };
      const updatedTimetable = [...timetable, item];
      updateFormData({ timetable: updatedTimetable });
      setNewItem({
        activity: '',
        startDate: '',
        endDate: '',
        responsible: '',
        notes: ''
      });
    }
  };

  const handleRemoveItem = (index: number) => {
    const updatedTimetable = timetable.filter((_, i) => i !== index);
    updateFormData({ timetable: updatedTimetable });
  };

  const handleEditItem = (index: number) => {
    setEditingIndex(index);
    setEditValue(timetable[index]);
  };

  const handleSaveEdit = () => {
    if (editingIndex !== null && editValue.activity && editValue.startDate && editValue.endDate && editValue.responsible) {
      const updatedTimetable = [...timetable];
      updatedTimetable[editingIndex] = {
        ...updatedTimetable[editingIndex],
        ...editValue
      };
      updateFormData({ timetable: updatedTimetable });
      setEditingIndex(null);
      setEditValue({});
    }
  };

  const handleCancelEdit = () => {
    setEditingIndex(null);
    setEditValue({});
  };

  const handleInputChange = (field: keyof TimetableItem, value: string) => {
    if (editingIndex !== null) {
      setEditValue(prev => ({ ...prev, [field]: value }));
    } else {
      setNewItem(prev => ({ ...prev, [field]: value }));
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <Calendar className="h-5 w-5 text-blue-600" />
            Audit Schedule & Timetable
          </CardTitle>
          <p className="text-sm text-gray-600">
            Define the detailed schedule and timetable for this audit. 
            Include all major activities, milestones, and responsible parties.
          </p>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Add New Item */}
            <Card className="border-dashed border-2 border-gray-300">
              <CardContent className="pt-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="text-sm font-medium">Activity</label>
                    <Input
                      value={newItem.activity}
                      onChange={(e) => handleInputChange('activity', e.target.value)}
                      placeholder="Enter activity name..."
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Start Date</label>
                    <Input
                      type="date"
                      value={newItem.startDate}
                      onChange={(e) => handleInputChange('startDate', e.target.value)}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">End Date</label>
                    <Input
                      type="date"
                      value={newItem.endDate}
                      onChange={(e) => handleInputChange('endDate', e.target.value)}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Responsible</label>
                    <Input
                      value={newItem.responsible}
                      onChange={(e) => handleInputChange('responsible', e.target.value)}
                      placeholder="Enter responsible person..."
                      className="mt-1"
                    />
                  </div>
                </div>
                <div className="mt-4">
                  <label className="text-sm font-medium">Notes</label>
                  <Input
                    value={newItem.notes}
                    onChange={(e) => handleInputChange('notes', e.target.value)}
                    placeholder="Add any additional notes..."
                    className="mt-1"
                  />
                </div>
                <div className="mt-4">
                  <Button
                    onClick={handleAddItem}
                    disabled={!newItem.activity || !newItem.startDate || !newItem.endDate || !newItem.responsible}
                    className="flex items-center gap-2"
                  >
                    <Plus className="h-4 w-4" />
                    Add Activity
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Timetable List */}
            <div className="space-y-3">
              {timetable.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Calendar className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                  <p>No schedule items defined yet</p>
                  <p className="text-sm">Add your first activity above</p>
                </div>
              ) : (
                timetable.map((item, index) => (
                  <Card key={item.id} className="border border-gray-200">
                    <CardContent className="pt-6">
                      {editingIndex === index ? (
                        <div className="space-y-4">
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                            <div>
                              <label className="text-sm font-medium">Activity</label>
                              <Input
                                value={editValue.activity || ''}
                                onChange={(e) => handleInputChange('activity', e.target.value)}
                                className="mt-1"
                              />
                            </div>
                            <div>
                              <label className="text-sm font-medium">Start Date</label>
                              <Input
                                type="date"
                                value={editValue.startDate || ''}
                                onChange={(e) => handleInputChange('startDate', e.target.value)}
                                className="mt-1"
                              />
                            </div>
                            <div>
                              <label className="text-sm font-medium">End Date</label>
                              <Input
                                type="date"
                                value={editValue.endDate || ''}
                                onChange={(e) => handleInputChange('endDate', e.target.value)}
                                className="mt-1"
                              />
                            </div>
                            <div>
                              <label className="text-sm font-medium">Responsible</label>
                              <Input
                                value={editValue.responsible || ''}
                                onChange={(e) => handleInputChange('responsible', e.target.value)}
                                className="mt-1"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="text-sm font-medium">Notes</label>
                            <Input
                              value={editValue.notes || ''}
                              onChange={(e) => handleInputChange('notes', e.target.value)}
                              className="mt-1"
                            />
                          </div>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              onClick={handleSaveEdit}
                              disabled={!editValue.activity || !editValue.startDate || !editValue.endDate || !editValue.responsible}
                              className="flex items-center gap-1"
                            >
                              <CheckCircle className="h-4 w-4" />
                              Save
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={handleCancelEdit}
                              className="flex items-center gap-1"
                            >
                              <X className="h-4 w-4" />
                              Cancel
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <Badge variant="outline" className="bg-blue-50 text-blue-700">
                                {index + 1}
                              </Badge>
                              <h4 className="font-medium text-gray-900">{item.activity}</h4>
                            </div>
                            <div className="flex items-center gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleEditItem(index)}
                                className="flex items-center gap-1"
                              >
                                <Edit2 className="h-3 w-3" />
                                Edit
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleRemoveItem(index)}
                                className="flex items-center gap-1 text-red-600 hover:text-red-700"
                              >
                                <X className="h-3 w-3" />
                                Remove
                              </Button>
                            </div>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="flex items-center gap-2">
                              <Clock className="h-4 w-4 text-gray-500" />
                              <div>
                                <p className="text-sm font-medium text-gray-700">Duration</p>
                                <p className="text-sm text-gray-600">
                                  {new Date(item.startDate).toLocaleDateString()} - {new Date(item.endDate).toLocaleDateString()}
                                </p>
                              </div>
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-700">Responsible</p>
                              <p className="text-sm text-gray-600">{item.responsible}</p>
                            </div>
                            {item.notes && (
                              <div>
                                <p className="text-sm font-medium text-gray-700">Notes</p>
                                <p className="text-sm text-gray-600">{item.notes}</p>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))
              )}
            </div>

          </div>
        </CardContent>
      </Card>

      {/* Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold">Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">
                {timetable.length}
              </div>
              <div className="text-sm text-gray-600">Scheduled Activities</div>
            </div>
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-green-600">
                {timetable.filter(item => item.notes && item.notes.length > 0).length}
              </div>
              <div className="text-sm text-gray-600">With Notes</div>
            </div>
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-purple-600">
                {timetable.filter(item => {
                  const start = new Date(item.startDate);
                  const end = new Date(item.endDate);
                  const diffDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
                  return diffDays > 1;
                }).length}
              </div>
              <div className="text-sm text-gray-600">Multi-day Activities</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}; 