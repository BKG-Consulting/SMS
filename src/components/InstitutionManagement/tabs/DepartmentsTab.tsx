import React, { useEffect, useState } from 'react';
import { DataTable } from '../DataTable';
import { Plus } from 'lucide-react';
import { departmentService } from '@/api/departmentService';
import { useDepartments } from '@/store/departmentStore';

interface DepartmentsTabProps {
  onAddDepartment?: () => void;
  active?: boolean;
  branding?: any;
}

export function DepartmentsTab({ onAddDepartment, active, branding }: DepartmentsTabProps) {
  const [departments, setDepartments] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Get departments from store to detect changes
  const storeDepartments = useDepartments();

  const fetchDepartments = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await departmentService.getDepartments();
      setDepartments(res.departments || []);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch departments');
    } finally {
      setLoading(false);
    }
  };

  // Fetch departments when tab becomes active
  useEffect(() => {
    if (active) {
      fetchDepartments();
    }
  }, [active]);

  // Also refetch when store departments change (e.g., after creation)
  useEffect(() => {
    if (active && storeDepartments.length > 0) {
      fetchDepartments();
    }
  }, [storeDepartments.length, active]);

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