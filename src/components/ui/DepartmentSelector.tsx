'use client';

import React, { useState, useMemo } from 'react';
import { Badge } from './badge';
import { Button } from './button';
import { Input } from './input';
import { Label } from './label';
import { Checkbox } from './checkbox';
import { 
  Building2, 
  Search, 
  CheckSquare, 
  Square, 
  ChevronDown, 
  ChevronUp,
  X
} from 'lucide-react';

interface Department {
  id: string;
  name: string;
  code?: string;
}

interface DepartmentSelectorProps {
  departments: Department[];
  selectedDepartments: string[];
  onSelectionChange: (departmentIds: string[]) => void;
  loading?: boolean;
  label?: string;
  placeholder?: string;
  maxHeight?: string;
}

export const DepartmentSelector: React.FC<DepartmentSelectorProps> = ({
  departments,
  selectedDepartments,
  onSelectionChange,
  loading = false,
  label = "Audit Scope (Departments) *",
  placeholder = "Search departments...",
  maxHeight = "max-h-60"
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);
  const [showSelectedOnly, setShowSelectedOnly] = useState(false);

  // Filter departments based on search term and selected filter
  const filteredDepartments = useMemo(() => {
    let filtered = departments;

    // Filter by search term
    if (searchTerm.trim()) {
      filtered = filtered.filter(dept => 
        dept.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (dept.code && dept.code.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    // Filter by selected status
    if (showSelectedOnly) {
      filtered = filtered.filter(dept => selectedDepartments.includes(dept.id));
    }

    return filtered;
  }, [departments, searchTerm, showSelectedOnly, selectedDepartments]);

  // Check if all visible departments are selected
  const allVisibleSelected = filteredDepartments.length > 0 && 
    filteredDepartments.every(dept => selectedDepartments.includes(dept.id));

  // Check if some visible departments are selected
  const someVisibleSelected = filteredDepartments.some(dept => 
    selectedDepartments.includes(dept.id)
  );

  const handleSelectAll = () => {
    if (allVisibleSelected) {
      // Deselect all visible departments
      const newSelection = selectedDepartments.filter(id => 
        !filteredDepartments.some(dept => dept.id === id)
      );
      onSelectionChange(newSelection);
    } else {
      // Select all visible departments
      const visibleIds = filteredDepartments.map(dept => dept.id);
      const newSelection = [...new Set([...selectedDepartments, ...visibleIds])];
      onSelectionChange(newSelection);
    }
  };

  const handleDepartmentToggle = (departmentId: string) => {
    const newSelection = selectedDepartments.includes(departmentId)
      ? selectedDepartments.filter(id => id !== departmentId)
      : [...selectedDepartments, departmentId];
    onSelectionChange(newSelection);
  };

  const handleRemoveSelected = (departmentId: string) => {
    onSelectionChange(selectedDepartments.filter(id => id !== departmentId));
  };

  const selectedDepartmentsData = departments.filter(dept => 
    selectedDepartments.includes(dept.id)
  );

  if (loading) {
    return (
      <div>
        <Label className="text-sm font-medium flex items-center gap-2">
          <Building2 className="h-4 w-4" />
          {label}
        </Label>
        <div className="mt-1">
          <div className="flex items-center justify-center py-4">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
            <span className="ml-2 text-sm text-gray-500">Loading departments...</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Label className="text-sm font-medium flex items-center gap-2">
        <Building2 className="h-4 w-4" />
        {label}
      </Label>
      
      <div className="mt-1 space-y-3">
        {/* Search and Controls */}
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder={placeholder}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowSelectedOnly(!showSelectedOnly)}
              className={showSelectedOnly ? "bg-blue-50 border-blue-200" : ""}
            >
              {showSelectedOnly ? "Show All" : "Selected Only"}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsExpanded(!isExpanded)}
            >
              {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </Button>
          </div>
        </div>

        {/* Department List */}
        {isExpanded && (
          <div className="border rounded-md">
            {/* Select All Header */}
            {filteredDepartments.length > 0 && (
              <div className="border-b bg-gray-50 p-3">
                <label className="flex items-center space-x-2 cursor-pointer">
                  <Checkbox
                    checked={allVisibleSelected}
                    ref={(ref) => {
                      if (ref) {
                        ref.indeterminate = someVisibleSelected && !allVisibleSelected;
                      }
                    }}
                    onChange={handleSelectAll}
                  />
                  <span className="text-sm font-medium">
                    {allVisibleSelected ? "Deselect All" : "Select All"} 
                    <span className="text-gray-500 ml-1">
                      ({filteredDepartments.length} {filteredDepartments.length === 1 ? 'department' : 'departments'})
                    </span>
                  </span>
                </label>
              </div>
            )}

            {/* Department List */}
            <div className={`${maxHeight} overflow-y-auto`}>
              {filteredDepartments.length === 0 ? (
                <div className="p-4 text-center text-gray-500">
                  {searchTerm ? "No departments found matching your search." : "No departments available."}
                </div>
              ) : (
                <div className="divide-y">
                  {filteredDepartments.map((dept) => (
                    <label
                      key={dept.id}
                      className="flex items-center space-x-3 p-3 cursor-pointer hover:bg-gray-50 transition-colors"
                    >
                      <Checkbox
                        checked={selectedDepartments.includes(dept.id)}
                        onChange={() => handleDepartmentToggle(dept.id)}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium truncate">{dept.name}</span>
                          {dept.code && (
                            <Badge variant="outline" className="text-xs flex-shrink-0">
                              {dept.code}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Selected Departments Summary */}
        {selectedDepartments.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs text-gray-600">
                Selected departments ({selectedDepartments.length}):
              </p>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onSelectionChange([])}
                className="text-xs text-red-600 hover:text-red-700"
              >
                Clear All
              </Button>
            </div>
            <div className="flex flex-wrap gap-1">
              {selectedDepartmentsData.map(dept => (
                <Badge 
                  key={dept.id} 
                  variant="secondary" 
                  className="text-xs flex items-center gap-1"
                >
                  <span className="truncate max-w-32">{dept.name}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveSelected(dept.id)}
                    className="ml-1 hover:bg-gray-300 rounded-full p-0.5"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* Quick Stats */}
        <div className="text-xs text-gray-500">
          {departments.length} total departments • {selectedDepartments.length} selected
          {searchTerm && ` • ${filteredDepartments.length} matching search`}
        </div>
      </div>
    </div>
  );
}; 