import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Search, 
  Plus, 
  X, 
  Edit2,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { useAuditPlanStore } from '@/store/auditPlanStore';

export const AuditPlanMethods: React.FC = () => {
  const { formData, updateFormData } = useAuditPlanStore();
  const [newMethod, setNewMethod] = useState('');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editValue, setEditValue] = useState('');

  const handleAddMethod = () => {
    if (newMethod.trim()) {
      const updatedMethods = [...formData.methods, newMethod.trim()];
      updateFormData({ methods: updatedMethods });
      setNewMethod('');
    }
  };

  const handleRemoveMethod = (index: number) => {
    const updatedMethods = formData.methods.filter((_, i) => i !== index);
    updateFormData({ methods: updatedMethods });
  };

  const handleEditMethod = (index: number) => {
    setEditingIndex(index);
    setEditValue(formData.methods[index]);
  };

  const handleSaveEdit = () => {
    if (editingIndex !== null && editValue.trim()) {
      const updatedMethods = [...formData.methods];
      updatedMethods[editingIndex] = editValue.trim();
      updateFormData({ methods: updatedMethods });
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
      handleAddMethod();
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <Search className="h-5 w-5 text-blue-600" />
            Audit Methods
          </CardTitle>
          <p className="text-sm text-gray-600">
            Define the methods and approaches that will be used to conduct this audit. 
            Specify the techniques, tools, and procedures for gathering evidence.
          </p>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Add New Method */}
            <div className="flex gap-2">
              <Input
                value={newMethod}
                onChange={(e) => setNewMethod(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Enter a new audit method..."
                className="flex-1"
              />
              <Button
                onClick={handleAddMethod}
                disabled={!newMethod.trim()}
                className="flex items-center gap-2"
              >
                <Plus className="h-4 w-4" />
                Add
              </Button>
            </div>

            {/* Methods List */}
            <div className="space-y-3">
              {formData.methods.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Search className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                  <p>No methods defined yet</p>
                  <p className="text-sm">Add your first method above</p>
                </div>
              ) : (
                formData.methods.map((method, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg border border-gray-200"
                  >
                    <div className="flex-shrink-0">
                      <Badge variant="outline" className="bg-orange-50 text-orange-700">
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
                            {method}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleEditMethod(index)}
                            className="flex items-center gap-1"
                          >
                            <Edit2 className="h-3 w-3" />
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleRemoveMethod(index)}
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
              <div className="text-2xl font-bold text-orange-600">
                {formData.methods.length}
              </div>
              <div className="text-sm text-gray-600">Methods Defined</div>
            </div>
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">
                {formData.methods.filter(method => method.length > 25).length}
              </div>
              <div className="text-sm text-gray-600">Detailed Methods</div>
            </div>
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-green-600">
                {formData.methods.filter(method => 
                  method.toLowerCase().includes('review') || 
                  method.toLowerCase().includes('interview') || 
                  method.toLowerCase().includes('observation')
                ).length}
              </div>
              <div className="text-sm text-gray-600">Standard Methods</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}; 