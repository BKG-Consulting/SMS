import React from 'react';
import { DataTable } from '../DataTable';
import { Department } from '@/types/institution';

interface DepartmentsTabProps {
  departments: Department[];
  columns: any[];
  actions: any[];
  onRefresh: () => void;
  loading: boolean;
  error: string | null;
}

export function DepartmentsTab({ 
  departments, 
  columns, 
  actions, 
  onRefresh, 
  loading, 
  error 
}: DepartmentsTabProps) {
  return (
    <DataTable
      data={departments}
      columns={columns}
      title="Departments"
      actions={actions}
      onRefresh={onRefresh}
      loading={loading}
      error={error}
    />
  );
} 