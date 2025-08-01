'use client';

import React, { useState } from 'react';
import { DepartmentSelector } from './DepartmentSelector';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './card';
import { Button } from './button';

// Generate mock departments for demo
const generateMockDepartments = (count: number) => {
  const departments = [];
  const departmentTypes = [
    'Information Technology', 'Human Resources', 'Finance', 'Marketing', 
    'Operations', 'Sales', 'Customer Service', 'Research & Development',
    'Legal', 'Compliance', 'Quality Assurance', 'Supply Chain',
    'Engineering', 'Product Management', 'Business Development'
  ];

  for (let i = 1; i <= count; i++) {
    const type = departmentTypes[i % departmentTypes.length];
    const number = Math.floor(i / departmentTypes.length) + 1;
    departments.push({
      id: `dept-${i}`,
      name: `${type} ${number > 1 ? number : ''}`.trim(),
      code: `DEPT${i.toString().padStart(3, '0')}`
    });
  }

  return departments;
};

export const DepartmentSelectorDemo: React.FC = () => {
  const [selectedDepartments, setSelectedDepartments] = useState<string[]>([]);
  const [departmentCount, setDepartmentCount] = useState(50);
  
  // Generate departments based on count
  const departments = generateMockDepartments(departmentCount);

  const handleSelectionChange = (departmentIds: string[]) => {
    setSelectedDepartments(departmentIds);
  };

  const handleSelectAll = () => {
    setSelectedDepartments(departments.map(dept => dept.id));
  };

  const handleClearAll = () => {
    setSelectedDepartments([]);
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Department Selector Demo</CardTitle>
          <CardDescription>
            Testing the DepartmentSelector component with large datasets
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Controls */}
          <div className="flex flex-wrap gap-4 items-center">
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium">Department Count:</label>
              <select 
                value={departmentCount} 
                onChange={(e) => setDepartmentCount(Number(e.target.value))}
                className="border rounded px-2 py-1 text-sm"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
                <option value={200}>200</option>
              </select>
            </div>
            
            <div className="flex gap-2">
              <Button onClick={handleSelectAll} size="sm" variant="outline">
                Select All
              </Button>
              <Button onClick={handleClearAll} size="sm" variant="outline">
                Clear All
              </Button>
            </div>
            
            <div className="text-sm text-gray-600">
              {departments.length} total • {selectedDepartments.length} selected
            </div>
          </div>

          {/* Department Selector */}
          <DepartmentSelector
            departments={departments}
            selectedDepartments={selectedDepartments}
            onSelectionChange={handleSelectionChange}
            label="Select Departments"
            placeholder="Search departments..."
            maxHeight="max-h-80"
          />

          {/* Selected Summary */}
          {selectedDepartments.length > 0 && (
            <div className="mt-4 p-4 bg-gray-50 rounded-lg">
              <h4 className="font-medium text-sm mb-2">Selected Departments:</h4>
              <div className="text-sm text-gray-600">
                {selectedDepartments.map(id => {
                  const dept = departments.find(d => d.id === id);
                  return dept ? `${dept.name} (${dept.code})` : id;
                }).join(', ')}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}; 