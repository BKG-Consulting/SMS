import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Target, 
  Plus, 
  X, 
  Edit2,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { useAuditPlanStore } from '@/store/auditPlanStore';

export const AuditPlanObjectives: React.FC = () => {
  const { formData, updateFormData } = useAuditPlanStore();
  const [newObjective, setNewObjective] = useState('');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editValue, setEditValue] = useState('');

  const handleAddObjective = () => {
    if (newObjective.trim()) {
      const updatedObjectives = [...formData.objectives, newObjective.trim()];
      updateFormData({ objectives: updatedObjectives });
      setNewObjective('');
    }
  };

  const handleRemoveObjective = (index: number) => {
    const updatedObjectives = formData.objectives.filter((_, i) => i !== index);
    updateFormData({ objectives: updatedObjectives });
  };

  const handleEditObjective = (index: number) => {
    setEditingIndex(index);
    setEditValue(formData.objectives[index]);
  };

  const handleSaveEdit = () => {
    if (editingIndex !== null && editValue.trim()) {
      const updatedObjectives = [...formData.objectives];
      updatedObjectives[editingIndex] = editValue.trim();
      updateFormData({ objectives: updatedObjectives });
      setEditingIndex(null);
      setEditValue('');
    }
  };

  const handleCancelEdit = () => {
    setEditingIndex(null);
    setEditValue('');
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleAddObjective();
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <Target className="h-5 w-5 text-blue-600" />
            Audit Objectives
          </CardTitle>
          <p className="text-sm text-gray-600">
            Define the specific objectives that this audit aims to achieve. 
            Objectives should be clear, measurable, and aligned with the audit scope.
          </p>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Add New Objective */}
            <div className="flex gap-2">
              <Input
                value={newObjective}
                onChange={(e) => setNewObjective(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Enter a new audit objective..."
                className="flex-1"
              />
              <Button
                onClick={handleAddObjective}
                disabled={!newObjective.trim()}
                className="flex items-center gap-2"
              >
                <Plus className="h-4 w-4" />
                Add
              </Button>
            </div>

            {/* Objectives List */}
            <div className="space-y-3">
              {formData.objectives.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Target className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                  <p>No objectives defined yet</p>
                  <p className="text-sm">Add your first objective above</p>
                </div>
              ) : (
                formData.objectives.map((objective, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg border border-gray-200"
                  >
                    <div className="flex-shrink-0">
                      <Badge variant="outline" className="bg-blue-50 text-blue-700">
                        {index + 1}
                      </Badge>
                    </div>
                    
                    {editingIndex === index ? (
                      <div className="flex-1 flex gap-2">
                        <Input
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          className="flex-1"
                          autoFocus
                        />
                        <Button
                          size="sm"
                          onClick={handleSaveEdit}
                          disabled={!editValue.trim()}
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
                    ) : (
                      <>
                        <div className="flex-1">
                          <p className="text-sm font-medium text-gray-900">
                            {objective}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleEditObjective(index)}
                            className="flex items-center gap-1"
                          >
                            <Edit2 className="h-3 w-3" />
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleRemoveObjective(index)}
                            className="flex items-center gap-1 text-red-600 hover:text-red-700"
                          >
                            <X className="h-3 w-3" />
                            Remove
                          </Button>
                        </div>
                      </>
                    )}
                  </div>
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
                {formData.objectives.length}
              </div>
              <div className="text-sm text-gray-600">Total Objectives</div>
            </div>
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-green-600">
                {formData.objectives.filter(obj => obj.length > 10).length}
              </div>
              <div className="text-sm text-gray-600">Detailed Objectives</div>
            </div>
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-purple-600">
                {formData.objectives.filter(obj => obj.toLowerCase().includes('verify') || 
                                                   obj.toLowerCase().includes('assess') || 
                                                   obj.toLowerCase().includes('evaluate')).length}
              </div>
              <div className="text-sm text-gray-600">Action-Oriented</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}; 