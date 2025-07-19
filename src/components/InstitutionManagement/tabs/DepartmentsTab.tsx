import React from 'react';
import { DataTable } from '../DataTable';
import { Department } from '@/types/institution';
import { Plus } from 'lucide-react';

interface DepartmentsTabProps {
  departments: Department[];
  columns: any[];
  actions: any[];
  onRefresh: () => void;
  onAddDepartment?: () => void;
  loading: boolean;
  error: string | null;
  active?: boolean;
}

export function DepartmentsTab({ 
  departments, 
  columns, 
  actions, 
  onRefresh, 
  onAddDepartment,
  loading, 
  error,
  active
}: DepartmentsTabProps) {
  return (
    <div className="relative">
      <DataTable
        data={departments}
        columns={columns}
        title="Departments"
        actions={actions}
        onRefresh={onRefresh}
        loading={loading}
        error={error}
      />
      {/* Floating Add Department Button */}
      {active && onAddDepartment && (
        <button
          className="fixed bottom-10 right-10 z-50 bg-cyan-600 hover:bg-cyan-700 text-white rounded-full shadow-lg p-4 transition-all duration-200 flex items-center gap-2"
          onClick={onAddDepartment}
        >
          <Plus className="h-5 w-5" />
          <span className="hidden md:inline">Add Department</span>
        </button>
      )}
    </div>
  );
} 