import React, { useEffect, useState } from 'react';
import { DataTable } from '../DataTable';
import { Plus } from 'lucide-react';
import { useDepartments, useDepartmentActions } from '@/store/departmentStore';

interface DepartmentsTabProps {
  onAddDepartment?: () => void;
  active?: boolean;
}

export function DepartmentsTab({ onAddDepartment, active }: DepartmentsTabProps) {
  const departments = useDepartments();
  const { fetchDepartments, updateDepartment, deleteDepartment } = useDepartmentActions();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (active) {
      setLoading(true);
      setError(null);
      fetchDepartments()
        .catch((err) => setError(err.message || 'Failed to fetch departments'))
        .finally(() => setLoading(false));
    }
  }, [active]);

  // Columns definition
  const columns = [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'code', label: 'Code', sortable: true },
    {
      key: 'hod',
      label: 'Head of Department',
      render: (dept: any) =>
        dept.hod ? `${dept.hod.firstName} ${dept.hod.lastName}` : 'Not assigned',
    },
    {
      key: 'isActive',
      label: 'Status',
      render: (dept: any) =>
        dept.isActive ? 'Active' : 'Inactive',
    },
  ];

  // Actions for DataTable
  const actions = [
    {
      label: 'Edit',
      icon: undefined,
      onClick: (dept: any) => updateDepartment(dept.id, dept),
      variant: 'outline' as const,
    },
    {
      label: 'Delete',
      icon: undefined,
      onClick: (dept: any) => deleteDepartment(dept.id),
      variant: 'destructive' as const,
      disabled: (dept: any) => false,
    },
  ];

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[300px] bg-white/80 rounded-xl shadow-lg">
        <span className="animate-spin text-cyan-500 mb-2"><Plus className="h-8 w-8" /></span>
        <span className="text-gray-500">Loading departments...</span>
      </div>
    );
  }
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[300px] bg-white/80 rounded-xl shadow-lg">
        <span className="text-red-500 mb-2"><Plus className="h-8 w-8" /></span>
        <span className="text-gray-500">{error}</span>
      </div>
    );
  }
  if (!departments || departments.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[300px] bg-white/80 rounded-xl shadow-lg">
        <span className="text-cyan-500 mb-2"><Plus className="h-8 w-8" /></span>
        <span className="text-gray-500">No departments found. Click 'Add Department' to create one.</span>
      </div>
    );
  }

  return (
    <div className="relative">
      <DataTable
        data={departments}
        columns={columns}
        title="Departments"
        actions={actions}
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