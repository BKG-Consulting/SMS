import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  CheckSquare, 
  Plus, 
  X, 
  Edit2,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { useAuditPlanStore } from '@/store/auditPlanStore';

export const AuditPlanCriteria: React.FC = () => {
  const { formData, updateFormData } = useAuditPlanStore();
  const [newCriteria, setNewCriteria] = useState('');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editValue, setEditValue] = useState('');

  const handleAddCriteria = () => {
    if (newCriteria.trim()) {
      const updatedCriteria = [...formData.criteria, newCriteria.trim()];
      updateFormData({ criteria: updatedCriteria });
      setNewCriteria('');
    }
  };

  const handleRemoveCriteria = (index: number) => {
    const updatedCriteria = formData.criteria.filter((_, i) => i !== index);
    updateFormData({ criteria: updatedCriteria });
  };

  const handleEditCriteria = (index: number) => {
    setEditingIndex(index);
    setEditValue(formData.criteria[index]);
  };

  const handleSaveEdit = () => {
    if (editingIndex !== null && editValue.trim()) {
      const updatedCriteria = [...formData.criteria];
      updatedCriteria[editingIndex] = editValue.trim();
      updateFormData({ criteria: updatedCriteria });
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
      handleAddCriteria();
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <CheckSquare className="h-5 w-5 text-blue-600" />
            Audit Criteria
          </CardTitle>
          <p className="text-sm text-gray-600">
            Define the criteria against which the audit will be conducted. 
            These are the standards, requirements, or benchmarks used to evaluate compliance.
          </p>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Add New Criteria */}
            <div className="flex gap-2">
              <Input
                value={newCriteria}
                onChange={(e) => setNewCriteria(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Enter a new audit criteria..."
                className="flex-1"
              />
              <Button
                onClick={handleAddCriteria}
                disabled={!newCriteria.trim()}
                className="flex items-center gap-2"
              >
                <Plus className="h-4 w-4" />
                Add
              </Button>
            </div>

            {/* Criteria List */}
            <div className="space-y-3">
              {formData.criteria.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <CheckSquare className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                  <p>No criteria defined yet</p>
                  <p className="text-sm">Add your first criteria above</p>
                </div>
              ) : (
                formData.criteria.map((criteria, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg border border-gray-200"
                  >
                    <div className="flex-shrink-0">
                      <Badge variant="outline" className="bg-purple-50 text-purple-700">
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
                            {criteria}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleEditCriteria(index)}
                            className="flex items-center gap-1"
                          >
                            <Edit2 className="h-3 w-3" />
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleRemoveCriteria(index)}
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
              <div className="text-2xl font-bold text-purple-600">
                {formData.criteria.length}
              </div>
              <div className="text-sm text-gray-600">Criteria Items</div>
            </div>
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">
                {formData.criteria.filter(criteria => criteria.length > 20).length}
              </div>
              <div className="text-sm text-gray-600">Detailed Criteria</div>
            </div>
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-green-600">
                {formData.criteria.filter(criteria => 
                  criteria.toLowerCase().includes('standard') || 
                  criteria.toLowerCase().includes('requirement') || 
                  criteria.toLowerCase().includes('policy')
                ).length}
              </div>
              <div className="text-sm text-gray-600">Standard-Based</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}; 