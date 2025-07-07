import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  FileText, 
  Plus, 
  X, 
  Edit2,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { useAuditPlanStore } from '@/store/auditPlanStore';

export const AuditPlanScope: React.FC = () => {
  const { formData, updateFormData } = useAuditPlanStore();
  const [newScope, setNewScope] = useState('');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editValue, setEditValue] = useState('');

  const handleAddScope = () => {
    if (newScope.trim()) {
      const updatedScope = [...formData.scope, newScope.trim()];
      updateFormData({ scope: updatedScope });
      setNewScope('');
    }
  };

  const handleRemoveScope = (index: number) => {
    const updatedScope = formData.scope.filter((_, i) => i !== index);
    updateFormData({ scope: updatedScope });
  };

  const handleEditScope = (index: number) => {
    setEditingIndex(index);
    setEditValue(formData.scope[index]);
  };

  const handleSaveEdit = () => {
    if (editingIndex !== null && editValue.trim()) {
      const updatedScope = [...formData.scope];
      updatedScope[editingIndex] = editValue.trim();
      updateFormData({ scope: updatedScope });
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
      handleAddScope();
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <FileText className="h-5 w-5 text-blue-600" />
            Audit Scope
          </CardTitle>
          <p className="text-sm text-gray-600">
            Define the scope and boundaries of this audit. Specify which areas, 
            departments, processes, or systems will be audited.
          </p>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Add New Scope */}
            <div className="flex gap-2">
              <Input
                value={newScope}
                onChange={(e) => setNewScope(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Enter a new scope item..."
                className="flex-1"
              />
              <Button
                onClick={handleAddScope}
                disabled={!newScope.trim()}
                className="flex items-center gap-2"
              >
                <Plus className="h-4 w-4" />
                Add
              </Button>
            </div>

            {/* Scope List */}
            <div className="space-y-3">
              {formData.scope.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <FileText className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                  <p>No scope items defined yet</p>
                  <p className="text-sm">Add your first scope item above</p>
                </div>
              ) : (
                formData.scope.map((scope, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg border border-gray-200"
                  >
                    <div className="flex-shrink-0">
                      <Badge variant="outline" className="bg-green-50 text-green-700">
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
                            {scope}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleEditScope(index)}
                            className="flex items-center gap-1"
                          >
                            <Edit2 className="h-3 w-3" />
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleRemoveScope(index)}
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
              <div className="text-2xl font-bold text-green-600">
                {formData.scope.length}
              </div>
              <div className="text-sm text-gray-600">Scope Items</div>
            </div>
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">
                {formData.scope.filter(scope => scope.length > 15).length}
              </div>
              <div className="text-sm text-gray-600">Detailed Items</div>
            </div>
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-purple-600">
                {formData.scope.filter(scope => 
                  scope.toLowerCase().includes('department') || 
                  scope.toLowerCase().includes('process') || 
                  scope.toLowerCase().includes('system')
                ).length}
              </div>
              <div className="text-sm text-gray-600">Organizational Items</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}; 